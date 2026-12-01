-- Fase 1 do Lucro Presumido: subtotal federal como regra proposta e revisável.
-- Não aprova a regra nem inclui ISS/ICMS, contribuição previdenciária ou IBS/CBS.

insert into public.motor_versoes (versao, descricao, ativa)
values (
  '1.2.0',
  'Motor tributário por etapas: Simples e subtotal federal do Lucro Presumido',
  true
)
on conflict (versao) do update
set descricao = excluded.descricao;

insert into public.fontes_legais (id, nome, norma, artigo, url, trecho, consultado_em)
values
(
  '13000000-0000-4000-8000-000000000001',
  'Bases presumidas de IRPJ e CSLL',
  'Lei 9.249/1995',
  'Arts. 3º, 15 e 20',
  'https://www.planalto.gov.br/ccivil_03/leis/l9249.htm',
  'Art. 15: percentuais de presunção de IRPJ por atividade. Art. 20: percentuais de presunção de CSLL.',
  current_date
),
(
  '13000000-0000-4000-8000-000000000002',
  'PIS/PASEP cumulativo',
  'Lei 9.715/1998',
  'Art. 8º, I',
  'https://www.planalto.gov.br/ccivil_03/leis/l9715.htm',
  'Alíquota de 0,65% sobre o faturamento para o caso geral, sujeita a exceções legais.',
  current_date
),
(
  '13000000-0000-4000-8000-000000000003',
  'COFINS cumulativa e limite do Lucro Presumido',
  'Lei 9.718/1998',
  'Arts. 8º e 13',
  'https://www.planalto.gov.br/ccivil_03/leis/l9718.htm',
  'Art. 8º: alíquota geral de 3% da COFINS. Art. 13: limite de receita bruta anual para opção pelo Lucro Presumido e limite proporcional por mês de atividade.',
  current_date
),
(
  '13000000-0000-4000-8000-000000000004',
  'Transição IBS/CBS em 2026',
  'Lei Complementar 214/2025',
  'Arts. 343, 346 e 348',
  'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm',
  'Em 2026 há alíquotas de teste de IBS/CBS e regras de compensação. Esta fase não calcula esses valores.',
  current_date
),
(
  '13000000-0000-4000-8000-000000000006',
  'Alíquota geral da CSLL',
  'Lei 7.689/1988',
  'Art. 3º, II',
  'https://www.planalto.gov.br/ccivil_03/leis/l7689.htm',
  'Alíquota geral de 9% para as pessoas jurídicas não enquadradas em categorias com alíquotas especiais.',
  current_date
)
on conflict (id) do nothing;

insert into public.regras (
  id, nome, tributo, regime, escopo, vigente_de, vigente_ate, status, formula, parametros, fonte_id, comentario
)
values (
  '13000000-0000-4000-8000-000000000005',
  'presumido.federal',
  'Subtotal federal — Lucro Presumido',
  'presumido',
  '{"abrangencia":"nacional","fase":1,"limite":"atividades gerais sem receitas especiais"}'::jsonb,
  '2014-01-01',
  '2026-12-31',
  'proposta',
  'presumido.federal.v1',
  '{
    "limiteAnualAnterior":78000000,
    "limiteMensalProporcional":6500000,
    "basesPresuncao":{
      "comercio_industria":{"irpj":0.08,"csll":0.12},
      "transporte_nao_carga":{"irpj":0.16,"csll":0.12},
      "servicos_gerais":{"irpj":0.32,"csll":0.32}
    },
    "aliquotaIrpj":0.15,
    "adicionalIrpj":0.10,
    "limiteAdicionalIrpjMensal":20000,
    "aliquotaCsll":0.09,
    "aliquotaPis":0.0065,
    "aliquotaCofins":0.03,
    "referencias":[
      {"norma":"Lei 9.249/1995","url":"https://www.planalto.gov.br/ccivil_03/leis/l9249.htm","artigos":"3º, 15 e 20"},
      {"norma":"Lei 7.689/1988","url":"https://www.planalto.gov.br/ccivil_03/leis/l7689.htm","artigo":"3º, II"},
      {"norma":"Lei 9.715/1998","url":"https://www.planalto.gov.br/ccivil_03/leis/l9715.htm","artigo":"8º, I"},
      {"norma":"Lei 9.718/1998","url":"https://www.planalto.gov.br/ccivil_03/leis/l9718.htm","artigos":"8º e 13"},
      {"norma":"Lei Complementar 214/2025","url":"https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm","artigos":"343, 346 e 348"}
    ]
  }'::jsonb,
  '13000000-0000-4000-8000-000000000001',
  'Proposta não aprovada. Exibe apenas subtotal federal para categorias gerais; requer conferência das regras aplicáveis, da atividade e das exceções. ISS/ICMS, contribuição previdenciária patronal e IBS/CBS não são incluídos. Parâmetros de PIS/COFINS limitados até 2026 e sujeitos à revisão.'
)
on conflict (id) do nothing;

insert into public.regra_versoes (
  regra_id, versao, parametros, vigencia, casos_teste, valido
)
values (
  '13000000-0000-4000-8000-000000000005',
  1,
  (select parametros from public.regras where id = '13000000-0000-4000-8000-000000000005'),
  '{"vigente_de":"2014-01-01","vigente_ate":"2026-12-31"}'::jsonb,
  '[
    {
      "nome":"Comércio — subtotal federal",
      "entrada":{"faturamento12m":300000,"periodoApuracao":"2026-10","faturamentoNaoDeclarado":0,"atividadePermitidaLucroPresumido":true,"atividadeUnicaPresumido":true,"categoriaPresuncaoLucro":"comercio_industria","faturamentoAnoAnterior":300000,"mesesAtividadeAnoAnterior":12,"semReceitasEspeciais":true},
      "esperado":{"resultado":"B","tributosAnuais":17790,"aliquotaEfetiva":5.93}
    },
    {
      "nome":"Serviços gerais — subtotal federal",
      "entrada":{"faturamento12m":300000,"periodoApuracao":"2026-10","faturamentoNaoDeclarado":0,"atividadePermitidaLucroPresumido":true,"atividadeUnicaPresumido":true,"categoriaPresuncaoLucro":"servicos_gerais","faturamentoAnoAnterior":300000,"mesesAtividadeAnoAnterior":12,"semReceitasEspeciais":true},
      "esperado":{"resultado":"B","tributosAnuais":33990,"aliquotaEfetiva":11.33}
    },
    {
      "nome":"Transporte de passageiros — subtotal federal",
      "entrada":{"faturamento12m":300000,"periodoApuracao":"2026-10","faturamentoNaoDeclarado":0,"atividadePermitidaLucroPresumido":true,"atividadeUnicaPresumido":true,"categoriaPresuncaoLucro":"transporte_nao_carga","faturamentoAnoAnterior":300000,"mesesAtividadeAnoAnterior":12,"semReceitasEspeciais":true},
      "esperado":{"resultado":"B","tributosAnuais":21390,"aliquotaEfetiva":7.13}
    },
    {
      "nome":"Limite proporcional excedido",
      "entrada":{"faturamento12m":300000,"periodoApuracao":"2026-10","faturamentoNaoDeclarado":0,"atividadePermitidaLucroPresumido":true,"atividadeUnicaPresumido":true,"categoriaPresuncaoLucro":"comercio_industria","faturamentoAnoAnterior":40000000,"mesesAtividadeAnoAnterior":6,"semReceitasEspeciais":true},
      "esperado":{"resultado":"C"}
    }
  ]'::jsonb,
  true
)
on conflict (regra_id, versao) do nothing;
