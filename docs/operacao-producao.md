# Operação de produção

## Antes do piloto

- Criar o projeto Supabase na região `sa-east-1`.
- Executar `banco/00_instalar_tudo.sql`, `banco/04_produto_fiscal.sql` e `banco/05_lgpd_operacao.sql`.
- Configurar Confirm Email, Password Protection, MFA TOTP e SMTP próprio.
- Implantar todas as Edge Functions de `supabase/functions/`.
- Habilitar PITR no Supabase e confirmar o plano de backup.
- Realizar o teste de restauração em projeto temporário.
- Revisar a base de CNPJ importada e registrar `data_referencia`.
- Aprovar pelo menos 20 casos reais anonimizados no contador responsável.

## Secrets das Edge Functions

Nunca colocar `service_role` no front-end. Secrets esperados:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `ANTHROPIC_API_KEY` apenas se o assistente de IA estiver habilitado

## Deploy

```bash
npm install
npm run test
npm run lint
npm run build
npx wrangler deploy --config .output/server/wrangler.json
```

## Segurança

- RLS forçado em todas as tabelas de escritório.
- 2FA obrigatório para administrador e contador.
- Segredos e service-role restritos ao servidor.
- Testar `banco/03_teste_seguranca.sql` após cada alteração de permissões.
- Executar o teste no SQL Editor com o usuário de banco antes de liberar o piloto.

## LGPD

- Solicitações são registradas em `solicitacoes_lgpd`.
- Políticas de retenção por escritório ficam em `politicas_retencao`.
- Exportação e exclusão precisam de justificativa, aprovação e auditoria.
- A exclusão do usuário não pode apagar registros contábeis exigidos por obrigação legal sem retenção separada.
