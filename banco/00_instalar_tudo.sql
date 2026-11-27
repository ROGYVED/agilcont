-- ÁgilConte — instalação completa do banco (estrutura + ajustes).
-- Rode UMA vez, num projeto Supabase novo, pelo SQL Editor (ou psql).
-- Gerado a partir de banco/01_estrutura.sql e banco/02_ajustes.sql.

begin;

create extension if not exists pgcrypto with schema extensions;

-- Tipos
create type public.papel as enum ('administrador','contador','analista','leitura');
create type public.regime as enum ('simples','presumido','real','mei','nao_sei');
create type public.situacao_cadastral as enum ('ativa','inapta','baixada','suspensa','nula');

-- Tabelas
create table public.escritorios (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (length(trim(nome)) between 2 and 200),
  cnpj text not null unique check (cnpj ~ '^\d{14}$'),
  cidade text,
  uf char(2),
  email text,
  telefone text,
  cor_relatorio text not null default '#2563EB' check (cor_relatorio ~ '^#[0-9A-Fa-f]{6}$'),
  logo_path text,
  criado_em timestamptz not null default now()
);

create table public.perfis (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nome text not null default '' check (length(nome) <= 200),
  email text not null,
  crc text check (crc is null or length(crc) <= 40),
  criado_em timestamptz not null default now()
);

create table public.membros (
  escritorio_id uuid not null references public.escritorios(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  papel public.papel not null,
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  primary key (escritorio_id, user_id)
);
create index membros_user_idx on public.membros(user_id);

create table public.convites (
  id uuid primary key default gen_random_uuid(),
  escritorio_id uuid not null references public.escritorios(id) on delete cascade,
  email text not null,
  papel public.papel not null,
  token_hash text not null unique,
  convidado_por uuid not null references auth.users(id),
  expira_em timestamptz not null default now() + interval '7 days',
  aceito_em timestamptz,
  aceito_por uuid references auth.users(id),
  criado_em timestamptz not null default now()
);
create index convites_escritorio_idx on public.convites(escritorio_id);

create table public.empresas (
  id uuid primary key default gen_random_uuid(),
  escritorio_id uuid not null references public.escritorios(id) on delete cascade,
  cnpj text not null check (cnpj ~ '^\d{14}$'),
  razao_social text not null check (length(trim(razao_social)) between 2 and 200),
  nome_fantasia text,
  regime_atual public.regime not null default 'nao_sei',
  situacao public.situacao_cadastral,
  responsavel_id uuid,
  cnae_principal text,
  cnaes_secundarios text[] not null default '{}',
  natureza_juridica text,
  municipio text,
  uf char(2),
  optante_simples boolean,
  optante_mei boolean,
  abertura date,
  referencia_base text,
  origem_campos jsonb not null default '{}'::jsonb,
  criado_por uuid references auth.users(id),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (escritorio_id, cnpj),
  unique (id, escritorio_id),
  foreign key (escritorio_id, responsavel_id) references public.membros(escritorio_id, user_id)
);
create index empresas_escritorio_idx on public.empresas(escritorio_id);

create table public.estabelecimentos (
  id uuid primary key default gen_random_uuid(),
  escritorio_id uuid not null,
  empresa_id uuid not null,
  cnpj text not null check (cnpj ~ '^\d{14}$'),
  tipo text not null check (tipo in ('matriz','filial')),
  municipio text,
  uf char(2),
  situacao public.situacao_cadastral,
  foreign key (empresa_id, escritorio_id) references public.empresas(id, escritorio_id) on delete cascade,
  unique (escritorio_id, cnpj)
);
create index estabelecimentos_empresa_idx on public.estabelecimentos(empresa_id);

create table public.auditoria (
  id bigint generated always as identity primary key,
  escritorio_id uuid not null references public.escritorios(id) on delete restrict,
  seq bigint not null,
  ocorrido_em timestamptz not null default clock_timestamp(),
  usuario_id uuid,
  tipo text not null check (tipo in ('login','permissao','escritorio','convite','empresa','calculo','aprovacao','assistente','consulta_cnpj','regularizacao')),
  evento text not null check (length(evento) <= 200),
  alvo text check (alvo is null or length(alvo) <= 200),
  empresa_id uuid,
  detalhes jsonb not null default '{}'::jsonb,
  hash_anterior text,
  hash text not null,
  unique (escritorio_id, seq)
);

-- Funções auxiliares de acesso
create function public.mfa_ok() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(auth.jwt()->>'aal','aal1') = 'aal2'
      or not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified')
$$;

-- Pertence ao escritório (sem exigir 2FA): usado só para o usuário ver o próprio vínculo e o nome do escritório.
create function public.pertence(p_escritorio uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.membros m
                 where m.escritorio_id = p_escritorio and m.user_id = auth.uid() and m.ativo)
$$;

-- Papel efetivo: nulo se não for membro ativo ou se não cumprir a exigência de 2FA.
create function public.papel_em(p_escritorio uuid) returns public.papel
language sql stable security definer set search_path = '' as $$
  select m.papel from public.membros m
  where m.escritorio_id = p_escritorio and m.user_id = auth.uid() and m.ativo
    and public.mfa_ok()
    and (m.papel not in ('administrador','contador') or coalesce(auth.jwt()->>'aal','aal1') = 'aal2')
$$;

create function public.eh_membro(p_escritorio uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.papel_em(p_escritorio) is not null
$$;

create function public.tem_papel(p_escritorio uuid, p_papeis public.papel[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(public.papel_em(p_escritorio) = any(p_papeis), false)
$$;

-- Auditoria encadeada
create function public.auditoria_hash(p_anterior text, p_escritorio uuid, p_seq bigint, p_ocorrido timestamptz,
  p_usuario uuid, p_tipo text, p_evento text, p_alvo text, p_empresa uuid, p_detalhes jsonb) returns text
language sql stable set search_path = '' as $$
  select encode(extensions.digest(jsonb_build_array(
    p_anterior, p_escritorio, p_seq,
    to_char(p_ocorrido at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
    p_usuario, p_tipo, p_evento, p_alvo, p_empresa, p_detalhes)::text, 'sha256'), 'hex')
$$;

create function public.auditoria_encadear() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_ant text; v_seq bigint;
begin
  perform pg_advisory_xact_lock(hashtextextended('auditoria:' || new.escritorio_id::text, 0));
  select a.hash, a.seq into v_ant, v_seq from public.auditoria a
   where a.escritorio_id = new.escritorio_id order by a.seq desc limit 1;
  new.seq := coalesce(v_seq, 0) + 1;
  new.ocorrido_em := clock_timestamp();
  new.hash_anterior := v_ant;
  new.hash := public.auditoria_hash(v_ant, new.escritorio_id, new.seq, new.ocorrido_em, new.usuario_id,
                                    new.tipo, new.evento, new.alvo, new.empresa_id, new.detalhes);
  return new;
end $$;
create trigger auditoria_encadear before insert on public.auditoria
  for each row execute function public.auditoria_encadear();

create function public.auditoria_imutavel() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'Registros de auditoria não podem ser alterados nem apagados.';
end $$;
create trigger auditoria_imutavel before update or delete on public.auditoria
  for each row execute function public.auditoria_imutavel();
create trigger auditoria_sem_truncate before truncate on public.auditoria
  for each statement execute function public.auditoria_imutavel();

create function public.verificar_cadeia_auditoria(p_escritorio uuid)
returns table (integra boolean, total bigint, primeira_falha bigint)
language plpgsql stable security definer set search_path = '' as $$
declare r record; v_ant text := null; n bigint := 0;
begin
  if not public.tem_papel(p_escritorio, array['administrador','contador']::public.papel[]) then
    raise exception 'Sem permissão para verificar a auditoria.';
  end if;
  for r in select * from public.auditoria a where a.escritorio_id = p_escritorio order by a.seq loop
    n := n + 1;
    if r.seq <> n or r.hash_anterior is distinct from v_ant
       or r.hash <> public.auditoria_hash(v_ant, r.escritorio_id, r.seq, r.ocorrido_em, r.usuario_id,
                                          r.tipo, r.evento, r.alvo, r.empresa_id, r.detalhes) then
      return query select false, n, r.seq; return;
    end if;
    v_ant := r.hash;
  end loop;
  return query select true, n, null::bigint;
end $$;

-- Auditoria automática de alterações (só IDs e nomes de campos, nunca conteúdo)
create function public.auditar_alteracao() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_novo jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  v_velho jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  v_linha jsonb := coalesce(v_novo, v_velho);
  v_campos text[];
begin
  if tg_op = 'UPDATE' then
    select array_agg(k order by k) into v_campos
      from jsonb_object_keys(v_novo) as k
     where v_novo->k is distinct from v_velho->k and k <> 'atualizado_em';
    if v_campos is null then return null; end if;
  end if;
  insert into public.auditoria (escritorio_id, usuario_id, tipo, evento, alvo, empresa_id, detalhes)
  values (
    case when tg_table_name = 'escritorios' then (v_linha->>'id')::uuid else (v_linha->>'escritorio_id')::uuid end,
    auth.uid(),
    tg_argv[0],
    tg_table_name || '.' || lower(tg_op),
    coalesce(v_linha->>'id', v_linha->>'user_id'),
    case when tg_table_name = 'empresas' then (v_linha->>'id')::uuid
         when tg_table_name = 'estabelecimentos' then (v_linha->>'empresa_id')::uuid end,
    jsonb_strip_nulls(jsonb_build_object(
      'campos', to_jsonb(v_campos),
      'papel', case when tg_table_name in ('membros','convites') then v_linha->>'papel' end,
      'ativo', case when tg_table_name = 'membros' then v_linha->'ativo' end,
      'user_id', case when tg_table_name = 'membros' then v_linha->>'user_id' end))
  );
  return null;
end $$;

create trigger auditar after insert or update on public.escritorios
  for each row execute function public.auditar_alteracao('escritorio');
create trigger auditar after insert or update or delete on public.membros
  for each row execute function public.auditar_alteracao('permissao');
create trigger auditar after insert or update or delete on public.convites
  for each row execute function public.auditar_alteracao('convite');
create trigger auditar after insert or update or delete on public.empresas
  for each row execute function public.auditar_alteracao('empresa');
create trigger auditar after insert or update or delete on public.estabelecimentos
  for each row execute function public.auditar_alteracao('empresa');

-- Proteções de integridade
create function public.membros_proteger() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and old.user_id = auth.uid() then
    raise exception 'Você não pode alterar o seu próprio papel ou acesso.';
  end if;
  if tg_op = 'UPDATE' and (new.escritorio_id <> old.escritorio_id or new.user_id <> old.user_id) then
    raise exception 'Não é permitido mover um membro entre escritórios.';
  end if;
  if old.papel = 'administrador' and old.ativo
     and (tg_op = 'DELETE' or new.papel <> 'administrador' or not new.ativo)
     and not exists (select 1 from public.membros m
                     where m.escritorio_id = old.escritorio_id and m.papel = 'administrador'
                       and m.ativo and m.user_id <> old.user_id) then
    raise exception 'O escritório precisa de pelo menos um administrador ativo.';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
create trigger membros_proteger before update or delete on public.membros
  for each row execute function public.membros_proteger();

create function public.bloquear_troca_escritorio() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.escritorio_id <> old.escritorio_id then
    raise exception 'Não é permitido mudar o escritório de um registro.';
  end if;
  return new;
end $$;
create trigger bloquear_troca_escritorio before update on public.empresas
  for each row execute function public.bloquear_troca_escritorio();
create trigger bloquear_troca_escritorio before update on public.estabelecimentos
  for each row execute function public.bloquear_troca_escritorio();
create trigger bloquear_troca_escritorio before update on public.convites
  for each row execute function public.bloquear_troca_escritorio();

create function public.tocar_atualizado_em() returns trigger
language plpgsql set search_path = '' as $$
begin new.atualizado_em := now(); return new; end $$;
create trigger tocar_atualizado_em before update on public.empresas
  for each row execute function public.tocar_atualizado_em();

-- Perfil criado junto com o usuário
create function public.criar_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfis (user_id, nome, email)
  values (new.id, left(coalesce(new.raw_user_meta_data->>'nome', ''), 200), lower(new.email))
  on conflict (user_id) do nothing;
  return new;
end $$;
create trigger ao_criar_usuario after insert on auth.users
  for each row execute function public.criar_perfil();

-- Operações (RPC)
create function public.criar_escritorio(p_nome text, p_cnpj text, p_cidade text default null, p_uf text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Faça login para continuar.'; end if;
  if not exists (select 1 from auth.users u where u.id = v_uid and u.email_confirmed_at is not null) then
    raise exception 'Confirme o seu e-mail antes de criar um escritório.';
  end if;
  if (select count(*) from public.membros m where m.user_id = v_uid and m.papel = 'administrador') >= 3 then
    raise exception 'Limite de escritórios por usuário atingido.';
  end if;
  insert into public.escritorios (nome, cnpj, cidade, uf)
  values (trim(p_nome), regexp_replace(coalesce(p_cnpj, ''), '\D', '', 'g'), nullif(trim(p_cidade), ''), upper(nullif(trim(p_uf), '')))
  returning id into v_id;
  insert into public.membros (escritorio_id, user_id, papel) values (v_id, v_uid, 'administrador');
  return v_id;
end $$;

create function public.criar_convite(p_escritorio uuid, p_email text, p_papel public.papel)
returns text language plpgsql security definer set search_path = '' as $$
declare v_token text;
begin
  if not public.tem_papel(p_escritorio, array['administrador']::public.papel[]) then
    raise exception 'Apenas administradores podem convidar.';
  end if;
  if p_email is null or p_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'E-mail inválido.';
  end if;
  v_token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.convites (escritorio_id, email, papel, token_hash, convidado_por)
  values (p_escritorio, lower(trim(p_email)), p_papel,
          encode(extensions.digest(v_token, 'sha256'), 'hex'), auth.uid());
  return v_token;
end $$;

-- Dados mínimos do convite para a tela pública "Aceitar convite" (o token tem 256 bits).
create function public.obter_convite(p_token text)
returns table (escritorio text, papel public.papel, email text, convidado_por text, expira_em timestamptz, valido boolean)
language sql stable security definer set search_path = '' as $$
  select e.nome, c.papel, c.email, coalesce(nullif(p.nome, ''), 'Administrador'), c.expira_em,
         (c.aceito_em is null and c.expira_em > now())
    from public.convites c
    join public.escritorios e on e.id = c.escritorio_id
    left join public.perfis p on p.user_id = c.convidado_por
   where c.token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
$$;

create function public.aceitar_convite(p_token text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare c public.convites%rowtype; v_uid uuid := auth.uid(); v_email text;
begin
  if v_uid is null then raise exception 'Faça login para aceitar o convite.'; end if;
  select lower(u.email) into v_email from auth.users u where u.id = v_uid and u.email_confirmed_at is not null;
  if v_email is null then raise exception 'Confirme o seu e-mail antes de aceitar o convite.'; end if;
  select * into c from public.convites
   where token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex') for update;
  if not found or c.aceito_em is not null or c.expira_em < now() then
    raise exception 'Convite inválido ou expirado.';
  end if;
  if c.email <> v_email then raise exception 'Este convite foi enviado para outro e-mail.'; end if;
  if exists (select 1 from public.membros m where m.escritorio_id = c.escritorio_id and m.user_id = v_uid) then
    raise exception 'Você já faz parte deste escritório. Peça ao administrador para reativar o seu acesso.';
  end if;
  insert into public.membros (escritorio_id, user_id, papel) values (c.escritorio_id, v_uid, c.papel);
  update public.convites set aceito_em = now(), aceito_por = v_uid where id = c.id;
  return c.escritorio_id;
end $$;

create function public.registrar_evento(p_escritorio uuid, p_tipo text, p_evento text,
  p_alvo text default null, p_empresa uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_tipo not in ('login','assistente','consulta_cnpj') then
    raise exception 'Tipo de evento não permitido.';
  end if;
  if not (public.eh_membro(p_escritorio) or (p_tipo = 'login' and public.pertence(p_escritorio))) then
    raise exception 'Sem acesso a este escritório.';
  end if;
  if p_empresa is not null and not exists
     (select 1 from public.empresas e where e.id = p_empresa and e.escritorio_id = p_escritorio) then
    raise exception 'Empresa inválida.';
  end if;
  insert into public.auditoria (escritorio_id, usuario_id, tipo, evento, alvo, empresa_id)
  values (p_escritorio, auth.uid(), p_tipo, left(p_evento, 200), left(p_alvo, 200), p_empresa);
end $$;

-- RLS
alter table public.escritorios enable row level security;
alter table public.perfis enable row level security;
alter table public.membros enable row level security;
alter table public.convites enable row level security;
alter table public.empresas enable row level security;
alter table public.estabelecimentos enable row level security;
alter table public.auditoria enable row level security;
alter table public.escritorios force row level security;
alter table public.perfis force row level security;
alter table public.membros force row level security;
alter table public.convites force row level security;
alter table public.empresas force row level security;
alter table public.estabelecimentos force row level security;
alter table public.auditoria force row level security;

create policy escritorios_ler on public.escritorios for select to authenticated
  using (public.pertence(id));
create policy escritorios_editar on public.escritorios for update to authenticated
  using (public.tem_papel(id, array['administrador']::public.papel[]))
  with check (public.tem_papel(id, array['administrador']::public.papel[]));

create policy perfis_ler on public.perfis for select to authenticated
  using (user_id = auth.uid() or exists (
    select 1 from public.membros m where m.user_id = perfis.user_id and public.eh_membro(m.escritorio_id)));
create policy perfis_editar on public.perfis for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy membros_ler on public.membros for select to authenticated
  using (user_id = auth.uid() or public.eh_membro(escritorio_id));
create policy membros_editar on public.membros for update to authenticated
  using (public.tem_papel(escritorio_id, array['administrador']::public.papel[]))
  with check (public.tem_papel(escritorio_id, array['administrador']::public.papel[]));
create policy membros_remover on public.membros for delete to authenticated
  using (public.tem_papel(escritorio_id, array['administrador']::public.papel[]));

create policy convites_ler on public.convites for select to authenticated
  using (public.tem_papel(escritorio_id, array['administrador']::public.papel[]));
create policy convites_remover on public.convites for delete to authenticated
  using (public.tem_papel(escritorio_id, array['administrador']::public.papel[]) and aceito_em is null);

create policy empresas_ler on public.empresas for select to authenticated
  using (public.eh_membro(escritorio_id));
create policy empresas_criar on public.empresas for insert to authenticated
  with check (public.tem_papel(escritorio_id, array['administrador','contador','analista']::public.papel[]));
create policy empresas_editar on public.empresas for update to authenticated
  using (public.tem_papel(escritorio_id, array['administrador','contador','analista']::public.papel[]))
  with check (public.tem_papel(escritorio_id, array['administrador','contador','analista']::public.papel[]));
create policy empresas_remover on public.empresas for delete to authenticated
  using (public.tem_papel(escritorio_id, array['administrador']::public.papel[]));

create policy estabelecimentos_ler on public.estabelecimentos for select to authenticated
  using (public.eh_membro(escritorio_id));
create policy estabelecimentos_criar on public.estabelecimentos for insert to authenticated
  with check (public.tem_papel(escritorio_id, array['administrador','contador','analista']::public.papel[]));
create policy estabelecimentos_editar on public.estabelecimentos for update to authenticated
  using (public.tem_papel(escritorio_id, array['administrador','contador','analista']::public.papel[]))
  with check (public.tem_papel(escritorio_id, array['administrador','contador','analista']::public.papel[]));
create policy estabelecimentos_remover on public.estabelecimentos for delete to authenticated
  using (public.tem_papel(escritorio_id, array['administrador']::public.papel[]));

create policy auditoria_ler on public.auditoria for select to authenticated
  using (public.tem_papel(escritorio_id, array['administrador','contador']::public.papel[]));

grant select, update on public.escritorios to authenticated;
grant select, update on public.perfis to authenticated;
grant select, update, delete on public.membros to authenticated;
grant select, delete on public.convites to authenticated;
grant select, insert, update, delete on public.empresas, public.estabelecimentos to authenticated;
grant select on public.auditoria to authenticated;

-- Privilégios
revoke all on public.escritorios, public.perfis, public.membros, public.convites,
              public.empresas, public.estabelecimentos, public.auditoria from anon;
revoke insert, delete on public.escritorios from authenticated;
revoke insert, delete on public.perfis from authenticated;
revoke update on public.perfis from authenticated;
grant update (nome, crc) on public.perfis to authenticated;
revoke insert on public.membros from authenticated;
revoke update on public.membros from authenticated;
grant update (papel, ativo) on public.membros to authenticated;
revoke insert, update on public.convites from authenticated;
revoke update on public.escritorios from authenticated;
grant update (nome, cidade, uf, email, telefone, cor_relatorio, logo_path) on public.escritorios to authenticated;
revoke insert, update, delete, truncate on public.auditoria from authenticated;

revoke execute on all functions in schema public from public, anon;
grant execute on function public.mfa_ok(), public.pertence(uuid), public.papel_em(uuid), public.eh_membro(uuid),
  public.tem_papel(uuid, public.papel[]), public.verificar_cadeia_auditoria(uuid),
  public.criar_escritorio(text, text, text, text), public.criar_convite(uuid, text, public.papel),
  public.obter_convite(text), public.aceitar_convite(text),
  public.registrar_evento(uuid, text, text, text, uuid) to authenticated;
grant execute on function public.obter_convite(text) to anon;

-- ===== Ajustes =====

revoke execute on function public.auditar_alteracao(), public.auditoria_encadear(), public.criar_perfil(),
  public.membros_proteger(), public.auditoria_imutavel(), public.bloquear_troca_escritorio(),
  public.tocar_atualizado_em() from authenticated, anon, public;
revoke execute on function public.auditoria_hash(text, uuid, bigint, timestamptz, uuid, text, text, text, uuid, jsonb)
  from authenticated, anon, public;
create index empresas_responsavel_idx on public.empresas (escritorio_id, responsavel_id);
create index estabelecimentos_empresa_escritorio_idx on public.estabelecimentos (empresa_id, escritorio_id);

commit;
