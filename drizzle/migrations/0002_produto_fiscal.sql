-- ÁgilConte — modelo fiscal completo do MVP
-- Execute depois de banco/00_instalar_tudo.sql ou de banco/01_estrutura.sql + 02_ajustes.sql.

create type public.status_diagnostico as enum (
  'rascunho','aguardando_dados','pronto_calcular','calculado','em_revisao','aprovado','rejeitado','arquivado'
);
create type public.status_regra as enum ('proposta','em_revisao','aprovada','rejeitada','substituida');
create type public.qualidade_dado as enum ('confirmado','estimado','declarado','desconhecido');
create type public.status_lacuna as enum ('aberta','respondida','ausente');
create type public.resultado_regime as enum ('A','B','C');
create type public.status_job as enum ('pendente','processando','concluido','falhou');
create type public.tipo_relatorio as enum ('resumo','tecnico');
create type public.origem_dado as enum ('base_cnpj','usuario','documento','ia');

create table public.fontes_legais (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  norma text not null,
  artigo text,
  url text,
  arquivo_path text,
  trecho text,
  consultado_em date not null default current_date,
  criado_em timestamptz not null default now()
);

create table public.regras (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  tributo text not null,
  regime text not null,
  escopo jsonb not null default '{}'::jsonb,
  vigente_de date not null,
  vigente_ate date,
  status public.status_regra not null default 'proposta',
  formula text not null,
  parametros jsonb not null default '{}'::jsonb,
  fonte_id uuid references public.fontes_legais(id),
  proposta_por uuid references auth.users(id),
  aprovada_por uuid references auth.users(id),
  aprovada_em timestamptz,
  comentario text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table public.regra_versoes (
  id uuid primary key default gen_random_uuid(),
  regra_id uuid not null references public.regras(id) on delete cascade,
  versao integer not null,
  parametros jsonb not null,
  vigencia jsonb not null,
  casos_teste jsonb not null default '[]'::jsonb,
  valido boolean not null default false,
  aprovado_por uuid references auth.users(id),
  aprovado_em timestamptz,
  criado_em timestamptz not null default now(),
  unique (regra_id, versao)
);

create table public.motor_versoes (
  versao text primary key,
  descricao text not null,
  publica_em timestamptz not null default now(),
  ativa boolean not null default true
);
insert into public.motor_versoes (versao, descricao)
values ('1.0.0', 'Versão inicial do motor tributário')
on conflict (versao) do nothing;

create table public.cnpj_base (
  cnpj text primary key check (cnpj ~ '^\d{14}$'),
  razao_social text not null,
  nome_fantasia text,
  situacao public.situacao_cadastral not null,
  cnae_principal text,
  cnaes_secundarios text[] not null default '{}',
  natureza_juridica text,
  municipio text,
  uf char(2),
  optante_simples boolean,
  optante_mei boolean,
  abertura date,
  data_referencia date not null,
  atualizado_em timestamptz not null default now()
);

create table public.diagnosticos (
  id uuid primary key default gen_random_uuid(),
  escritorio_id uuid not null references public.escritorios(id) on delete cascade,
  empresa_id uuid not null,
  responsavel_id uuid,
  status public.status_diagnostico not null default 'rascunho',
  versao_atual integer not null default 1,
  versao_regras text,
  versao_motor text,
  criado_por uuid references auth.users(id),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (id, escritorio_id),
  foreign key (empresa_id, escritorio_id) references public.empresas(id, escritorio_id) on delete cascade,
  foreign key (escritorio_id, responsavel_id) references public.membros(escritorio_id, user_id)
);

create table public.diagnostico_versoes (
  id uuid primary key default gen_random_uuid(),
  escritorio_id uuid not null,
  diagnostico_id uuid not null,
  versao integer not null,
  snapshot jsonb not null,
  hash text not null,
  autor_id uuid references auth.users(id),
  criado_em timestamptz not null default now(),
  congelada_em timestamptz,
  unique (diagnostico_id, versao),
  foreign key (diagnostico_id, escritorio_id) references public.diagnosticos(id, escritorio_id) on delete cascade
);

create table public.dados_informados (
  id uuid primary key default gen_random_uuid(),
  escritorio_id uuid not null,
  diagnostico_id uuid not null,
  versao integer not null,
  campo text not null,
  valor jsonb not null,
  periodo text,
  origem public.origem_dado,
  qualidade public.qualidade_dado not null default 'confirmado',
  autor_id uuid references auth.users(id),
  criado_em timestamptz not null default now(),
  foreign key (diagnostico_id, escritorio_id) references public.diagnosticos(id, escritorio_id) on delete cascade
);

create table public.lacunas (
  id uuid primary key default gen_random_uuid(),
  escritorio_id uuid not null,
  diagnostico_id uuid not null,
  versao integer not null,
  campo text not null,
  pergunta text not null,
  motivo text,
  impacto text,
  regimes text[] not null default '{}',
  status public.status_lacuna not null default 'aberta',
  resposta jsonb,
  respondida_por uuid references auth.users(id),
  respondida_em timestamptz,
  foreign key (diagnostico_id, escritorio_id) references public.diagnosticos(id, escritorio_id) on delete cascade
);

create table public.calculos (
  id uuid primary key default gen_random_uuid(),
  escritorio_id uuid not null,
  diagnostico_id uuid not null,
  versao integer not null,
  motor_versao text not null references public.motor_versoes(versao),
  entradas jsonb not null,
  intermediarios jsonb not null default '{}'::jsonb,
  memoria jsonb not null default '[]'::jsonb,
  resultado jsonb not null,
  regras_versoes jsonb not null,
  hash text not null,
  criado_por uuid references auth.users(id),
  criado_em timestamptz not null default now(),
  unique (id, escritorio_id),
  foreign key (diagnostico_id, escritorio_id) references public.diagnosticos(id, escritorio_id) on delete cascade
);

create table public.comparacoes (
  id uuid primary key default gen_random_uuid(),
  escritorio_id uuid not null,
  calculo_id uuid not null,
  regime text not null,
  resultado public.resultado_regime not null,
  tributos_mensais numeric,
  tributos_anuais numeric,
  aliquota_efetiva numeric,
  faltando text[] not null default '{}',
  riscos text[] not null default '{}',
  sensibilidade jsonb not null default '[]'::jsonb,
  foreign key (calculo_id, escritorio_id) references public.calculos(id, escritorio_id) on delete cascade
);

create table public.cenarios_regularizacao (
  id uuid primary key default gen_random_uuid(),
  escritorio_id uuid not null,
  diagnostico_id uuid not null,
  tributos_estimados numeric not null,
  multa_estimada numeric not null default 0,
  juros_estimados numeric not null default 0,
  observacao text,
  criado_por uuid references auth.users(id),
  criado_em timestamptz not null default now(),
  foreign key (diagnostico_id, escritorio_id) references public.diagnosticos(id, escritorio_id) on delete cascade
);

create table public.aprovacoes (
  id uuid primary key default gen_random_uuid(),
  escritorio_id uuid not null,
  diagnostico_id uuid not null,
  versao integer not null,
  decisao text not null check (decisao in ('aprovar','ajustes','rejeitar')),
  comentario text,
  aprovado_por uuid not null references auth.users(id),
  criado_em timestamptz not null default now(),
  foreign key (diagnostico_id, escritorio_id) references public.diagnosticos(id, escritorio_id) on delete cascade
);

create table public.relatorios (
  id uuid primary key default gen_random_uuid(),
  escritorio_id uuid not null,
  diagnostico_id uuid not null,
  versao integer not null,
  tipo public.tipo_relatorio not null,
  identificador text not null unique,
  arquivo_path text,
  hash text,
  criado_por uuid references auth.users(id),
  criado_em timestamptz not null default now(),
  foreign key (diagnostico_id, escritorio_id) references public.diagnosticos(id, escritorio_id) on delete cascade
);

create table public.ia_execucoes (
  id uuid primary key default gen_random_uuid(),
  escritorio_id uuid not null,
  diagnostico_id uuid,
  tipo text not null,
  pedido_hash text not null,
  dados_minimizados jsonb not null default '{}'::jsonb,
  ferramentas jsonb not null default '[]'::jsonb,
  resultado_hash text,
  custo numeric,
  criado_por uuid references auth.users(id),
  criado_em timestamptz not null default now()
);

create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  escritorio_id uuid not null,
  tipo text not null,
  status public.status_job not null default 'pendente',
  progresso integer not null default 0 check (progresso between 0 and 100),
  entrada jsonb not null default '{}'::jsonb,
  resultado jsonb,
  erro text,
  tentativas integer not null default 0,
  criado_por uuid references auth.users(id),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- Índices e atualização automática
create index regras_vigencia_idx on public.regras(regime, vigente_de, vigente_ate, status);
create index cnpj_referencia_idx on public.cnpj_base(data_referencia);
create index diagnosticos_escritorio_idx on public.diagnosticos(escritorio_id, atualizado_em desc);
create index diagnostico_versoes_idx on public.diagnostico_versoes(diagnostico_id, versao desc);
create index dados_diag_idx on public.dados_informados(diagnostico_id, versao);
create index lacunas_diag_idx on public.lacunas(diagnostico_id, versao);
create index calculos_diag_idx on public.calculos(diagnostico_id, versao desc);
create index jobs_escritorio_idx on public.jobs(escritorio_id, criado_em desc);

create trigger tocar_diagnostico before update on public.diagnosticos
  for each row execute function public.tocar_atualizado_em();
create trigger tocar_regra before update on public.regras
  for each row execute function public.tocar_atualizado_em();

-- Pacote fiscal: somente leitura global para usuários autenticados
alter table public.fontes_legais enable row level security;
alter table public.regras enable row level security;
alter table public.regra_versoes enable row level security;
alter table public.motor_versoes enable row level security;
alter table public.cnpj_base enable row level security;

alter table public.diagnosticos enable row level security;
alter table public.diagnostico_versoes enable row level security;
alter table public.dados_informados enable row level security;
alter table public.lacunas enable row level security;
alter table public.calculos enable row level security;
alter table public.comparacoes enable row level security;
alter table public.cenarios_regularizacao enable row level security;
alter table public.aprovacoes enable row level security;
alter table public.relatorios enable row level security;
alter table public.ia_execucoes enable row level security;
alter table public.jobs enable row level security;

alter table public.diagnosticos force row level security;
alter table public.diagnostico_versoes force row level security;
alter table public.dados_informados force row level security;
alter table public.lacunas force row level security;
alter table public.calculos force row level security;
alter table public.comparacoes force row level security;
alter table public.cenarios_regularizacao force row level security;
alter table public.aprovacoes force row level security;
alter table public.relatorios force row level security;
alter table public.ia_execucoes force row level security;
alter table public.jobs force row level security;

create policy globais_ler_fontes on public.fontes_legais for select to authenticated using (true);
create policy globais_ler_regras on public.regras for select to authenticated using (true);
create policy globais_ler_regra_versoes on public.regra_versoes for select to authenticated using (true);
create policy globais_ler_motor on public.motor_versoes for select to authenticated using (true);
create policy globais_ler_cnpj on public.cnpj_base for select to authenticated using (true);
create policy globais_editar_regras on public.regras for all to authenticated
  using (exists (
    select 1 from public.membros m
    where m.user_id = auth.uid() and m.ativo
      and m.papel in ('administrador','contador')
  ))
  with check (exists (
    select 1 from public.membros m
    where m.user_id = auth.uid() and m.ativo
      and m.papel in ('administrador','contador')
  ));

create policy diagnosticos_ler on public.diagnosticos for select to authenticated
  using (public.eh_membro(escritorio_id));
create policy diagnosticos_escrever on public.diagnosticos for all to authenticated
  using (public.tem_papel(escritorio_id, array['administrador','contador','analista']::public.papel[]))
  with check (public.tem_papel(escritorio_id, array['administrador','contador','analista']::public.papel[]));

create policy versoes_ler on public.diagnostico_versoes for select to authenticated
  using (public.eh_membro(escritorio_id));
create policy dados_ler on public.dados_informados for select to authenticated
  using (public.eh_membro(escritorio_id));
create policy dados_escrever on public.dados_informados for all to authenticated
  using (public.tem_papel(escritorio_id, array['administrador','contador','analista']::public.papel[]))
  with check (public.tem_papel(escritorio_id, array['administrador','contador','analista']::public.papel[]));

create policy lacunas_ler on public.lacunas for select to authenticated
  using (public.eh_membro(escritorio_id));
create policy lacunas_escrever on public.lacunas for all to authenticated
  using (public.tem_papel(escritorio_id, array['administrador','contador','analista']::public.papel[]))
  with check (public.tem_papel(escritorio_id, array['administrador','contador','analista']::public.papel[]));

create policy calculos_ler on public.calculos for select to authenticated
  using (public.eh_membro(escritorio_id));
create policy calculos_criar on public.calculos for insert to authenticated
  with check (public.tem_papel(escritorio_id, array['administrador','contador','analista']::public.papel[]));
create policy comparacoes_ler on public.comparacoes for select to authenticated
  using (public.eh_membro(escritorio_id));
create policy comparacoes_criar on public.comparacoes for insert to authenticated
  with check (public.tem_papel(escritorio_id, array['administrador','contador','analista']::public.papel[]));
create policy regularizacao_ler on public.cenarios_regularizacao for select to authenticated
  using (public.tem_papel(escritorio_id, array['administrador','contador']::public.papel[]));

create policy aprovacoes_ler on public.aprovacoes for select to authenticated
  using (public.eh_membro(escritorio_id));
create policy aprovacoes_escrever on public.aprovacoes for insert to authenticated
  with check (public.tem_papel(escritorio_id, array['administrador','contador']::public.papel[]));

create policy relatorios_ler on public.relatorios for select to authenticated
  using (public.eh_membro(escritorio_id));
create policy relatorios_criar on public.relatorios for insert to authenticated
  with check (public.tem_papel(escritorio_id, array['administrador','contador','analista']::public.papel[]));
create policy ia_ler on public.ia_execucoes for select to authenticated
  using (public.eh_membro(escritorio_id));
create policy ia_criar on public.ia_execucoes for insert to authenticated
  with check (public.eh_membro(escritorio_id));
create policy jobs_ler on public.jobs for select to authenticated
  using (public.eh_membro(escritorio_id));
create policy jobs_criar on public.jobs for insert to authenticated
  with check (public.tem_papel(escritorio_id, array['administrador','contador','analista']::public.papel[]));

create or replace function public.registrar_evento(p_escritorio uuid, p_tipo text, p_evento text,
  p_alvo text default null, p_empresa uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_tipo not in ('login','assistente','consulta_cnpj','calculo','aprovacao','regularizacao','permissao','escritorio','convite','empresa') then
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

grant select on public.fontes_legais, public.regra_versoes, public.motor_versoes, public.cnpj_base to authenticated;
grant select, insert, update on public.regras to authenticated;
grant select, insert, update, delete on public.diagnosticos, public.diagnostico_versoes,
  public.dados_informados, public.lacunas, public.calculos, public.comparacoes,
  public.cenarios_regularizacao, public.aprovacoes, public.relatorios, public.ia_execucoes,
  public.jobs to authenticated;
