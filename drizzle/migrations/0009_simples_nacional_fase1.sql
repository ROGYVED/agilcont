-- Fase 1 do motor fiscal: parâmetros do Simples como regra proposta e revisável.
-- Não aprova a regra nem habilita cálculos até a revisão do contador.

insert into public.motor_versoes (versao, descricao, ativa)
values (
  '1.1.0',
  'Motor tributário por etapas: estimativa do Simples Nacional',
  true
)
on conflict (versao) do update
set descricao = excluded.descricao, ativa = excluded.ativa;

insert into public.fontes_legais (id, nome, norma, artigo, url, trecho, consultado_em)
values (
  '12000000-0000-4000-8000-000000000001',
  'Lei Complementar 123/2006 — texto consolidado',
  'Lei Complementar 123/2006',
  'Art. 18 e Anexos I a V',
  'https://www2.camara.leg.br/legin/fed/leicom/2006/leicomplementar-123-14-dezembro-2006-548099-normaatualizada-pl.html',
  'Anexos I a V: faixas de receita bruta acumulada nos últimos 12 meses, alíquotas nominais e parcelas a deduzir. Art. 18, §§ 5-J e 5-M: aplicação do Fator R às atividades previstas.',
  current_date
)
on conflict (id) do nothing;

insert into public.regras (
  id, nome, tributo, regime, escopo, vigente_de, status, formula, parametros, fonte_id, comentario
)
values (
  '12000000-0000-4000-8000-000000000002',
  'simples.faixas',
  'Simples Nacional — estimativa do DAS',
  'simples',
  '{"abrangencia":"nacional","fase":1}'::jsonb,
  '2018-01-01',
  'proposta',
  'simples.faixas.v1',
  '{
    "limiteAnual": 4800000,
    "sublimiteConservador": 1800000,
    "fatorR": 0.28,
    "anexos": {
      "I": [
        {"limiteSuperior":180000,"aliquotaNominal":0.04,"parcelaDeduzir":0},
        {"limiteSuperior":360000,"aliquotaNominal":0.073,"parcelaDeduzir":5940},
        {"limiteSuperior":720000,"aliquotaNominal":0.095,"parcelaDeduzir":13860},
        {"limiteSuperior":1800000,"aliquotaNominal":0.107,"parcelaDeduzir":22500},
        {"limiteSuperior":3600000,"aliquotaNominal":0.143,"parcelaDeduzir":87300},
        {"limiteSuperior":4800000,"aliquotaNominal":0.19,"parcelaDeduzir":378000}
      ],
      "II": [
        {"limiteSuperior":180000,"aliquotaNominal":0.045,"parcelaDeduzir":0},
        {"limiteSuperior":360000,"aliquotaNominal":0.078,"parcelaDeduzir":5940},
        {"limiteSuperior":720000,"aliquotaNominal":0.1,"parcelaDeduzir":13860},
        {"limiteSuperior":1800000,"aliquotaNominal":0.112,"parcelaDeduzir":22500},
        {"limiteSuperior":3600000,"aliquotaNominal":0.147,"parcelaDeduzir":85500},
        {"limiteSuperior":4800000,"aliquotaNominal":0.3,"parcelaDeduzir":720000}
      ],
      "III": [
        {"limiteSuperior":180000,"aliquotaNominal":0.06,"parcelaDeduzir":0},
        {"limiteSuperior":360000,"aliquotaNominal":0.112,"parcelaDeduzir":9360},
        {"limiteSuperior":720000,"aliquotaNominal":0.135,"parcelaDeduzir":17640},
        {"limiteSuperior":1800000,"aliquotaNominal":0.16,"parcelaDeduzir":35640},
        {"limiteSuperior":3600000,"aliquotaNominal":0.21,"parcelaDeduzir":125640},
        {"limiteSuperior":4800000,"aliquotaNominal":0.33,"parcelaDeduzir":648000}
      ],
      "IV": [
        {"limiteSuperior":180000,"aliquotaNominal":0.045,"parcelaDeduzir":0},
        {"limiteSuperior":360000,"aliquotaNominal":0.09,"parcelaDeduzir":8100},
        {"limiteSuperior":720000,"aliquotaNominal":0.102,"parcelaDeduzir":12420},
        {"limiteSuperior":1800000,"aliquotaNominal":0.14,"parcelaDeduzir":39780},
        {"limiteSuperior":3600000,"aliquotaNominal":0.22,"parcelaDeduzir":183780},
        {"limiteSuperior":4800000,"aliquotaNominal":0.33,"parcelaDeduzir":828000}
      ],
      "V": [
        {"limiteSuperior":180000,"aliquotaNominal":0.155,"parcelaDeduzir":0},
        {"limiteSuperior":360000,"aliquotaNominal":0.18,"parcelaDeduzir":4500},
        {"limiteSuperior":720000,"aliquotaNominal":0.195,"parcelaDeduzir":9900},
        {"limiteSuperior":1800000,"aliquotaNominal":0.205,"parcelaDeduzir":17100},
        {"limiteSuperior":3600000,"aliquotaNominal":0.23,"parcelaDeduzir":62100},
        {"limiteSuperior":4800000,"aliquotaNominal":0.305,"parcelaDeduzir":540000}
      ]
    }
  }'::jsonb,
  '12000000-0000-4000-8000-000000000001',
  'Proposta não aprovada. Sublimite de R$ 1.800.000 aplicado conservadoramente: acima dele o cálculo fica inconclusivo até validação estadual. Estimativa não substitui PGDAS-D.'
)
on conflict (id) do nothing;

insert into public.regra_versoes (
  regra_id, versao, parametros, vigencia, casos_teste, valido
)
values (
  '12000000-0000-4000-8000-000000000002',
  1,
  (select parametros from public.regras where id = '12000000-0000-4000-8000-000000000002'),
  '{"vigente_de":"2018-01-01","vigente_ate":null}'::jsonb,
  '[
    {
      "nome":"Anexo I faixa 1",
      "entrada":{"faturamento12m":120000,"periodoApuracao":"2026-10","anexo":"I","situacaoCadastral":"ativa","optanteMei":false,"atividadePermitidaSimples":true,"semReceitasEspeciais":true},
      "esperado":{"aliquotaEfetiva":4,"tributosAnuais":4800}
    },
    {
      "nome":"Anexo I faixa 2",
      "entrada":{"faturamento12m":300000,"periodoApuracao":"2026-10","anexo":"I","situacaoCadastral":"ativa","optanteMei":false,"atividadePermitidaSimples":true,"semReceitasEspeciais":true},
      "esperado":{"aliquotaEfetiva":5.32,"tributosAnuais":15960}
    },
    {
      "nome":"Anexo II faixa 2",
      "entrada":{"faturamento12m":300000,"periodoApuracao":"2026-10","anexo":"II","situacaoCadastral":"ativa","optanteMei":false,"atividadePermitidaSimples":true,"semReceitasEspeciais":true},
      "esperado":{"aliquotaEfetiva":5.82,"tributosAnuais":17460}
    },
    {
      "nome":"Anexo III faixa 2",
      "entrada":{"faturamento12m":300000,"periodoApuracao":"2026-10","anexo":"III","situacaoCadastral":"ativa","optanteMei":false,"atividadePermitidaSimples":true,"fatorRAplicavel":false,"semReceitasEspeciais":true},
      "esperado":{"aliquotaEfetiva":8.08,"tributosAnuais":24240}
    },
    {
      "nome":"Anexo IV faixa 2",
      "entrada":{"faturamento12m":300000,"periodoApuracao":"2026-10","anexo":"IV","situacaoCadastral":"ativa","optanteMei":false,"atividadePermitidaSimples":true,"semReceitasEspeciais":true},
      "esperado":{"aliquotaEfetiva":6.3,"tributosAnuais":18900}
    },
    {
      "nome":"Anexo V faixa 2",
      "entrada":{"faturamento12m":300000,"periodoApuracao":"2026-10","anexo":"V","situacaoCadastral":"ativa","optanteMei":false,"atividadePermitidaSimples":true,"fatorRAplicavel":false,"semReceitasEspeciais":true},
      "esperado":{"aliquotaEfetiva":16.5,"tributosAnuais":49500}
    },
    {
      "nome":"Fator R enquadra no Anexo III",
      "entrada":{"faturamento12m":300000,"periodoApuracao":"2026-10","anexo":"V","situacaoCadastral":"ativa","optanteMei":false,"atividadePermitidaSimples":true,"fatorRAplicavel":true,"folha12m":84000,"semReceitasEspeciais":true},
      "esperado":{"aliquotaEfetiva":8.08,"tributosAnuais":24240}
    }
  ]'::jsonb,
  true
)
on conflict (regra_id, versao) do nothing;
