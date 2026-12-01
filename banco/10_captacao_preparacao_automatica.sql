-- Permite que a função de captação, autenticada pelo service_role, converta
-- solicitações de links vinculados ao escritório em empresa e diagnóstico.
begin;

create or replace function public.converter_lead(p_lead_id uuid)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_lead public.leads%rowtype;
  v_empresa uuid;
  v_diagnostico uuid;
  v_periodo text;
  v_autor uuid;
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
    auth.role() = 'service_role'
    or public.admin_sistema_pode_operar()
    or public.tem_papel(v_lead.escritorio_id, array['administrador','contador']::public.papel[])
    or (
      v_lead.responsavel_id = auth.uid()
      and public.eh_membro(v_lead.escritorio_id)
      and public.mfa_ok()
    )
  ) then
    raise exception 'Sem permissão para converter este lead.';
  end if;

  v_autor := coalesce(auth.uid(), v_lead.responsavel_id);
  insert into public.empresas (
    escritorio_id, cnpj, razao_social, nome_fantasia, regime_atual, situacao,
    responsavel_id, cnae_principal, municipio, uf, optante_simples, optante_mei,
    abertura, criado_por, origem_campos
  ) values (
    v_lead.escritorio_id, v_lead.cnpj, v_lead.razao_social, nullif(v_lead.nome_fantasia, ''),
    v_lead.regime_atual, v_lead.situacao, v_lead.responsavel_id, v_lead.cnae_principal,
    v_lead.municipio, v_lead.uf, v_lead.optante_simples, v_lead.optante_mei,
    v_lead.abertura, v_autor,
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
    v_lead.escritorio_id, v_empresa, v_lead.responsavel_id, 'aguardando_dados', v_autor
  )
  returning id into v_diagnostico;

  v_periodo := v_lead.periodo_inicio || ' a ' || v_lead.periodo_fim;
  insert into public.dados_informados (
    escritorio_id, diagnostico_id, versao, campo, valor, periodo, origem, qualidade, autor_id
  ) values
    (v_lead.escritorio_id, v_diagnostico, 1, 'faturamento12m',
      to_jsonb(v_lead.faturamento_declarado), v_periodo, 'usuario', 'declarado', v_autor),
    (v_lead.escritorio_id, v_diagnostico, 1, 'periodoApuracao',
      to_jsonb(v_lead.periodo_fim), v_lead.periodo_fim, 'usuario', 'declarado', v_autor),
    (v_lead.escritorio_id, v_diagnostico, 1, 'regimeAtual',
      to_jsonb(v_lead.regime_atual::text), v_periodo, 'usuario', 'declarado', v_autor),
    (v_lead.escritorio_id, v_diagnostico, 1, 'situacaoCadastral',
      coalesce(to_jsonb(v_lead.situacao::text), 'null'::jsonb), null, 'base_cnpj', 'confirmado', v_autor),
    (v_lead.escritorio_id, v_diagnostico, 1, 'optanteSimples',
      coalesce(to_jsonb(v_lead.optante_simples), 'null'::jsonb), null, 'base_cnpj', 'confirmado', v_autor),
    (v_lead.escritorio_id, v_diagnostico, 1, 'optanteMei',
      coalesce(to_jsonb(v_lead.optante_mei), 'null'::jsonb), null, 'base_cnpj', 'confirmado', v_autor);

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

revoke all on function public.converter_lead(uuid) from public, anon;
grant execute on function public.converter_lead(uuid) to authenticated, service_role;

commit;
