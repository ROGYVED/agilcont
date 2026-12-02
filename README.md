# ÁgilConte

Plataforma SaaS de **inteligência tributária para escritórios de contabilidade**: o escritório cadastra as empresas que atende, faz diagnósticos tributários e compara Simples Nacional, Lucro Presumido e Lucro Real (MEI à parte). O contador revisa e aprova; nada é concluído sem ele.

- Plano do MVP: [docs/plano-mvp.md](docs/plano-mvp.md)
- Especificação das telas: [docs/especificacao-frontend.md](docs/especificacao-frontend.md)
- Andamento: [roadmap.md](roadmap.md)

## O que já funciona de verdade

| Área                                                            | Situação                                                |
| --------------------------------------------------------------- | ------------------------------------------------------- |
| Cadastro, confirmação de e-mail, login, esqueci/redefinir senha | Banco real (Supabase Auth)                              |
| 2FA (TOTP) — opcional por usuário                              | Banco real                                              |
| Acesso pelo master e cadastro inicial de escritório            | Banco real; troca de senha obrigatória             |
| Usuários, papéis e convites (link de uso único, 7 dias)         | Banco real                                              |
| Empresas (lista, cadastro manual, página da empresa)            | Banco real                                              |
| Auditoria encadeada por hash (só inclusão, verificável)         | Banco real                                              |
| Painel, empresas, equipe e auditoria                            | Banco real, com dados escopados pelo escritório         |
| Diagnósticos, coleta, pré-cálculo e relatório                   | Banco real; resultados exigem regras aprovadas e dados completos |
| Base de regras                                                  | Regras do Simples, Presumido, MEI, Real e IBS/CBS em produção como propostas, sem aprovação |
| Assistente                                                      | Desativado até validação e definição de privacidade     |
| Consulta automática de CNPJ e captação por link                 | Serviços reais; captação prepara o diagnóstico interno  |

> O motor tributário ainda não está completo. As regras do Simples, Lucro Presumido, MEI, Lucro Real e IBS/CBS em produção permanecem como propostas, sem aprovação automática. MEI e Lucro Real têm modelos federais limitados; IBS/CBS 2026 tem apenas um valor bruto de teste informativo. Nenhum modelo recomenda regime nem substitui a apuração e revisão do contador.

## Tecnologia

React 19 + TanStack Start (Vite), Tailwind + shadcn/ui, React Three Fiber (3D), TanStack Query, Supabase (Postgres com RLS, Auth com MFA). Testes com Vitest.

---

## Instalação

### 1. Requisitos

- [Bun](https://bun.sh) 1.x (ou Node 22+ com npm)
- Uma conta no [Supabase](https://supabase.com)

### 2. Criar o projeto no Supabase

1. Crie um projeto novo, região **South America (São Paulo) — `sa-east-1`**.
2. Guarde a senha do banco num gerenciador de senhas.

### 3. Montar o banco

No Supabase, abra **SQL Editor → New query**:

1. Cole todo o conteúdo de [`banco/00_instalar_tudo.sql`](banco/00_instalar_tudo.sql) e clique em **Run**. Ele cria tabelas, funções, regras de acesso (RLS) e auditoria numa única transação.
2. Para habilitar o produto fiscal, LGPD, administração global e captação, execute em ordem [`banco/04_produto_fiscal.sql`](banco/04_produto_fiscal.sql), [`banco/05_lgpd_operacao.sql`](banco/05_lgpd_operacao.sql) e os scripts numerados de [`banco/06_master_global.sql`](banco/06_master_global.sql) a [`banco/11_master_provisionamento_escritorio.sql`](banco/11_master_provisionamento_escritorio.sql).
3. Para habilitar a primeira etapa do motor tributário, execute [`banco/12_simples_nacional_fase1.sql`](banco/12_simples_nacional_fase1.sql) e publique a Edge Function `diagnostico-calcular`. A regra do Simples é criada como **proposta** e precisa ser revisada e aprovada no sistema; não é ativada automaticamente.
4. A fase em desenvolvimento do Lucro Presumido está em [`banco/13_lucro_presumido_fase1.sql`](banco/13_lucro_presumido_fase1.sql). Ela cria apenas uma regra proposta para subtotal federal.
5. A fase em desenvolvimento de MEI e Lucro Real está em [`banco/14_mei_lucro_real_fase1.sql`](banco/14_mei_lucro_real_fase1.sql). Ela cria propostas para o DAS-MEI 2026 e subtotal federal do Lucro Real.
6. O piloto informativo de IBS/CBS 2026 está em [`banco/15_transicao_ibscbs_teste_2026.sql`](banco/15_transicao_ibscbs_teste_2026.sql). O valor bruto de teste não representa imposto devido e não deve ser somado aos regimes.
7. Execute [`banco/16_mfa_opcional.sql`](banco/16_mfa_opcional.sql) para tornar o 2FA opcional por usuário. A migração equivalente está em [`drizzle/migrations/0013_mfa_opcional.sql`](drizzle/migrations/0013_mfa_opcional.sql).
8. As regras dos passos 3 a 6 precisam de revisão profissional das fontes, parâmetros e casos antes de aprovação; não são ativadas automaticamente. Tributos locais, previdenciários e a transição integral seguem fora dos subtotais. (Recomendado) Cole [`banco/03_teste_seguranca.sql`](banco/03_teste_seguranca.sql) e rode. Ele **termina com um "erro" proposital** chamado `RELATORIO`, que mostra o resultado e desfaz tudo. Confira: todas as linhas devem ser `ok` ou ter o valor igual ao `esp`.

> Os arquivos `banco/01_estrutura.sql` e `banco/02_ajustes.sql` são as mesmas migrações separadas (também em `drizzle/migrations/`). Use **ou** o `00_instalar_tudo.sql` **ou** os dois separados, nunca ambos.

### 4. Configurar a autenticação (Supabase → Authentication)

- **Sign In / Providers → Email:** habilitado, **Confirm email: ligado**.
- **Sign In / Providers:** deixe **desligados** o login anônimo e os provedores sociais.
- **Passwords:** tamanho mínimo **6 caracteres**, sem composição obrigatória. Mantenha a proteção contra senhas vazadas habilitada.
- **Multi-Factor:** **TOTP habilitado**.
- **URL Configuration:**
  - _Site URL:_ o endereço onde o sistema vai rodar (ex.: `https://app.seudominio.com.br`).
  - _Redirect URLs:_ adicione `http://localhost:8080/**` (desenvolvimento) e `https://app.seudominio.com.br/**` (produção).
- **Emails → SMTP:** para uso real, configure um SMTP próprio. O envio padrão do Supabase tem limite baixo e serve só para testes.

### 5. Variáveis de ambiente

Copie `.env.example` para `.env` e preencha com **Project Settings → API**:

- `VITE_SUPABASE_URL` e `SUPABASE_URL`: a URL do projeto.
- `VITE_SUPABASE_PUBLISHABLE_KEY` e `SUPABASE_PUBLISHABLE_KEY`: a chave **publishable** (ou a antiga **anon**).
- `VITE_SUPABASE_PROJECT_ID` e `SUPABASE_PROJECT_ID`: o ID do projeto.

Nunca coloque a chave `service_role` no `.env` do front-end. O `.env` não vai para o GitHub (está no `.gitignore`).

### 6. Rodar no computador

```bash
bun install
bun run dev
```

Abra `http://localhost:8080`.

### 7. Primeiro uso

1. **Criar conta** → confirme o e-mail recebido.
2. **Entrar** → como você ainda não tem escritório, aparece **Primeiro acesso** → **Criar escritório** (você vira Administrador).
3. Opcionalmente, ative o 2FA em **Configurações → Segurança** depois de entrar.
4. Em **Configurações → Usuários**, convide a equipe. O link aparece **uma única vez**: copie e envie para a pessoa. Ela cria a conta com o **mesmo e-mail** do convite e aceita.
5. Cadastre as empresas em **Empresas → Nova empresa**.

### 8. Subir no GitHub

```bash
git init
git add .
git commit -m "ÁgilConte: base multiempresa com Supabase"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/SEU-REPOSITORIO.git
git push -u origin main
```

Recomendo deixar o repositório **privado**.

### 9. Publicar na Vercel

O build gera a saída de deploy da Vercel em `.vercel/output/`. Para publicar:

1. Importe este repositório no painel da Vercel e configure o comando de build como `npm run build`.
2. Configure as variáveis abaixo nos ambientes de produção e preview, usando os valores do seu projeto Supabase. As variáveis `VITE_*` são lidas durante o build; as demais são usadas na renderização no servidor.

   | Variável                        | Valor                          |
   | ------------------------------- | ------------------------------ |
   | `VITE_SUPABASE_URL`             | URL do projeto Supabase        |
   | `VITE_SUPABASE_PUBLISHABLE_KEY` | Chave publicável do Supabase   |
   | `VITE_SUPABASE_PROJECT_ID`      | Referência do projeto Supabase |
   | `SUPABASE_URL`                  | URL do projeto Supabase        |
   | `SUPABASE_PUBLISHABLE_KEY`      | A mesma chave publicável       |
   | `SUPABASE_PROJECT_ID`           | A mesma referência do projeto  |

3. Configure `https://agilcont-contabilidade.vercel.app` como `Site URL` em **Supabase → Authentication → URL Configuration** e adicione `https://agilcont-contabilidade.vercel.app/**` às URLs de redirecionamento. Mantenha `http://localhost:8080/**` para desenvolvimento local.

Nunca use uma chave `service_role` ou `sb_secret_*` em variáveis `VITE_*` ou no navegador.

---

## Comandos

| Comando          | O que faz                                |
| ---------------- | ---------------------------------------- |
| `bun run dev`    | Servidor de desenvolvimento (porta 8080) |
| `bun run build`  | Build de produção em `.vercel/output/`   |
| `bun run test`   | Testes (Vitest)                          |
| `bun run lint`   | ESLint + Prettier                        |
| `bun run format` | Formata o código                         |

## Estrutura

```
banco/                  Scripts SQL para montar e testar o banco
docs/                   Plano do MVP e especificação das telas
drizzle/migrations/     Migrações (as mesmas de banco/)
src/routes/             Telas (TanStack Router, por arquivo)
src/services/banco.ts   Acesso ao banco (Supabase) — sessão, escritório, membros, convites, empresas, auditoria
src/services/index.ts   Dados de demonstração das áreas ainda não ligadas ao banco
src/contexts/papel.tsx  Sessão real e permissões por papel (fonte única)
src/lib/acesso.ts       Regras de redirecionamento (login, 2FA, primeiro acesso) e mensagens de erro
src/components/agil/    Componentes visuais do ÁgilConte
src/components/cena3d/  Cenas 3D (com versão estática e simplificada)
src/integrations/supabase/  Cliente Supabase e tipos do banco
```

## Segurança (resumo)

- Cada escritório só enxerga os próprios dados: **RLS forçado** em todas as tabelas, testado em `banco/03_teste_seguranca.sql`.
- **2FA opcional por usuário**: quem o ativa confirma o código nos próximos acessos; quem não o ativa pode entrar normalmente.
- Só o Administrador gerencia membros e convites; ninguém altera o próprio papel; o escritório sempre mantém um Administrador ativo.
- Convites: o banco guarda só o hash do código; uso único; vale 7 dias; só o dono do e-mail aceita.
- Auditoria: só inclusão, encadeada por SHA-256, não pode ser alterada nem apagada.
- O front-end usa apenas a chave pública; toda escrita passa pelas regras do banco.

## Próximas fases

1. Completar e validar modelos tributários e regras com fontes oficiais e casos de teste.
2. Habilitar o assistente somente após validar respostas, privacidade e envio de dados.
3. Implementar notificações persistidas no banco.
