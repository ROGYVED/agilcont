-- ÁgilConte — limites públicos, expurgo agendado e envio auditável de WhatsApp.
-- Execute depois da migração 0005_captacao_global.sql.

begin;

create table public.lead_captacao_limites (
  ip_hash text primary key check (ip_hash ~ '^[0-9a-f]{64}$'),
  janela_iniciada_em timestamptz not null,
  tentativas integer not null check (tentativas > 0),
  atualizado_em timestamptz not null
);
create index lead_captacao_limites_atualizado_idx
  on public.lead_captacao_limites (atualizado_em);

alter table public.lead_captacao_limites enable row level security;
alter table public.lead_captacao_limites force row level security;
revoke all on public.lead_captacao_limites from public, anon, authenticated;
grant all on public.lead_captacao_limites to service_role;

create function public.permitir_tentativa_captacao(p_ip_hash text)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_inicio timestamptz;
  v_tentativas integer;
  v_agora timestamptz := clock_timestamp();
begin
  if p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Identificador de origem inválido.';
  end if;

  insert into public.lead_captacao_limites (ip_hash, janela_iniciada_em, tentativas, atualizado_em)
  values (p_ip_hash, v_agora, 1, v_agora)
  on conflict (ip_hash) do nothing;

  select janela_iniciada_em, tentativas
    into v_inicio, v_tentativas
    from public.lead_captacao_limites
    where ip_hash = p_ip_hash
    for update;

  if v_inicio <= v_agora - interval '15 minutes' then
    update public.lead_captacao_limites
      set janela_iniciada_em = v_agora, tentativas = 1, atualizado_em = v_agora
      where ip_hash = p_ip_hash;
    return true;
  end if;

  if v_tentativas >= 5 then
    return false;
  end if;

  update public.lead_captacao_limites
    set tentativas = tentativas + 1, atualizado_em = v_agora
    where ip_hash = p_ip_hash;
  return true;
end
$$;

revoke all on function public.permitir_tentativa_captacao(text) from public, anon, authenticated;
grant execute on function public.permitir_tentativa_captacao(text) to service_role;

alter table public.leads_eventos
  drop constraint if exists leads_eventos_tipo_check,
  add constraint leads_eventos_tipo_check check (
    tipo in (
      'capturado',
      'distribuido',
      'mensagem_enviando',
      'mensagem_enviada',
      'mensagem_falhou',
      'etapa_alterada',
      'convertido',
      'expirado'
    )
  );

create function public.preparar_envio_whatsapp_lead(p_lead_id uuid)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_lead public.leads%rowtype;
  v_nome_escritorio text;
  v_ultimo_evento public.leads_eventos%rowtype;
  v_evento_id uuid;
begin
  select l.* into v_lead
  from public.leads l
  where l.id = p_lead_id
  for update;

  if not found then
    raise exception 'Lead não encontrado.';
  end if;
  if not public.mfa_ok() then
    raise exception 'Confirme o segundo fator antes de enviar uma mensagem.';
  end if;
  if v_lead.escritorio_id is null then
    raise exception 'Sem permissão para contatar este lead.';
  end if;
  if not (
    public.admin_sistema_pode_operar()
    or public.tem_papel(v_lead.escritorio_id, array['administrador','contador']::public.papel[])
    or (
      v_lead.responsavel_id = auth.uid()
      and public.eh_membro(v_lead.escritorio_id)
    )
  ) then
    raise exception 'Sem permissão para contatar este lead.';
  end if;
  if v_lead.etapa in ('convertido', 'perdido') then
    raise exception 'O lead precisa estar distribuído e ativo para receber contato.';
  end if;
  if v_lead.consentimento_em is null
     or v_lead.consentimento_versao <> 'captacao-v2-master-whatsapp' then
    raise exception 'Este lead não possui consentimento válido para contato pelo WhatsApp.';
  end if;

  select le.* into v_ultimo_evento
  from public.leads_eventos le
  where le.lead_id = p_lead_id
    and le.tipo in ('mensagem_enviando', 'mensagem_enviada', 'mensagem_falhou')
  order by le.criado_em desc, le.id desc
  limit 1;

  if found and v_ultimo_evento.tipo = 'mensagem_enviada' then
    raise exception 'A mensagem inicial já foi enviada para este lead.';
  end if;
  if found and v_ultimo_evento.tipo = 'mensagem_enviando' then
    raise exception 'Há um envio anterior sem confirmação; verifique a Uazapi antes de tentar novamente.';
  end if;
  if found
     and v_ultimo_evento.tipo = 'mensagem_falhou'
     and v_ultimo_evento.detalhes ->> 'falha' in ('sem_resposta', 'resultado_ambiguo') then
    raise exception 'Há um envio anterior sem confirmação; verifique a Uazapi antes de tentar novamente.';
  end if;

  select e.nome into v_nome_escritorio
  from public.escritorios e
  where e.id = v_lead.escritorio_id;

  insert into public.leads_eventos (lead_id, escritorio_id, tipo, detalhes, usuario_id)
  values (
    p_lead_id,
    v_lead.escritorio_id,
    'mensagem_enviando',
    jsonb_build_object('canal', 'whatsapp', 'provedor', 'uazapi'),
    auth.uid()
  )
  returning id into v_evento_id;

  return jsonb_build_object(
    'eventoId', v_evento_id,
    'telefone', v_lead.telefone,
    'nomeContato', v_lead.nome_contato,
    'razaoSocial', v_lead.razao_social,
    'nomeEscritorio', v_nome_escritorio
  );
end
$$;

revoke all on function public.preparar_envio_whatsapp_lead(uuid) from public, anon;
grant execute on function public.preparar_envio_whatsapp_lead(uuid) to authenticated;

create or replace function public.expurgar_leads_expirados()
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_excluidos integer;
begin
  delete from public.leads
  where etapa <> 'convertido' and expira_em <= now();
  get diagnostics v_excluidos = row_count;

  delete from public.lead_captacao_limites
  where atualizado_em < now() - interval '2 days';

  return v_excluidos;
end
$$;
revoke all on function public.expurgar_leads_expirados() from public, anon, authenticated;
grant execute on function public.expurgar_leads_expirados() to service_role;

create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule(
  'agilconte-expurgo-leads',
  '0 6 * * *',
  'select public.expurgar_leads_expirados();'
);

commit;
