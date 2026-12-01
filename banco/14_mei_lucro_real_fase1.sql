-- Fase 1 de MEI e Lucro Real: estimativas federais com regras propostas.
-- Não aprova as regras nem inclui ISS/ICMS, folha, IPI ou IBS/CBS.

insert into public.motor_versoes (versao, descricao, ativa)
values (
  '1.3.0',
  'Motor tributário por etapas: Simples, MEI e subtotais federais do Presumido e Real',
  true
)
on conflict (versao) do update
set descricao = excluded.descricao;

insert into public.fontes_legais (id, nome, norma, artigo, url, trecho, consultado_em)
values
(
  '14000000-0000-4000-8000-000000000001',
  'Condições e recolhimento mensal do MEI',
  'Lei Complementar 123/2006',
  'Art. 18-A, §§ 1º e 3º, V',
  'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm',
  'Limite de receita bruta anual do MEI e contribuição mensal composta por percentual do salário mínimo e valores fixos de ICMS e/ou ISS, conforme atividade.',
  current_date
),
(
  '14000000-0000-4000-8000-000000000002',
  'Salário mínimo nacional vigente em 2026',
  'Decreto 12.797/2025',
  'Art. 1º',
  'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/decreto/d12797.htm',
  'Salário mínimo mensal de R$ 1.621,00 a partir de 1º de janeiro de 2026.',
  current_date
),
(
  '14000000-0000-4000-8000-000000000003',
  'IRPJ e adicional no Lucro Real',
  'Lei 9.249/1995',
  'Arts. 3º e 15',
  'https://www.planalto.gov.br/ccivil_03/leis/l9249.htm',
  'Alíquota geral de IRPJ e adicional sobre a parcela da base que excede o limite mensal legal.',
  current_date
),
(
  '14000000-0000-4000-8000-000000000004',
  'Alíquota geral da CSLL',
  'Lei 7.689/1988',
  'Art. 3º, II',
  'https://www.planalto.gov.br/ccivil_03/leis/l7689.htm',
  'Alíquota geral de 9% para pessoas jurídicas não enquadradas em categorias com alíquotas especiais.',
  current_date
),
(
  '14000000-0000-4000-8000-000000000005',
  'PIS não cumulativo',
  'Lei 10.637/2002',
  'Arts. 2º e 3º',
  'https://www.planalto.gov.br/ccivil_03/leis/2002/l10637.htm',
  'Alíquota geral de 1,65% e regras de apuração de créditos, sujeitas a exceções legais.',
  current_date
),
(
  '14000000-0000-4000-8000-000000000006',
  'COFINS não cumulativa',
  'Lei 10.833/2003',
  'Arts. 2º e 3º',
  'https://www.planalto.gov.br/ccivil_03/leis/2003/l10.833.htm',
  'Alíquota geral de 7,6% e regras de apuração de créditos, sujeitas a exceções legais.',
  current_date
)
on conflict (id) do nothing;

insert into public.regras (
  id, nome, tributo, regime, escopo, vigente_de, vigente_ate, status, formula, parametros, fonte_id, comentario
)
values
(
  '14000000-0000-4000-8000-000000000011',
  'mei.das',
  'DAS-MEI',
  'mei',
  '{"abrangencia":"nacional","fase":1,"limite":"atividade permitida e condições legais confirmadas"}'::jsonb,
  '2026-01-01',
  '2026-12-31',
  'proposta',
  'mei.das.v1',
  '{
    "limiteAnual":81000,
    "limiteMensalProporcional":6750,
    "salarioMinimoMensal":1621,
    "aliquotaPrevidenciaria":0.05,
    "parcelaIcmsMensal":1,
    "parcelaIssMensal":5,
    "referencias":[
      {"norma":"Lei Complementar 123/2006","url":"https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm","artigos":"18-A, §§ 1º e 3º, V"},
      {"norma":"Decreto 12.797/2025","url":"https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/decreto/d12797.htm","artigo":"1º"}
    ]
  }'::jsonb,
  '14000000-0000-4000-8000-000000000001',
  'Proposta não aprovada. Estima somente as parcelas mensais do DAS com valores de 2026; exige confirmação profissional da opção, atividade, receita e demais condições legais.'
),
(
  '14000000-0000-4000-8000-000000000012',
  'real.federal',
  'Subtotal federal — Lucro Real',
  'real',
  '{"abrangencia":"nacional","fase":1,"limite":"bases e créditos conferidos; atividades gerais sem receitas especiais"}'::jsonb,
  '2026-01-01',
  '2026-12-31',
  'proposta',
  'real.federal.v1',
  '{
    "aliquotaIrpj":0.15,
    "adicionalIrpj":0.10,
    "limiteAdicionalIrpjMensal":20000,
    "aliquotaCsll":0.09,
    "aliquotaPis":0.0165,
    "aliquotaCofins":0.076,
    "referencias":[
      {"norma":"Lei 9.249/1995","url":"https://www.planalto.gov.br/ccivil_03/leis/l9249.htm","artigos":"3º e 15"},
      {"norma":"Lei 7.689/1988","url":"https://www.planalto.gov.br/ccivil_03/leis/l7689.htm","artigo":"3º, II"},
      {"norma":"Lei 10.637/2002","url":"https://www.planalto.gov.br/ccivil_03/leis/2002/l10637.htm","artigos":"2º e 3º"},
      {"norma":"Lei 10.833/2003","url":"https://www.planalto.gov.br/ccivil_03/leis/2003/l10.833.htm","artigos":"2º e 3º"}
    ]
  }'::jsonb,
  '14000000-0000-4000-8000-000000000003',
  'Proposta não aprovada. Calcula apenas subtotal federal a partir de bases tributáveis e créditos informados pelo contador; não apura LALUR/LACS, valida créditos, calcula tributos locais/previdenciários nem IBS/CBS.'
)
on conflict (id) do nothing;

insert into public.regra_versoes (
  regra_id, versao, parametros, vigencia, casos_teste, valido
)
values
(
  '14000000-0000-4000-8000-000000000011',
  1,
  (select parametros from public.regras where id = '14000000-0000-4000-8000-000000000011'),
  '{"vigente_de":"2026-01-01","vigente_ate":"2026-12-31"}'::jsonb,
  '[
    {
      "nome":"MEI misto — DAS mensal e anualizado",
      "entrada":{"faturamento12m":60000,"periodoApuracao":"2026-10","optanteMei":true,"atividadePermitidaMei":true,"categoriaAtividadeMei":"mista","faturamentoAnoCalendario":60000,"mesesAtividadeAnoAtual":12,"participaOutraEmpresa":false,"numeroEmpregadosMei":0,"requisitosLegaisMeiConferidos":true,"semReceitasEspeciais":true},
      "esperado":{"resultado":"B","tributosMensais":87.05,"tributosAnuais":1044.6}
    },
    {
      "nome":"MEI — limite anual excedido",
      "entrada":{"faturamento12m":81001,"periodoApuracao":"2026-10","optanteMei":true,"atividadePermitidaMei":true,"categoriaAtividadeMei":"servicos","faturamentoAnoCalendario":81001,"mesesAtividadeAnoAtual":12,"participaOutraEmpresa":false,"numeroEmpregadosMei":0,"requisitosLegaisMeiConferidos":true,"semReceitasEspeciais":true},
      "esperado":{"resultado":"C"}
    }
  ]'::jsonb,
  true
),
(
  '14000000-0000-4000-8000-000000000012',
  1,
  (select parametros from public.regras where id = '14000000-0000-4000-8000-000000000012'),
  '{"vigente_de":"2026-01-01","vigente_ate":"2026-12-31"}'::jsonb,
  '[
    {
      "nome":"Lucro Real — subtotal federal com créditos",
      "entrada":{"faturamento12m":300000,"periodoApuracao":"2026-10","faturamentoNaoDeclarado":0,"basesLucroRealConferidas":true,"baseIrpjReal12m":300000,"baseCsllReal12m":300000,"receitaPisCofins12m":300000,"creditoPis12m":1000,"creditoCofins12m":2000,"semReceitasEspeciais":true},
      "esperado":{"resultado":"B","tributosAnuais":102750,"aliquotaEfetiva":34.25}
    },
    {
      "nome":"Lucro Real — créditos maiores que contribuições",
      "entrada":{"faturamento12m":300000,"periodoApuracao":"2026-10","faturamentoNaoDeclarado":0,"basesLucroRealConferidas":true,"baseIrpjReal12m":300000,"baseCsllReal12m":300000,"receitaPisCofins12m":300000,"creditoPis12m":10000,"creditoCofins12m":30000,"semReceitasEspeciais":true},
      "esperado":{"resultado":"B","tributosAnuais":78000}
    }
  ]'::jsonb,
  true
)
on conflict (regra_id, versao) do nothing;
