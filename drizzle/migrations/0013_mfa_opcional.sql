-- ÁgilConte — 2FA opcional por usuário, exigido nas sessões que tenham fator cadastrado.

begin;

create or replace function public.admin_sistema_pode_operar() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.eh_admin_sistema()
    and public.mfa_ok()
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
    )
  end
$$;

drop policy if exists globais_editar_regras on public.regras;
create policy globais_editar_regras on public.regras for all to authenticated
  using (public.admin_sistema_pode_operar() or (
    public.mfa_ok() and exists (
      select 1 from public.membros m
      where m.user_id = auth.uid() and m.ativo
        and m.papel in ('administrador','contador')
    )
  ))
  with check (public.admin_sistema_pode_operar() or (
    public.mfa_ok() and exists (
      select 1 from public.membros m
      where m.user_id = auth.uid() and m.ativo
        and m.papel in ('administrador','contador')
    )
  ));

commit;
