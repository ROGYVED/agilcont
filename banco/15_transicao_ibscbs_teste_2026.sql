-- Piloto informativo da transição IBS/CBS em 2026.
-- Não calcula tributo devido, créditos, compensações ou obrigações acessórias.

insert into public.motor_versoes (versao, descricao, ativa)
values (
  '1.4.0',
  'Motor tributário por etapas com valor bruto informativo do piloto IBS/CBS 2026',
  true
)
on conflict (versao) do update
set descricao = excluded.descricao;

insert into public.fontes_legais (id, nome, norma, artigo, url, trecho, consultado_em)
values (
  '15000000-0000-4000-8000-000000000001',
  'Alíquotas de teste e transição IBS/CBS em 2026',
  'Lei Complementar 214/2025',
  'Arts. 343, 346 e 348',
  'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm',
  'Regras transitórias e alíquotas de teste de CBS e IBS para 2026, sujeitas a condições, compensações e obrigações acessórias.',
  current_date
)
on conflict (id) do nothing;

insert into public.regras (
  id, nome, tributo, regime, escopo, vigente_de, vigente_ate, status, formula, parametros, fonte_id, comentario
)
values (
  '15000000-0000-4000-8000-000000000002',
  'reforma.ibscbs2026',
  'Valor bruto de teste — IBS/CBS',
  'reforma',
  '{"abrangencia":"nacional","fase":"piloto informativo 2026","limite":"não representa tributo devido"}'::jsonb,
  '2026-01-01',
  '2026-12-31',
  'proposta',
  'reforma.ibscbs2026.v1',
  '{
    "aliquotaCbsTeste":0.009,
    "aliquotaIbsTeste":0.001,
    "referencias":[
      {"norma":"Lei Complementar 214/2025","url":"https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm","artigos":"343, 346 e 348"}
    ]
  }'::jsonb,
  '15000000-0000-4000-8000-000000000001',
  'Proposta não aprovada. Calcula apenas os valores brutos de teste na base informada pelo contador. Não calcula valor devido, créditos, compensação com PIS/COFINS, cumprimento de obrigações acessórias ou exceções. Não somar aos subtotais dos regimes.'
)
on conflict (id) do nothing;

insert into public.regra_versoes (
  regra_id, versao, parametros, vigencia, casos_teste, valido
)
values (
  '15000000-0000-4000-8000-000000000002',
  1,
  (select parametros from public.regras where id = '15000000-0000-4000-8000-000000000002'),
  '{"vigente_de":"2026-01-01","vigente_ate":"2026-12-31"}'::jsonb,
  '[
    {
      "nome":"Base informada — valores brutos de teste",
      "entrada":{"faturamento12m":300000,"periodoApuracao":"2026-10","faturamentoNaoDeclarado":0,"baseOperacoesIbsCbsPeriodo":100000,"baseOperacoesIbsCbsConferida":true},
      "esperado":{"resultado":"B","cbsTeste":900,"ibsTeste":100,"totalBrutoTeste":1000}
    }
  ]'::jsonb,
  true
)
on conflict (regra_id, versao) do nothing;
