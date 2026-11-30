-- ÁgilConte — links públicos de captação e CRM de leads por escritório.
-- Execute depois de banco/06_master_global.sql.

begin;

alter table public.escritorios
  add column slug_publico uuid not null default gen_random_uuid();

create unique index escritorios_slug_publico_uidx
  on public.escritorios (slug_publico);

create table public.leads (
  id uuid primary key default gen_random_uuid(),
  escritorio_id uuid not null references public.escritorios(id) on delete cascade,
  nome_contato text not null check (length(trim(nome_contato)) between 2 and 150),
  email text not null check (length(trim(email)) between 5 and 320),
  telefone text not null check (telefone ~ '^\d{10,13}$'),
  cnpj text not null check (cnpj ~ '^\d{14}$'),
  razao_social text not null check (length(trim(razao_social)) between 2 and 200),
  nome_fantasia text not null default '',
  situacao public.situacao_cadastral,
  cnae_principal text,
  municipio text,
  uf char(2),
  optante_simples boolean,
  optante_mei boolean,
  abertura date,
  faturamento_declarado numeric(14,2) not null check (faturamento_declarado > 0),
  periodo_inicio text not null check (periodo_inicio ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  periodo_fim text not null check (periodo_fim ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  regime_atual public.regime not null default 'nao_sei',
  etapa text not null default 'novo'
    check (etapa in ('novo','contato','analise','convertido','perdido')),
  consentimento_em timestamptz not null,
  consentimento_versao text not null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check (periodo_fim >= periodo_inicio)
);

create index leads_escritorio_etapa_criado_idx
  on public.leads (escritorio_id, etapa, criado_em desc);
create index leads_escritorio_cnpj_criado_idx
  on public.leads (escritorio_id, cnpj, criado_em desc);

alter table public.leads enable row level security;
alter table public.leads force row level security;

create policy leads_ler on public.leads for select to authenticated
  using (public.tem_papel(escritorio_id, array['administrador','contador','analista','leitura']::public.papel[]));
create policy leads_criar on public.leads for insert to authenticated
  with check (public.tem_papel(escritorio_id, array['administrador','contador','analista']::public.papel[]));
create policy leads_editar on public.leads for update to authenticated
  using (public.tem_papel(escritorio_id, array['administrador','contador','analista']::public.papel[]))
  with check (public.tem_papel(escritorio_id, array['administrador','contador','analista']::public.papel[]));

grant select, insert, update on public.leads to authenticated;
grant all on public.leads to service_role;

commit;
