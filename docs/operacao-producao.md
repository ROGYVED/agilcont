# Operação de produção

## Antes do piloto

- Criar o projeto Supabase na região `sa-east-1`.
- Executar `banco/00_instalar_tudo.sql`, `banco/04_produto_fiscal.sql` e `banco/05_lgpd_operacao.sql`.
- Executar `banco/06_master_global.sql` e, em seguida, `banco/07_captacao_leads.sql`; a migração equivalente do CRM está em `drizzle/migrations/0004_captacao_leads.sql`.
- Executar `banco/08_captacao_global.sql` e depois `banco/09_producao_captacao_whatsapp.sql`; as equivalentes Drizzle são `drizzle/migrations/0005_captacao_global.sql` e `drizzle/migrations/0006_producao_captacao_whatsapp.sql`. Validar os casos de isolamento, limitação de requisições, conversão e reserva de mensagem em `banco/03_teste_seguranca.sql`.
- Executar `banco/10_captacao_preparacao_automatica.sql`; a migração equivalente está em `drizzle/migrations/0007_captacao_preparacao_automatica.sql`.
- Executar `banco/11_master_provisionamento_escritorio.sql`; a migração equivalente está em `drizzle/migrations/0008_master_provisionamento_escritorio.sql`.
- A migração 09 agenda o expurgo diário pelo `pg_cron`. Após aplicá-la, confirme em `cron.job` que `agilconte-expurgo-leads` está ativo. A função apaga leads não convertidos após 90 dias e hashes de limite antigos; não pode ser chamada pelo navegador.
- A captação pública limita cada origem a cinco tentativas a cada 15 minutos. O IP não é armazenado em claro: a função grava somente um hash com chave de servidor e o expurgo remove essas chaves em até dois dias.
- Antes do piloto, confirme no gateway Supabase que `cf-connecting-ip`/`x-real-ip` são sobrescritos pelo proxy ou que o último item de `x-forwarded-for` é o endereço do cliente; o limite depende desse cabeçalho confiável.
- Configurar Confirm Email, Password Protection, MFA TOTP e SMTP próprio.
- Implantar as Edge Functions necessárias do diretório `supabase/functions/`. `assistente-perguntar` permanece desativada e não envia perguntas a provedores externos.
- Habilitar PITR no Supabase e confirmar o plano de backup.
- Realizar o teste de restauração em projeto temporário.
- Revisar a base de CNPJ importada e registrar `data_referencia`.
- A consulta de CNPJ no cadastro usa a API pública da BrasilAPI pela Edge Function `cnpj-consultar`; os dados são retornados para conferência e só são gravados após confirmação do usuário.
- A captação pública usa `/diagnostico` para a fila global e links exclusivos por escritório em `/landing/{slug}`. A Edge Function `lead-captura` consulta o CNPJ na BrasilAPI e grava a solicitação com consentimento; leads globais aguardam distribuição no painel master `/master` e leads atribuídos são acompanhados no CRM `/leads`.
- O instalador desktop ainda não está publicado. A rota `/download` não disponibiliza binários até que o pacote seja compilado, assinado e validado; não anunciar o aplicativo como pronto antes disso.
- Validar casos tributários com um contador responsável antes de habilitar qualquer resultado numérico.

## Secrets das Edge Functions

Nunca colocar `service_role` no front-end. Secrets esperados:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` apenas nas funções de servidor que precisam de acesso administrativo, incluindo `lead-captura`, `master-criar-escritorio` e `master-trocar-senha`; nunca no navegador
- `UAZAPI_SERVER_URL` e `UAZAPI_INSTANCE_TOKEN` apenas nos secrets do Supabase para `lead-whatsapp`; nunca em variáveis `VITE_*`
- Nenhuma chave de provedor de IA é necessária nesta versão. Não configure um provedor até definir e aprovar a política de privacidade para envio de dados fiscais.

Não configurar chaves privadas no `.env` do navegador. A função `lead-whatsapp` exige JWT, consentimento versionado, permissão de escritório e registro do resultado antes de considerar o contato concluído; quando o usuário ativou 2FA, a sessão também precisa estar validada. A mensagem inicial é fixa e não usa IA. Envios sem confirmação (timeout, falha de resposta ou processo interrompido) bloqueiam novas tentativas; verifique o histórico da instância Uazapi e reconcilie o evento antes de liberar um novo envio. Faça a reconciliação no SQL Editor inserindo um novo evento (`mensagem_enviada` se entregue, ou `mensagem_falhou` com `detalhes.falha = 'recusado'` se comprovadamente não entregue), sem editar ou excluir o evento original. Não repita o contato sem confirmar que a mensagem anterior não foi entregue.

## Aplicativo desktop Windows

- O wrapper Tauri abre o site HTTPS oficial e exige conexão à internet; não é uma cópia offline do sistema.
- Instale Rust, Microsoft C++ Build Tools, WiX e WebView2 para compilar com `npm run tauri:build`.
- Um MSI sem assinatura não deve ser divulgado. Configure a assinatura de código Windows e valide instalação, atualização, autenticação e navegação antes de liberar.
- Configure `VITE_DESKTOP_WINDOWS_DOWNLOAD_URL` somente com a URL HTTPS do MSI assinado e validado. Essa variável é pública.

## Provisionar o administrador global

1. Depois de instalar o schema e as migrações anteriores, executar `banco/06_master_global.sql` uma única vez no SQL Editor do projeto. A migração correspondente está em `drizzle/migrations/0003_admin_master_global.sql`.
2. Implantar `master-bootstrap` com verificação JWT desativada e `master-trocar-senha` com JWT habilitado.
3. Criar uma chave aleatória temporária com pelo menos 32 caracteres e configurá-la como secret `MASTER_BOOTSTRAP_KEY` da Edge Function.
4. Chamar `master-bootstrap` apenas de um ambiente administrativo confiável. A função envia um convite para `rogyved@gmail.com`, registra a autorização global e não define senha.
5. Remover `MASTER_BOOTSTRAP_KEY` imediatamente após o convite ser enviado. O endpoint também impede uma segunda inicialização.
6. No link recebido, definir uma senha (mínimo de 6 caracteres) e concluir o primeiro acesso. O 2FA é opcional e pode ser ativado depois em **Configurações → Segurança**.
7. Se ainda não houver escritórios, o master entra em uma tela global vazia e não precisa criar escritório nem cadastrar empresa para acessar a conta.

Não definir nem enviar uma senha temporária por mensagem. A service-role key nunca deve ser usada no navegador ou compartilhada com o usuário.

## Provisionar escritórios pelo painel master

1. Aplicar `banco/11_master_provisionamento_escritorio.sql` no SQL Editor de produção.
2. Implantar `master-criar-escritorio` e `master-trocar-senha` com verificação JWT habilitada.
3. No painel `/master`, criar o acesso com e-mail e senha inicial. A senha não é enviada pelo sistema; compartilhe-a por um canal seguro.
4. No primeiro login, o usuário deve definir uma nova senha e preencher os dados do escritório e do responsável. O escritório é criado somente após a conclusão do formulário.

O endpoint de criação só permite operação ao master com a troca de senha concluída e com o nível de autenticação exigido pela conta. A senha inicial é armazenada apenas pelo Supabase Auth; o formulário e o endpoint não a persistem nem a registram em logs.

## Deploy

```bash
npm install
npm run test
npm run lint
npm run build
npx vercel deploy --prebuilt --prod --yes
```

## Segurança

- RLS forçado em todas as tabelas de escritório, incluindo os leads; visitantes não podem consultar nem inserir diretamente no banco.
- 2FA opcional por usuário; contas com fator cadastrado precisam validar o código para acessar dados e operações protegidos.
- Segredos e service-role restritos ao servidor.
- Testar `banco/03_teste_seguranca.sql` após cada alteração de permissões.
- Executar o teste no SQL Editor com o usuário de banco antes de liberar o piloto.
- A função pública `lead-captura` deve validar consentimento e entrada no servidor; implante-a com verificação JWT desativada e mantenha a chave de serviço somente nos secrets do Supabase.
- `lead-whatsapp` deve permanecer com verificação JWT habilitada e ser implantada somente depois de configurar as credenciais da instância Uazapi.

## LGPD

- Solicitações são registradas em `solicitacoes_lgpd`.
- Políticas de retenção por escritório ficam em `politicas_retencao`.
- Exportação e exclusão precisam de justificativa, aprovação e auditoria.
- A exclusão do usuário não pode apagar registros contábeis exigidos por obrigação legal sem retenção separada.
