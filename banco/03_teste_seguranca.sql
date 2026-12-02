-- ÁgilConte — teste de segurança do banco (isolamento entre escritórios, papéis, 2FA, convites, auditoria).
-- Rode no SQL Editor DEPOIS de instalar o banco. Ele cria usuários e escritórios de teste dentro de uma
-- transação e DESFAZ tudo no final: o resultado aparece como "erro" com o título RELATORIO.
-- Esperado: todas as linhas "ok" ou com o valor igual ao "esp".

do $$
declare
  u1 uuid := gen_random_uuid(); u2 uuid := gen_random_uuid(); u3 uuid := gen_random_uuid();
  u4 uuid := gen_random_uuid(); u5 uuid := gen_random_uuid(); e1 uuid; e2 uuid; e3 uuid;
  lead_global uuid; empresa_convertida uuid;
  lead_whatsapp uuid; lead_automatico uuid; diagnostico_convertido uuid; tok text; n int; r text := E'\n';
  cnpj_teste1 text; cnpj_teste2 text; cnpj_teste3 text;
  v_rate_hash text := repeat(md5(gen_random_uuid()::text), 2); v_rate_ok boolean; v_preparado jsonb;
  v_escritorios_iniciais int; v_empresas_iniciais int;
  v record; v_conversao jsonb; b boolean; b2 boolean; b3 boolean; master_report text := '';
begin
  select count(*) into v_escritorios_iniciais from public.escritorios;
  select count(*) into v_empresas_iniciais from public.empresas;

  loop
    cnpj_teste1 := lpad(floor(random() * 100000000000000)::bigint::text, 14, '0');
    exit when not exists (select 1 from public.escritorios where cnpj = cnpj_teste1);
  end loop;
  loop
    cnpj_teste2 := lpad(floor(random() * 100000000000000)::bigint::text, 14, '0');
    exit when cnpj_teste2 <> cnpj_teste1
      and not exists (select 1 from public.escritorios where cnpj = cnpj_teste2);
  end loop;
  loop
    cnpj_teste3 := lpad(floor(random() * 100000000000000)::bigint::text, 14, '0');
    exit when cnpj_teste3 not in (cnpj_teste1, cnpj_teste2)
      and not exists (select 1 from public.escritorios where cnpj = cnpj_teste3);
  end loop;

  insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role)
  values (u1, 'teste1@exemplo.invalid', now(), '{"nome":"T1"}', 'authenticated', 'authenticated'),
         (u2, 'teste2@exemplo.invalid', now(), '{"nome":"T2"}', 'authenticated', 'authenticated'),
         (u3, 'teste3@exemplo.invalid', now(), '{"nome":"T3"}', 'authenticated', 'authenticated'),
         (u4, 'teste4@exemplo.invalid', now(), '{"nome":"T4"}', 'authenticated', 'authenticated'),
         (u5, 'teste5@exemplo.invalid', now(), '{"nome":"T5"}', 'authenticated', 'authenticated');
  insert into public.administradores_sistema (user_id) values (u4);

  -- U1 (sessão AAL2) cria o escritório E1
  perform set_config('request.jwt.claims', json_build_object('sub',u1,'role','authenticated','aal','aal2')::text, true);
  execute 'set local role authenticated';
  e1 := public.criar_escritorio('Escritório Teste Um', cnpj_teste1, 'Campinas', 'sp');
  insert into public.empresas (escritorio_id, cnpj, razao_social) values (e1, '00123456000149', 'Empresa A1');
  execute 'set local role service_role';
  insert into public.leads (
    escritorio_id, responsavel_id, nome_contato, email, telefone, cnpj, razao_social,
    faturamento_declarado, periodo_inicio, periodo_fim, consentimento_em, consentimento_versao
  ) values (
    e1, u3, 'Prospecto A1', 'prospecto@exemplo.invalid', '11987654321', '00123456000149',
    'Empresa Prospecto A1', 120000, '2025-11', '2026-10', now(), 'captacao-v1'
  );
  execute 'reset role';
  execute 'set local role service_role';
  insert into public.leads (
    escritorio_id, nome_contato, email, telefone, cnpj, razao_social,
    faturamento_declarado, periodo_inicio, periodo_fim, consentimento_em, consentimento_versao
  ) values (
    null, 'Prospecto Global', 'global@exemplo.invalid', '11987654321', '00123456000149',
    'Empresa Prospecto Global', 120000, '2025-11', '2026-10', now(), 'captacao-v2-master-whatsapp'
  ) returning id into lead_global;
  insert into public.leads (
    escritorio_id, nome_contato, email, telefone, cnpj, razao_social,
    faturamento_declarado, periodo_inicio, periodo_fim, consentimento_em, consentimento_versao
  ) values (
    null, 'Prospecto WhatsApp', 'whatsapp@exemplo.invalid', '11987654321', '00123456000149',
    'Empresa Prospecto WhatsApp', 120000, '2025-11', '2026-10', now(), 'captacao-v2-master-whatsapp'
  ) returning id into lead_whatsapp;
  execute 'reset role';
  begin
    insert into public.empresas (escritorio_id, cnpj, razao_social) values (gen_random_uuid(), '00123456000150', 'Invasora');
    r := r || 'FALHA 1: inseriu empresa em escritório alheio' || E'\n';
  exception when others then r := r || 'ok 1: bloqueou insert em escritório alheio' || E'\n'; end;
  tok := public.criar_convite(e1, 'teste3@exemplo.invalid', 'analista');
  execute 'reset role';

  -- U2 cria E2 e tenta ver/alterar E1
  perform set_config('request.jwt.claims', json_build_object('sub',u2,'role','authenticated','aal','aal2')::text, true);
  execute 'set local role authenticated';
  e2 := public.criar_escritorio('Escritório Teste Dois', cnpj_teste2, null, null);
  select count(*) into n from public.empresas; r := r || '2: U2 vê empresas=' || n || ' (esp 0)' || E'\n';
  select count(*) into n from public.escritorios; r := r || '3: U2 vê escritórios=' || n || ' (esp 1)' || E'\n';
  select count(*) into n from public.auditoria where escritorio_id = e1; r := r || '4: U2 vê auditoria do E1=' || n || ' (esp 0)' || E'\n';
  select count(*) into n from public.membros where escritorio_id = e1; r := r || '5: U2 vê membros do E1=' || n || ' (esp 0)' || E'\n';
  select count(*) into n from public.leads where escritorio_id = e1; r := r || '5a: U2 vê leads do E1=' || n || ' (esp 0)' || E'\n';
  select count(*) into n from public.leads where id = lead_global; r := r || '5c: U2 vê lead global=' || n || ' (esp 0)' || E'\n';
  begin
    perform public.expurgar_leads_expirados();
    r := r || '5d: U2 executou expurgo=FALHA' || E'\n';
  exception when insufficient_privilege then
    r := r || '5d: U2 não executa expurgo=ok' || E'\n';
  end;
  update public.leads set etapa = 'contato' where escritorio_id = e1; get diagnostics n = row_count;
  r := r || '5b: U2 alterou leads do E1=' || n || ' (esp 0)' || E'\n';
  select public.eh_admin_sistema() into b;
  select count(*) into n from public.administradores_sistema;
  master_report := 'U2=' || b || '/' || n;
  update public.empresas set razao_social = 'Hack' where escritorio_id = e1; get diagnostics n = row_count;
  r := r || '6: U2 alterou empresas do E1=' || n || ' (esp 0)' || E'\n';
  begin perform public.criar_convite(e1, 'x@exemplo.invalid', 'administrador'); r := r || 'FALHA 7: U2 convidou no E1' || E'\n';
  exception when others then r := r || 'ok 7: U2 não convida no E1' || E'\n'; end;
  execute 'reset role';

  -- U1 sem fator cadastrado (aal1): administrador acessa os dados
  perform set_config('request.jwt.claims', json_build_object('sub',u1,'role','authenticated','aal','aal1')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.empresas; r := r || '8: admin sem 2FA vê empresas=' || n || ' (esp 1)' || E'\n';
  execute 'reset role';

  -- U3 aceita o convite como analista
  perform set_config('request.jwt.claims', json_build_object('sub',u3,'role','authenticated','aal','aal1')::text, true);
  execute 'set local role authenticated';
  perform public.aceitar_convite(tok);
  select count(*) into n from public.empresas; r := r || '9: analista vê empresas=' || n || ' (esp 1)' || E'\n';
  select count(*) into n from public.leads; r := r || '9a: analista vê leads=' || n || ' (esp 1)' || E'\n';
  begin update public.membros set papel = 'administrador' where user_id = u3; get diagnostics n = row_count;
    r := r || '10: analista mudou o próprio papel=' || n || ' (esp 0)' || E'\n';
  exception when others then r := r || 'ok 10: analista não muda o próprio papel' || E'\n'; end;
  select count(*) into n from public.auditoria; r := r || '11: analista vê auditoria=' || n || ' (esp 0)' || E'\n';
  begin perform public.aceitar_convite(tok); r := r || 'FALHA 12: convite reutilizado' || E'\n';
  exception when others then r := r || 'ok 12: convite não pode ser reutilizado' || E'\n'; end;
  begin insert into public.membros (escritorio_id, user_id, papel) values (e2, u3, 'administrador'); r := r || 'FALHA 13: entrou sozinho em outro escritório' || E'\n';
  exception when others then r := r || 'ok 13: não entra sozinho em outro escritório' || E'\n'; end;
  begin update public.empresas set escritorio_id = e2 where escritorio_id = e1; r := r || 'FALHA 14: moveu empresa de escritório' || E'\n';
  exception when others then r := r || 'ok 14: não move empresa de escritório' || E'\n'; end;
  execute 'reset role';

  -- U1 com 2FA: não altera o próprio papel; promove U3; CNPJ do escritório travado; cadeia íntegra
  perform set_config('request.jwt.claims', json_build_object('sub',u1,'role','authenticated','aal','aal2')::text, true);
  execute 'set local role authenticated';
  begin update public.membros set papel = 'analista' where user_id = u1 and escritorio_id = e1; r := r || 'FALHA 15: admin rebaixou a si mesmo' || E'\n';
  exception when others then r := r || 'ok 15: ninguém altera o próprio papel' || E'\n'; end;
  update public.membros set papel = 'contador' where user_id = u3 and escritorio_id = e1; get diagnostics n = row_count;
  r := r || '16: admin promoveu analista a contador=' || n || ' (esp 1)' || E'\n';
  begin update public.escritorios set cnpj = '11111111111111' where id = e1; r := r || 'FALHA 17: CNPJ do escritório alterado' || E'\n';
  exception when others then r := r || 'ok 17: CNPJ do escritório travado' || E'\n'; end;
  select * into v from public.verificar_cadeia_auditoria(e1);
  r := r || '18: cadeia de auditoria íntegra=' || v.integra || ' (esp true), registros=' || v.total || E'\n';
  execute 'reset role';

  -- U3 agora é contador e não cadastrou fator: acessa os dados
  perform set_config('request.jwt.claims', json_build_object('sub',u3,'role','authenticated','aal','aal1')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.empresas; r := r || '19: contador sem 2FA vê empresas=' || n || ' (esp 1)' || E'\n';
  execute 'reset role';

  -- Visitante sem login
  perform set_config('request.jwt.claims', json_build_object('role','anon')::text, true);
  execute 'set local role anon';
  begin select count(*) into n from public.empresas; r := r || 'FALHA 20: visitante leu empresas' || E'\n';
  exception when others then r := r || 'ok 20: visitante sem acesso' || E'\n'; end;
  begin select count(*) into n from public.leads; r := r || 'FALHA 20a: visitante leu leads' || E'\n';
  exception when others then r := r || 'ok 20a: visitante sem acesso aos leads' || E'\n'; end;
  begin insert into public.leads (
    escritorio_id, nome_contato, email, telefone, cnpj, razao_social,
    faturamento_declarado, periodo_inicio, periodo_fim, consentimento_em, consentimento_versao
  ) values (
    e1, 'Invasor', 'invasor@exemplo.invalid', '11987654321', '00123456000149',
    'Empresa Invasora', 100000, '2025-11', '2026-10', now(), 'captacao-v1'
  );
    r := r || 'FALHA 20b: visitante inseriu lead diretamente' || E'\n';
  exception when others then r := r || 'ok 20b: visitante não grava lead diretamente' || E'\n'; end;
  begin
    perform public.permitir_tentativa_captacao(v_rate_hash);
    r := r || 'FALHA 20c: visitante usou o limitador interno' || E'\n';
  exception when others then r := r || 'ok 20c: visitante não usa o limitador interno' || E'\n'; end;
  execute 'reset role';

  execute 'set local role service_role';
  for i in 1..5 loop
    v_rate_ok := public.permitir_tentativa_captacao(v_rate_hash);
    if not v_rate_ok then
      r := r || 'FALHA 20d: limitador bloqueou antes da quinta tentativa' || E'\n';
      exit;
    end if;
  end loop;
  v_rate_ok := public.permitir_tentativa_captacao(v_rate_hash);
  if v_rate_ok then
    r := r || 'FALHA 20e: limitador aceitou a sexta tentativa' || E'\n';
  else
    r := r || 'ok 20e: limitador bloqueia a sexta tentativa' || E'\n';
  end if;
  update public.lead_captacao_limites
    set janela_iniciada_em = now() - interval '16 minutes'
    where ip_hash = v_rate_hash;
  v_rate_ok := public.permitir_tentativa_captacao(v_rate_hash);
  if v_rate_ok then
    r := r || 'ok 20f: limitador libera após a janela' || E'\n';
  else
    r := r || 'FALHA 20f: limitador não reiniciou a janela' || E'\n';
  end if;
  execute 'reset role';

  -- Auditoria imutável (mesmo para o dono do banco)
  begin update public.auditoria set evento = 'x' where escritorio_id = e1; r := r || 'FALHA 21: auditoria alterada' || E'\n';
  exception when others then r := r || 'ok 21: auditoria não pode ser alterada' || E'\n'; end;

  -- Master bloqueado até trocar a senha; depois, sem fator cadastrado, opera em AAL1.
  perform set_config('request.jwt.claims', json_build_object('sub',u4,'role','authenticated','aal','aal2')::text, true);
  execute 'set local role authenticated';
  select public.eh_admin_sistema(), public.precisa_trocar_senha() into b, b2;
  master_report := master_report || ',id=' || b || ',troca=' || b2;
  select count(*) into n from public.empresas;
  master_report := master_report || ',pré=' || n;
  b3 := false;
  begin
    update public.administradores_sistema set exige_troca_senha = false where user_id = u4;
    b3 := true;
  exception when others then null; end;
  master_report := master_report || ',liberou=' || b3;
  execute 'reset role';
  update public.administradores_sistema set exige_troca_senha = false where user_id = u4;

  perform set_config('request.jwt.claims', json_build_object('sub',u4,'role','authenticated','aal','aal1')::text, true);
  execute 'set local role authenticated';
  select public.admin_sistema_pode_operar() into b3;
  master_report := master_report || ',aal1-opera=' || b3 || '(esp true)';
  select count(*) into n from public.empresas;
  master_report := master_report || ',aal1-emp=' || n || '(esp ' || (v_empresas_iniciais + 1) || ')';
  select count(*) into n from public.escritorios;
  master_report := master_report || '/esc=' || n || '(esp ' || (v_escritorios_iniciais + 2) || ')';
  select count(*) into n from public.leads where id = lead_global;
  master_report := master_report || '/aal1-global=' || n || '(esp 1)';
  execute 'reset role';

  perform set_config('request.jwt.claims', json_build_object('sub',u4,'role','authenticated','aal','aal1')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.escritorios;
  master_report := master_report || ',aal1-esc=' || n || '(esp ' || (v_escritorios_iniciais + 2) || ')';
  select count(*) into n from public.empresas;
  master_report := master_report || '/emp=' || n || '(esp ' || (v_empresas_iniciais + 1) || ')';
  perform public.atribuir_lead_global(lead_global, e1, u3);
  select (resultado ->> 'empresaId')::uuid, (resultado ->> 'diagnosticoId')::uuid
    into empresa_convertida, diagnostico_convertido
    from (select public.converter_lead(lead_global) as resultado) conversao;
  select count(*) into n
    from public.leads
    where id = lead_global
      and escritorio_id = e1
      and responsavel_id = u3
      and etapa = 'convertido'
      and empresa_id = empresa_convertida
      and diagnostico_id = diagnostico_convertido;
  master_report := master_report || ',lead-convertido=' || n || '(esp 1)';
  select count(*) into n from public.diagnosticos where id = diagnostico_convertido;
  master_report := master_report || ',diagnostico-criado=' || n || '(esp 1)';
  execute 'reset role';
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true);
  execute 'set local role service_role';
  insert into public.leads (
    escritorio_id, responsavel_id, nome_contato, email, telefone, cnpj, razao_social,
    faturamento_declarado, periodo_inicio, periodo_fim, consentimento_em, consentimento_versao
  ) values (
    e1, u3, 'Prospecto link', 'link@exemplo.invalid', '11987654321', '00123456000149',
    'Empresa Prospecto Link', 120000, '2025-11', '2026-10', now(), 'captacao-v3'
  ) returning id into lead_automatico;
  v_conversao := public.converter_lead(lead_automatico);
  select count(*) into n
    from public.leads
    where id = lead_automatico
      and etapa = 'convertido'
      and diagnostico_id = (v_conversao ->> 'diagnosticoId')::uuid;
  master_report := master_report || ',service-role-conversao=' || n || '(esp 1)';
  execute 'reset role';
  perform set_config(
    'request.jwt.claims',
    json_build_object('sub',u4,'role','authenticated','aal','aal1')::text,
    true
  );
  execute 'set local role authenticated';
  perform public.atribuir_lead_global(lead_whatsapp, e1, u3);
  v_preparado := public.preparar_envio_whatsapp_lead(lead_whatsapp);
  if v_preparado ->> 'eventoId' is not null then
    master_report := master_report || ',whatsapp-consentido=reservado';
  else
    master_report := master_report || ',whatsapp-consentido=FALHA';
  end if;
  begin
    perform public.preparar_envio_whatsapp_lead(lead_whatsapp);
    master_report := master_report || ',whatsapp-duplicado=FALHA';
  exception when others then
    master_report := master_report || ',whatsapp-duplicado=bloqueado';
  end;
  execute 'reset role';
  execute 'set local role service_role';
  update public.leads_eventos
    set criado_em = now() - interval '20 minutes'
    where id = (v_preparado ->> 'eventoId')::uuid;
  execute 'reset role';
  execute 'set local role authenticated';
  begin
    perform public.preparar_envio_whatsapp_lead(lead_whatsapp);
    master_report := master_report || ',whatsapp-envio-antigo=FALHA';
  exception when others then
    master_report := master_report || ',whatsapp-envio-antigo=bloqueado';
  end;
  execute 'reset role';
  execute 'set local role service_role';
  update public.leads_eventos
    set tipo = 'mensagem_falhou',
        detalhes = detalhes || '{"falha":"sem_resposta"}'::jsonb
    where id = (v_preparado ->> 'eventoId')::uuid;
  execute 'reset role';
  execute 'set local role authenticated';
  begin
    perform public.preparar_envio_whatsapp_lead(lead_whatsapp);
    master_report := master_report || ',whatsapp-resultado-ambiguo=FALHA';
  exception when others then
    master_report := master_report || ',whatsapp-resultado-ambiguo=bloqueado';
  end;
  begin
    perform public.preparar_envio_whatsapp_lead(
      (select l.id from public.leads l where l.email = 'prospecto@exemplo.invalid')
    );
    master_report := master_report || ',whatsapp-sem-consentimento=FALHA';
  exception when others then
    master_report := master_report || ',whatsapp-sem-consentimento=bloqueado';
  end;
  update public.empresas set razao_social = 'Empresa alterada pelo master' where escritorio_id = e1;
  get diagnostics n = row_count;
  master_report := master_report || ',edit=' || n;
  select * into v from public.verificar_cadeia_auditoria(e1);
  master_report := master_report || ',cadeia=' || v.integra;
  r := 'Master: ' || master_report || E'\n' || r;
  execute 'reset role';

  execute 'set local role service_role';
  update public.perfis set exige_troca_senha = true where user_id = u1;
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub',u1,'role','authenticated','aal','aal2')::text, true);
  execute 'set local role authenticated';
  select public.precisa_trocar_senha() into b;
  if b then
    r := r || 'ok 22: usuário provisionado deve trocar a senha' || E'\n';
  else
    r := r || 'FALHA 22: troca obrigatória de senha não detectada' || E'\n';
  end if;
  b3 := false;
  begin
    update public.perfis set exige_troca_senha = false where user_id = u1;
    b3 := true;
  exception when others then null;
  end;
  if b3 then
    r := r || 'FALHA 22a: usuário removeu a própria troca obrigatória' || E'\n';
  else
    r := r || 'ok 22a: usuário não pode remover a troca obrigatória' || E'\n';
  end if;
  execute 'reset role';
  execute 'set local role service_role';
  update public.perfis set exige_troca_senha = false where user_id = u1;
  execute 'reset role';

  perform set_config('request.jwt.claims', json_build_object('sub',u5,'role','authenticated','aal','aal1')::text, true);
  execute 'set local role authenticated';
  e3 := public.completar_cadastro_escritorio(
    'Escritório Primeiro Acesso', cnpj_teste3, 'Campinas', 'SP',
    'contato@exemplo.invalid', '11987654321', 'Responsável Teste', 'CRC 123'
  );
  select count(*) into n
  from public.escritorios e
  join public.membros m on m.escritorio_id = e.id
  join public.perfis p on p.user_id = m.user_id
  where e.id = e3 and e.email = 'contato@exemplo.invalid'
    and e.telefone = '11987654321' and p.nome = 'Responsável Teste' and p.crc = 'CRC 123';
  if n = 1 then
    r := r || 'ok 23: primeiro acesso salva dados completos do escritório' || E'\n';
  else
    r := r || 'FALHA 23: primeiro acesso não salvou todos os dados' || E'\n';
  end if;
  execute 'reset role';

  raise exception 'RELATORIO (tudo foi desfeito)%', r;
end $$;
