-- ÁgilConte — acesso global de sistema com troca de senha obrigatória.

begin;

create table public.administradores_sistema (
  user_id uuid primary key references auth.users(id) on delete cascade,
  exige_troca_senha boolean not null default true,
  criado_em timestamptz not null default now()
);

alter table public.administradores_sistema enable row level security;
alter table public.administradores_sistema force row level security;

create policy administradores_sistema_ler_proprio
  on public.administradores_sistema for select to authenticated
  using (user_id = auth.uid());

revoke all on public.administradores_sistema from anon, authenticated;
grant select on public.administradores_sistema to authenticated;
grant all on public.administradores_sistema to service_role;

create function public.eh_admin_sistema() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.administradores_sistema a where a.user_id = auth.uid()
  )
$$;

create function public.precisa_trocar_senha() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select a.exige_troca_senha
    from public.administradores_sistema a
    where a.user_id = auth.uid()
  ), false)
$$;

create function public.admin_sistema_pode_operar() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.eh_admin_sistema()
    and not public.precisa_trocar_senha()
    and coalesce(auth.jwt()->>'aal', 'aal1') = 'aal2'
$$;

create function public.bootstrap_admin_sistema(p_user_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('bootstrap:administradores_sistema', 0));
  if not exists (
    select 1 from auth.users u
    where u.id = p_user_id and lower(u.email) = 'rogyved@gmail.com'
  ) then
    raise exception 'O usuário não corresponde ao e-mail autorizado.';
  end if;
  if exists (select 1 from public.administradores_sistema) then
    raise exception 'O administrador global já foi inicializado.';
  end if;
  insert into public.administradores_sistema (user_id, exige_troca_senha)
  values (p_user_id, true);
end $$;

create or replace function public.mfa_ok() returns boolean
language sql stable security definer set search_path = '' as $$
  select not public.precisa_trocar_senha()
      and (
        coalesce(auth.jwt()->>'aal', 'aal1') = 'aal2'
        or not exists (
          select 1 from auth.mfa_factors f
          where f.user_id = auth.uid() and f.status = 'verified'
        )
      )
$$;

create or replace function public.pertence(p_escritorio uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select case
    when public.eh_admin_sistema() then public.admin_sistema_pode_operar()
    else exists (
      select 1 from public.membros m
      where m.escritorio_id = p_escritorio and m.user_id = auth.uid() and m.ativo
    )
  end
$$;

create or replace function public.papel_em(p_escritorio uuid) returns public.papel
language sql stable security definer set search_path = '' as $$
  select case
    when public.eh_admin_sistema() then
      case when public.admin_sistema_pode_operar() then 'administrador'::public.papel end
    else (
      select m.papel
      from public.membros m
      where m.escritorio_id = p_escritorio
        and m.user_id = auth.uid()
        and m.ativo
        and public.mfa_ok()
        and (m.papel not in ('administrador','contador')
          or coalesce(auth.jwt()->>'aal', 'aal1') = 'aal2')
    )
  end
$$;

create or replace function public.tem_papel(
  p_escritorio uuid,
  p_papeis public.papel[]
) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.admin_sistema_pode_operar()
      or coalesce(public.papel_em(p_escritorio) = any(p_papeis), false)
$$;

drop policy if exists globais_editar_regras on public.regras;
create policy globais_editar_regras on public.regras for all to authenticated
  using (public.admin_sistema_pode_operar() or exists (
    select 1 from public.membros m
    where m.user_id = auth.uid() and m.ativo
      and m.papel in ('administrador','contador')
  ))
  with check (public.admin_sistema_pode_operar() or exists (
    select 1 from public.membros m
    where m.user_id = auth.uid() and m.ativo
      and m.papel in ('administrador','contador')
  ));

revoke execute on function public.eh_admin_sistema(),
  public.precisa_trocar_senha(),
  public.admin_sistema_pode_operar(),
  public.bootstrap_admin_sistema(uuid)
  from public, anon, authenticated;
grant execute on function public.eh_admin_sistema(),
  public.precisa_trocar_senha(),
  public.admin_sistema_pode_operar()
  to authenticated;
grant execute on function public.bootstrap_admin_sistema(uuid) to service_role;

commit;
