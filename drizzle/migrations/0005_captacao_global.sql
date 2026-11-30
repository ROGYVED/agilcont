-- ÁgilConte — fila global de captação, distribuição e conversão de leads.
-- Execute depois da migração 0004_captacao_leads.sql.

begin;

alter table public.leads
  alter column escritorio_id drop not null,
  add column responsavel_id uuid references auth.users(id) on delete set null,
  add column distribuido_por uuid references auth.users(id) on delete set null,
  add column distribuido_em timestamptz,
  add column empresa_id uuid references public.empresas(id) on delete set null,
  add column diagnostico_id uuid references public.diagnosticos(id) on delete set null,
  add column expira_em timestamptz;

update public.leads
set expira_em = criado_em + interval '90 days'
where expira_em is null and etapa <> 'convertido';

update public.leads
set expira_em = null
where etapa = 'convertido';

alter table public.leads
  alter column expira_em set default now() + interval '90 days',
  add constraint leads_distribuicao_consistente check (
    escritorio_id is not null
    or (
      responsavel_id is null
      and distribuido_por is null
      and distribuido_em is null
      and empresa_id is null
      and diagnostico_id is null
    )
  );

create index leads_fila_global_idx
  on public.leads (criado_em desc)
  where escritorio_id is null and etapa <> 'convertido';
create index leads_responsavel_etapa_idx
  on public.leads (escritorio_id, responsavel_id, etapa, criado_em desc)
  where escritorio_id is not null;
create index leads_expiracao_idx
  on public.leads (expira_em)
  where expira_em is not null and etapa <> 'convertido';

drop policy if exists leads_ler on public.leads;
drop policy if exists leads_criar on public.leads;
drop policy if exists leads_editar on public.leads;

create policy leads_ler on public.leads for select to authenticated
  using (
    public.admin_sistema_pode_operar()
    or (
      escritorio_id is not null
      and (
        public.tem_papel(escritorio_id, array['administrador','contador']::public.papel[])
        or responsavel_id = auth.uid()
      )
    )
  );

create policy leads_editar on public.leads for update to authenticated
  using (
    public.admin_sistema_pode_operar()
    or (
      escritorio_id is not null
      and (
        public.tem_papel(escritorio_id, array['administrador','contador']::public.papel[])
        or responsavel_id = auth.uid()
      )
    )
  )
  with check (
    public.admin_sistema_pode_operar()
    or (
      escritorio_id is not null
      and (
        public.tem_papel(escritorio_id, array['administrador','contador']::public.papel[])
        or responsavel_id = auth.uid()
      )
    )
  );

revoke insert, update on public.leads from authenticated;
grant select on public.leads to authenticated;
grant update (etapa, atualizado_em) on public.leads to authenticated;
grant all on public.leads to service_role;

create table public.leads_eventos (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  escritorio_id uuid references public.escritorios(id) on delete set null,
  tipo text not null check (tipo in ('capturado','distribuido','mensagem_enviada','mensagem_falhou','etapa_alterada','convertido','expirado')),
  detalhes jsonb not null default '{}'::jsonb,
  usuario_id uuid references auth.users(id) on delete set null,
  criado_em timestamptz not null default now()
);

alter table public.leads_eventos enable row level security;
alter table public.leads_eventos force row level security;

create policy leads_eventos_ler on public.leads_eventos for select to authenticated
  using (
    public.admin_sistema_pode_operar()
    or exists (
      select 1
      from public.leads l
      where l.id = lead_id
        and l.escritorio_id is not null
        and (
          public.tem_papel(l.escritorio_id, array['administrador','contador']::public.papel[])
          or l.responsavel_id = auth.uid()
        )
    )
  );

revoke all on public.leads_eventos from anon, authenticated;
grant select on public.leads_eventos to authenticated;
grant all on public.leads_eventos to service_role;

create function public.leads_registrar_evento()
returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    insert into public.leads_eventos (lead_id, escritorio_id, tipo, usuario_id)
    values (new.id, new.escritorio_id, 'capturado', auth.uid());
    return new;
  end if;

  if old.escritorio_id is distinct from new.escritorio_id then
    insert into public.leads_eventos (lead_id, escritorio_id, tipo, detalhes, usuario_id)
    values (
      new.id,
      new.escritorio_id,
      'distribuido',
      jsonb_build_object('responsavel_id', new.responsavel_id),
      auth.uid()
    );
  elsif old.etapa is distinct from new.etapa then
    insert into public.leads_eventos (lead_id, escritorio_id, tipo, detalhes, usuario_id)
    values (
      new.id,
      new.escritorio_id,
      case when new.etapa = 'convertido' then 'convertido' else 'etapa_alterada' end,
      jsonb_build_object(
        'de', old.etapa,
        'para', new.etapa,
        'empresa_id', new.empresa_id,
        'diagnostico_id', new.diagnostico_id
      ),
      auth.uid()
    );
  end if;

  return new;
end
$$;

create trigger leads_registrar_evento
  after insert or update on public.leads
  for each row execute function public.leads_registrar_evento();

create function public.atribuir_lead_global(
  p_lead_id uuid,
  p_escritorio_id uuid,
  p_responsavel_id uuid
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_escritorio uuid;
begin
  if not public.admin_sistema_pode_operar() then
    raise exception 'Somente o administrador global com 2FA pode distribuir leads.';
  end if;

  if not exists (
    select 1
    from public.membros m
    where m.escritorio_id = p_escritorio_id
      and m.user_id = p_responsavel_id
      and m.ativo
      and m.papel in ('administrador','contador','analista')
  ) then
    raise exception 'O responsável deve ser um membro ativo e autorizado do escritório.';
  end if;

  select l.escritorio_id into v_escritorio
  from public.leads l
  where l.id = p_lead_id
  for update;

  if not found or v_escritorio is not null then
    raise exception 'Lead não encontrado ou já distribuído.';
  end if;

  update public.leads
  set escritorio_id = p_escritorio_id,
      responsavel_id = p_responsavel_id,
      distribuido_por = auth.uid(),
      distribuido_em = now(),
      atualizado_em = now()
  where id = p_lead_id;
end
$$;

create function public.converter_lead(p_lead_id uuid)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_lead public.leads%rowtype;
  v_empresa uuid;
  v_diagnostico uuid;
  v_periodo text;
begin
  select * into v_lead
  from public.leads l
  where l.id = p_lead_id
  for update;

  if not found then
    raise exception 'Lead não encontrado.';
  end if;
  if v_lead.escritorio_id is null or v_lead.responsavel_id is null then
    raise exception 'Distribua o lead a um escritório e responsável antes de convertê-lo.';
  end if;
  if v_lead.etapa = 'convertido' then
    if v_lead.empresa_id is null or v_lead.diagnostico_id is null then
      raise exception 'O lead convertido não possui empresa ou diagnóstico vinculado.';
    end if;
    return jsonb_build_object(
      'empresaId', v_lead.empresa_id,
      'diagnosticoId', v_lead.diagnostico_id
    );
  end if;
  if not (
    public.admin_sistema_pode_operar()
    or public.tem_papel(v_lead.escritorio_id, array['administrador','contador']::public.papel[])
    or (
      v_lead.responsavel_id = auth.uid()
      and public.eh_membro(v_lead.escritorio_id)
      and public.mfa_ok()
    )
  ) then
    raise exception 'Sem permissão para converter este lead.';
  end if;

  insert into public.empresas (
    escritorio_id, cnpj, razao_social, nome_fantasia, regime_atual, situacao,
    responsavel_id, cnae_principal, municipio, uf, optante_simples, optante_mei,
    abertura, criado_por, origem_campos
  ) values (
    v_lead.escritorio_id, v_lead.cnpj, v_lead.razao_social, nullif(v_lead.nome_fantasia, ''),
    v_lead.regime_atual, v_lead.situacao, v_lead.responsavel_id, v_lead.cnae_principal,
    v_lead.municipio, v_lead.uf, v_lead.optante_simples, v_lead.optante_mei,
    v_lead.abertura, auth.uid(),
    jsonb_build_object(
      'cnpj', 'base_cnpj',
      'razao_social', 'base_cnpj',
      'nome_fantasia', 'base_cnpj',
      'situacao', 'base_cnpj',
      'cnae_principal', 'base_cnpj',
      'municipio', 'base_cnpj',
      'uf', 'base_cnpj',
      'optante_simples', 'base_cnpj',
      'optante_mei', 'base_cnpj',
      'abertura', 'base_cnpj',
      'regime_atual', 'usuario'
    )
  )
  on conflict (escritorio_id, cnpj) do nothing
  returning id into v_empresa;

  if v_empresa is null then
    select e.id into v_empresa
    from public.empresas e
    where e.escritorio_id = v_lead.escritorio_id and e.cnpj = v_lead.cnpj;
  end if;
  if v_empresa is null then
    raise exception 'Não foi possível criar ou localizar a empresa do lead.';
  end if;

  insert into public.diagnosticos (
    escritorio_id, empresa_id, responsavel_id, status, criado_por
  ) values (
    v_lead.escritorio_id, v_empresa, v_lead.responsavel_id, 'aguardando_dados', auth.uid()
  )
  returning id into v_diagnostico;

  v_periodo := v_lead.periodo_inicio || ' a ' || v_lead.periodo_fim;
  insert into public.dados_informados (
    escritorio_id, diagnostico_id, versao, campo, valor, periodo, origem, qualidade, autor_id
  ) values
    (v_lead.escritorio_id, v_diagnostico, 1, 'faturamento12m',
      to_jsonb(v_lead.faturamento_declarado), v_periodo, 'usuario', 'declarado', auth.uid()),
    (v_lead.escritorio_id, v_diagnostico, 1, 'periodoApuracao',
      to_jsonb(v_lead.periodo_fim), v_lead.periodo_fim, 'usuario', 'declarado', auth.uid()),
    (v_lead.escritorio_id, v_diagnostico, 1, 'regimeAtual',
      to_jsonb(v_lead.regime_atual::text), v_periodo, 'usuario', 'declarado', auth.uid()),
    (v_lead.escritorio_id, v_diagnostico, 1, 'situacaoCadastral',
      coalesce(to_jsonb(v_lead.situacao::text), 'null'::jsonb), null, 'base_cnpj', 'confirmado', auth.uid()),
    (v_lead.escritorio_id, v_diagnostico, 1, 'optanteSimples',
      coalesce(to_jsonb(v_lead.optante_simples), 'null'::jsonb), null, 'base_cnpj', 'confirmado', auth.uid()),
    (v_lead.escritorio_id, v_diagnostico, 1, 'optanteMei',
      coalesce(to_jsonb(v_lead.optante_mei), 'null'::jsonb), null, 'base_cnpj', 'confirmado', auth.uid());

  update public.leads
  set etapa = 'convertido',
      empresa_id = v_empresa,
      diagnostico_id = v_diagnostico,
      expira_em = null,
      atualizado_em = now()
  where id = p_lead_id;

  return jsonb_build_object('empresaId', v_empresa, 'diagnosticoId', v_diagnostico);
end
$$;

create function public.expurgar_leads_expirados()
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_excluidos integer;
begin
  delete from public.leads
  where etapa <> 'convertido' and expira_em <= now();
  get diagnostics v_excluidos = row_count;
  return v_excluidos;
end
$$;

create function public.resumo_master_global()
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_escritorios jsonb;
  v_etapas jsonb;
begin
  if not public.admin_sistema_pode_operar() then
    raise exception 'Acesso restrito ao administrador global com 2FA.';
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', e.id,
        'nome', e.nome,
        'cidade', e.cidade,
        'uf', e.uf,
        'empresas', (select count(*) from public.empresas em where em.escritorio_id = e.id),
        'diagnosticos', (select count(*) from public.diagnosticos d where d.escritorio_id = e.id),
        'leads', (select count(*) from public.leads l where l.escritorio_id = e.id)
      )
      order by e.nome
    ),
    '[]'::jsonb
  )
  into v_escritorios
  from public.escritorios e;

  select coalesce(jsonb_object_agg(s.etapa, s.total), '{}'::jsonb)
  into v_etapas
  from (
    select l.etapa, count(*) as total
    from public.leads l
    group by l.etapa
  ) s;

  return jsonb_build_object(
    'totais', jsonb_build_object(
      'escritorios', (select count(*) from public.escritorios),
      'empresas', (select count(*) from public.empresas),
      'diagnosticos', (select count(*) from public.diagnosticos),
      'leads', (select count(*) from public.leads),
      'leadsSemAtribuicao', (select count(*) from public.leads where escritorio_id is null),
      'leadsPorEtapa', v_etapas
    ),
    'escritorios', v_escritorios
  );
end
$$;

revoke all on function public.atribuir_lead_global(uuid, uuid, uuid) from public, anon;
revoke all on function public.converter_lead(uuid) from public, anon;
revoke all on function public.expurgar_leads_expirados() from public, anon, authenticated;
revoke all on function public.resumo_master_global() from public, anon;
revoke all on function public.leads_registrar_evento() from public, anon, authenticated;
grant execute on function public.atribuir_lead_global(uuid, uuid, uuid) to authenticated;
grant execute on function public.converter_lead(uuid) to authenticated;
grant execute on function public.expurgar_leads_expirados() to service_role;
grant execute on function public.resumo_master_global() to authenticated;

commit;
