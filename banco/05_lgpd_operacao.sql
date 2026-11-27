-- ÁgilConte — solicitações LGPD e política operacional de retenção

create type public.tipo_solicitacao_lgpd as enum ('exportacao','exclusao','retificacao','informacao');
create type public.status_solicitacao_lgpd as enum ('recebida','em_analise','concluida','indeferida');

create table public.solicitacoes_lgpd (
  id uuid primary key default gen_random_uuid(),
  escritorio_id uuid not null references public.escritorios(id) on delete cascade,
  solicitante_id uuid not null references auth.users(id),
  tipo public.tipo_solicitacao_lgpd not null,
  descricao text,
  status public.status_solicitacao_lgpd not null default 'recebida',
  prazo_resposta_em timestamptz not null default now() + interval '15 days',
  resolvida_por uuid references auth.users(id),
  resolvida_em timestamptz,
  criado_em timestamptz not null default now()
);

create table public.politicas_retencao (
  id uuid primary key default gen_random_uuid(),
  escritorio_id uuid not null unique references public.escritorios(id) on delete cascade,
  diagnosticos_dias integer not null default 2555 check (diagnosticos_dias >= 30),
  auditoria_dias integer not null default 2555 check (auditoria_dias >= 30),
  arquivos_dias integer not null default 1825 check (arquivos_dias >= 30),
  atualizado_por uuid references auth.users(id),
  atualizado_em timestamptz not null default now()
);

alter table public.solicitacoes_lgpd enable row level security;
alter table public.politicas_retencao enable row level security;
alter table public.solicitacoes_lgpd force row level security;
alter table public.politicas_retencao force row level security;

create policy lgpd_solicitacao_ler on public.solicitacoes_lgpd for select to authenticated
  using (public.tem_papel(escritorio_id, array['administrador','contador']::public.papel[]) or solicitante_id = auth.uid());
create policy lgpd_solicitacao_criar on public.solicitacoes_lgpd for insert to authenticated
  with check (public.pertence(escritorio_id) and solicitante_id = auth.uid());

create policy lgpd_retencao on public.politicas_retencao for all to authenticated
  using (public.tem_papel(escritorio_id, array['administrador']::public.papel[]))
  with check (public.tem_papel(escritorio_id, array['administrador']::public.papel[]));

grant select, insert on public.solicitacoes_lgpd to authenticated;
grant select, insert, update, delete on public.politicas_retencao to authenticated;

create index lgpd_prazos_idx on public.solicitacoes_lgpd(status, prazo_resposta_em);
