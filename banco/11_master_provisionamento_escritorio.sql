-- Provisionamento seguro de acessos pelo painel master e cadastro completo no primeiro acesso.
-- Execute após banco/10_captacao_preparacao_automatica.sql.

begin;

alter table public.perfis
  add column exige_troca_senha boolean not null default false;

create or replace function public.precisa_trocar_senha()
returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select a.exige_troca_senha
    from public.administradores_sistema a
    where a.user_id = auth.uid()
  ), false)
  or coalesce((
    select p.exige_troca_senha
    from public.perfis p
    where p.user_id = auth.uid()
  ), false)
$$;

create function public.completar_cadastro_escritorio(
  p_nome text,
  p_cnpj text,
  p_cidade text,
  p_uf text,
  p_email text,
  p_telefone text,
  p_nome_usuario text,
  p_crc text default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'Faça login para continuar.';
  end if;
  if public.eh_admin_sistema() then
    raise exception 'A conta master não pode criar um escritório neste fluxo.';
  end if;
  if exists (select 1 from public.membros m where m.user_id = v_uid) then
    raise exception 'Esta conta já está vinculada a um escritório.';
  end if;
  if p_nome_usuario is null or length(trim(p_nome_usuario)) < 2
    or length(trim(p_nome_usuario)) > 200 then
    raise exception 'Informe o nome completo do responsável.';
  end if;
  if p_email is null or p_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'E-mail do escritório inválido.';
  end if;
  if p_cidade is null or length(trim(p_cidade)) < 2 then
    raise exception 'Informe a cidade do escritório.';
  end if;
  if p_uf is null or p_uf !~* '^[A-Za-z]{2}$' then
    raise exception 'Informe uma UF válida.';
  end if;
  if regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g') !~ '^\d{10,13}$' then
    raise exception 'Informe um telefone com DDD válido.';
  end if;
  if p_crc is not null and length(trim(p_crc)) > 40 then
    raise exception 'CRC inválido.';
  end if;
  if not exists (
    select 1 from auth.users u
    where u.id = v_uid and u.email_confirmed_at is not null
  ) then
    raise exception 'Confirme o seu e-mail antes de criar um escritório.';
  end if;

  v_id := public.criar_escritorio(p_nome, p_cnpj, p_cidade, p_uf);

  update public.escritorios
  set email = lower(trim(p_email)),
      telefone = regexp_replace(trim(p_telefone), '\D', '', 'g')
  where id = v_id;

  update public.perfis
  set nome = trim(p_nome_usuario),
      crc = nullif(trim(p_crc), '')
  where user_id = v_uid;
  if not found then
    raise exception 'Não foi possível salvar o perfil do responsável.';
  end if;

  return v_id;
end
$$;

revoke all on function public.completar_cadastro_escritorio(
  text, text, text, text, text, text, text, text
) from public, anon, authenticated;
grant execute on function public.completar_cadastro_escritorio(
  text, text, text, text, text, text, text, text
) to authenticated;

commit;
