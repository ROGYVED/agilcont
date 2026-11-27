# Operação de produção

## Antes do piloto

- Criar o projeto Supabase na região `sa-east-1`.
- Executar `banco/00_instalar_tudo.sql`, `banco/04_produto_fiscal.sql` e `banco/05_lgpd_operacao.sql`.
- Executar `banco/06_master_global.sql` e, em seguida, `banco/07_captacao_leads.sql`; a migração equivalente do CRM está em `drizzle/migrations/0004_captacao_leads.sql`.
- Configurar Confirm Email, Password Protection, MFA TOTP e SMTP próprio.
- Implantar todas as Edge Functions de `supabase/functions/`.
- Habilitar PITR no Supabase e confirmar o plano de backup.
- Realizar o teste de restauração em projeto temporário.
- Revisar a base de CNPJ importada e registrar `data_referencia`.
- A consulta de CNPJ no cadastro usa a API pública da BrasilAPI pela Edge Function `cnpj-consultar`; os dados são retornados para conferência e só são gravados após confirmação do usuário.
- A captação pública usa links exclusivos por escritório em `/landing/{slug}`. A Edge Function `lead-captura` consulta o CNPJ na BrasilAPI e grava a solicitação com consentimento; o CRM autenticado fica em `/leads`. O dashboard interno fica em `/painel`.
- Aprovar pelo menos 20 casos reais anonimizados no contador responsável.

## Secrets das Edge Functions

Nunca colocar `service_role` no front-end. Secrets esperados:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` apenas nas funções de servidor que precisam de acesso administrativo, incluindo `lead-captura`; nunca no navegador
- `ANTHROPIC_API_KEY` apenas se o assistente de IA estiver habilitado

## Provisionar o administrador global

1. Depois de instalar o schema e as migrações anteriores, executar `banco/06_master_global.sql` uma única vez no SQL Editor do projeto. A migração correspondente está em `drizzle/migrations/0003_admin_master_global.sql`.
2. Implantar `master-bootstrap` com verificação JWT desativada e `master-trocar-senha` com JWT habilitado.
3. Criar uma chave aleatória temporária com pelo menos 32 caracteres e configurá-la como secret `MASTER_BOOTSTRAP_KEY` da Edge Function.
4. Chamar `master-bootstrap` apenas de um ambiente administrativo confiável. A função envia um convite para `rogyved@gmail.com`, registra a autorização global e não define senha.
5. Remover `MASTER_BOOTSTRAP_KEY` imediatamente após o convite ser enviado. O endpoint também impede uma segunda inicialização.
6. No link recebido, definir uma senha forte (mínimo de 10 caracteres) e cadastrar TOTP. As políticas RLS bloqueiam os dados de todos os escritórios até concluir a troca de senha e o 2FA.
7. Se ainda não houver escritórios, o master entra em uma tela global vazia e não precisa criar escritório nem cadastrar empresa para acessar a conta.

Não definir nem enviar uma senha temporária por mensagem. A service-role key nunca deve ser usada no navegador ou compartilhada com o usuário.

## Deploy

```bash
npm install
npm run test
npm run lint
npm run build
npx wrangler deploy --config .output/server/wrangler.json
```

## Segurança

- RLS forçado em todas as tabelas de escritório, incluindo os leads; visitantes não podem consultar nem inserir diretamente no banco.
- 2FA obrigatório para administrador e contador.
- Segredos e service-role restritos ao servidor.
- Testar `banco/03_teste_seguranca.sql` após cada alteração de permissões.
- Executar o teste no SQL Editor com o usuário de banco antes de liberar o piloto.
- A função pública `lead-captura` deve validar consentimento e entrada no servidor; implante-a com verificação JWT desativada e mantenha a chave de serviço somente nos secrets do Supabase.

## LGPD

- Solicitações são registradas em `solicitacoes_lgpd`.
- Políticas de retenção por escritório ficam em `politicas_retencao`.
- Exportação e exclusão precisam de justificativa, aprovação e auditoria.
- A exclusão do usuário não pode apagar registros contábeis exigidos por obrigação legal sem retenção separada.
