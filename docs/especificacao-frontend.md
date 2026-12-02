# ÁgilConte — Especificação do front-end para o Lovable

> Cole este documento no primeiro pedido do projeto no Lovable (ou em **Knowledge** do projeto).
> Ele descreve **somente o que o Lovable deve criar nesta fase: o visual**, com dados fictícios.

---

## 1. O que é o ÁgilConte

Plataforma SaaS de **inteligência tributária para escritórios de contabilidade**. O escritório cadastra as empresas que atende, faz diagnósticos tributários e compara **Simples Nacional, Lucro Presumido e Lucro Real** (o MEI é avaliado à parte). O contador revisa e aprova cada diagnóstico e gera relatórios para os clientes.

Princípios que o visual precisa transmitir:

- **O contador está no controle.** Todo resultado aparece como "cenário estimado, sujeito à revisão do contador".
- **Transparência.** Todo dado mostra de onde veio. Dado que falta aparece como pendente, nunca como zero.
- **Um resultado pode ser inconclusivo.** Isso é normal e deve ter visual próprio, não de erro.

---

## 2. Regras desta fase

**Criar:**

- Todas as telas da seção 7, navegáveis, com dados fictícios.
- Componentes reutilizáveis e o tema visual da seção 4.
- Animações e cenas 3D da seção 5.

**Não criar:**

- Backend, banco de dados, Lovable Cloud, Supabase, autenticação real, Edge Functions ou chamadas de API.
- Cálculo tributário de verdade. Todos os valores vêm dos arquivos de mock.
- Integração com IA. O assistente responde com textos fixos do mock.
- Brasão, logotipo ou identidade visual oficial da Receita Federal ou do governo.

**Dados fictícios:**

- Ficam em `src/mocks/`, separados por assunto (escritório, usuários, empresas, diagnósticos, regras, auditoria).
- Nomes de empresas e pessoas claramente inventados.
- CNPJs fictícios começando com `00.` (ex.: `00.123.456/0001-00`).
- Telas leem os dados por funções em `src/services/` (ex.: `listarEmpresas()`), para que depois o mock seja trocado pelo banco sem mexer nas telas.

---

## 3. Stack

- React + TypeScript, Tailwind CSS, shadcn/ui, lucide-react (ícones).
- 3D: `@react-three/fiber` + `@react-three/drei`.
- Animações: `framer-motion`.
- Gráficos 2D: `recharts`.
- Formulários: `react-hook-form` + `zod`.
- Marca configurável em um único arquivo: `src/config/marca.ts` (nome "ÁgilConte", logo, cores).

---

## 4. Identidade visual

### 4.1 Personalidade

Claro, limpo, confiável e **futurista**. Precisão de contabilidade com sensação de tecnologia. O 3D impressiona nas áreas de destaque e some nas telas de trabalho.

### 4.2 Marca

- Nome: **ÁgilConte** (sempre com acento e "C" maiúsculo).
- Logo provisório: o nome em **Space Grotesk**, peso 600, com "Ágil" em gradiente assinatura e "Conte" em `#0F172A`, ao lado de um símbolo simples (ex.: um "Á" estilizado ou um losango de vidro com uma seta para cima). Fácil de trocar depois.

### 4.3 Cores (tokens do tema)

| Token              | Cor                                             | Uso                                        |
| ------------------ | ----------------------------------------------- | ------------------------------------------ |
| `background`       | `#FFFFFF`                                       | Fundo principal                            |
| `background-soft`  | `#F5F9FC`                                       | Fundo de áreas e seções                    |
| `glass`            | branco 70% + `backdrop-blur` + borda branca 60% | Cartões flutuantes                         |
| `primary` (verde)  | `#10B981`                                       | Ações principais, sucesso, "melhor regime" |
| `primary-strong`   | `#047857`                                       | Texto e ícones verdes (contraste)          |
| `secondary` (azul) | `#2563EB`                                       | Navegação, links, foco                     |
| `sky`              | `#38BDF8`                                       | Brilhos, gradientes, 3D                    |
| `gradient`         | `#10B981 → #38BDF8 → #2563EB`                   | Botão principal, destaques, 3D             |
| `foreground`       | `#0F172A`                                       | Texto principal                            |
| `muted`            | `#475569`                                       | Texto secundário                           |
| `border`           | `#E2E8F0`                                       | Bordas                                     |
| `warning`          | `#F59E0B` (texto `#B45309`)                     | Inconclusivo, dados pendentes              |
| `danger`           | `#DC2626`                                       | Não elegível, erros, bloqueios             |

Contraste mínimo **WCAG AA** em todo texto. Tema escuro **não** entra agora.

### 4.4 Tipografia

- Títulos: **Space Grotesk**.
- Interface e tabelas: **Inter**, com números tabulares (`font-variant-numeric: tabular-nums`) em valores.
- Formatos em pt-BR: `R$ 1.234.567,89` · `12,34%` · `20/11/2026` · `00.123.456/0001-00`.

### 4.5 Estilo dos componentes

- Cartões de vidro com cantos `rounded-2xl`, sombra suave azulada e leve inclinação 3D ao passar o mouse (só em cartões de destaque).
- Botão principal com gradiente assinatura e brilho suave no hover.
- Números importantes "contam" até o valor ao aparecer.
- Transições de página curtas (até 250 ms), com fade e deslocamento leve.
- Ícones de linha (lucide), com traço fino.

---

## 5. Cenas 3D e animações

### 5.1 Cenas

| Onde                                | Cena                                                                                                                                                                                                                                                                        |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Login** (metade esquerda da tela) | Moedas de R$ e documentos de vidro em órbita lenta, com partículas de luz no gradiente assinatura. Reagem ao movimento do mouse (paralaxe e leve rotação).                                                                                                                  |
| **Painel** (faixa superior)         | Ondas ou barras de vidro 3D representando a carteira de empresas, ondulando suavemente; destaque ao passar o mouse.                                                                                                                                                         |
| **Calculando diagnóstico**          | Cubos de dados translúcidos chegando de vários pontos e se encaixando em **três blocos** (os três regimes). Texto de etapa embaixo: "Validando dados", "Aplicando regras vigentes", "Comparando regimes".                                                                   |
| **Comparação de regimes**           | Três **pilares de vidro** com altura proporcional aos tributos anuais. Regime A: verde brilhante. Regime B (inconclusivo): pilar em **wireframe** âmbar, "em construção". Regime C (não elegível): pilar cinza apagado. Clicar num pilar rola até o detalhe daquele regime. |
| **Estados vazios**                  | Ícones 3D pequenos e girando devagar: calculadora, pasta, lupa sobre documento, cofre, balança.                                                                                                                                                                             |

### 5.2 Regras obrigatórias do 3D

1. **Toda informação mostrada no 3D aparece também em texto ou tabela** ao lado.
2. Formulários, tabelas e relatório **não têm 3D**, só microanimações.
3. Com "reduzir movimento" ativado no sistema (`prefers-reduced-motion`), as cenas viram imagem estática.
4. No celular e em computador fraco: versão simplificada (menos objetos, sem sombras).
5. Cenas 3D carregadas sob demanda (`lazy` + `Suspense`), com um fundo em gradiente enquanto carregam.
6. Meta: 60 quadros por segundo no computador.

---

## 6. Estrutura e navegação

### 6.1 Layout da aplicação (após login)

- **Barra lateral** recolhível com logo e menu: Painel · Empresas · Diagnósticos · Base de regras · Auditoria · Configurações.
- **Barra superior:** nome do escritório, busca global (empresa ou CNPJ), notificações, menu do usuário (perfil, sair).
- **Celular:** barra lateral vira menu inferior com os 4 itens principais + "Mais".

### 6.2 Rotas

| Rota                           | Tela                       |
| ------------------------------ | -------------------------- |
| `/login`                       | Login                      |
| `/login/2fa`                   | Código de verificação      |
| `/esqueci-senha`               | Esqueci a senha            |
| `/convite/:token`              | Aceitar convite            |
| `/`                            | Painel                     |
| `/empresas`                    | Lista de empresas          |
| `/empresas/nova`               | Nova empresa               |
| `/empresas/:id`                | Página da empresa          |
| `/diagnosticos`                | Lista de diagnósticos      |
| `/diagnosticos/novo`           | Questionário inicial       |
| `/diagnosticos/:id/coleta`     | Coleta de dados            |
| `/diagnosticos/:id/calculando` | Calculando                 |
| `/diagnosticos/:id/comparacao` | Comparação de regimes      |
| `/diagnosticos/:id/relatorio`  | Relatório                  |
| `/regras`                      | Base de regras             |
| `/regras/:id`                  | Detalhe e revisão da regra |
| `/auditoria`                   | Auditoria                  |
| `/configuracoes`               | Configurações (abas)       |

### 6.3 Papéis (para simular na interface)

Administrador · Contador responsável · Analista · Somente leitura.
Criar um **seletor de papel fictício** no menu do usuário (só nesta fase) para ver como cada tela muda:

- só Contador responsável e Administrador veem botões **Aprovar** e o campo **faturamento não declarado**;
- Somente leitura não vê botões de edição.

---

## 7. Telas

Todas as telas têm estados **carregando** (skeleton), **vazio** (ícone 3D + texto + ação) e **erro** (mensagem clara + tentar de novo), e versão para **celular**.

### 7.1 Login, 2FA, esqueci a senha, aceitar convite

- **Login:** tela dividida. Esquerda: cena 3D (5.1) com a frase "Inteligência tributária para escritórios contábeis". Direita: cartão de vidro com logo, e-mail, senha, "Entrar", "Esqueci a senha".
- **2FA:** exibido no login somente para contas que ativaram TOTP; 6 campos de dígito, com avanço automático.
- **Esqueci a senha:** e-mail + confirmação "Se o e-mail existir, enviaremos um link".
- **Aceitar convite:** nome do escritório que convidou, papel atribuído, criar senha (com indicador de força) e aviso de que o 2FA pode ser ativado depois em Configurações → Segurança.

### 7.2 Painel

- Faixa 3D (5.1) com saudação "Bom dia, [nome]" e nome do escritório.
- **Cartões de indicador:** Empresas atendidas · Diagnósticos em andamento · Aguardando dados · Aguardando revisão.
- **Pendências por responsável** (lista ou gráfico de barras).
- **Diagnósticos recentes** (tabela curta com empresa, status, responsável, atualizado em).
- **Atividades recentes** (linha do tempo).
- Botões rápidos: "Novo diagnóstico", "Nova empresa".

### 7.3 Empresas — lista

- Tabela: razão social, CNPJ, regime atual, situação cadastral (badge), último diagnóstico (status), responsável.
- Busca por nome ou CNPJ; filtros por regime, situação e responsável.
- Botão "Nova empresa".

### 7.4 Nova empresa

1. Campo CNPJ com máscara e **validação do dígito** em tempo real.
2. Botão "Consultar" → mostra os dados encontrados (mock) num cartão: razão social, nome fantasia, situação, CNAE principal e secundários, natureza jurídica, município/UF, opção pelo Simples e MEI, com **"Fonte: dados abertos da Receita Federal · referência: 10/2026"**.
3. Cada campo pode ser **corrigido**; ao corrigir, aparece o badge "Informado pelo usuário".
4. Estados: CNPJ inválido (erro explicado) · não encontrado (permite cadastro manual) · empresa inapta/baixada (alerta âmbar ou vermelho, explicando que conclusões ficam limitadas).

### 7.5 Página da empresa

- Cabeçalho: razão social, CNPJ, badges de regime atual e situação, responsável.
- Abas: **Visão geral** (dados cadastrais com origem e data de referência) · **Estabelecimentos** · **Diagnósticos** (lista com versões e status) · **Histórico** (linha do tempo).
- Botão "Novo diagnóstico".

### 7.6 Diagnósticos — lista

- Tabela: empresa, status, versão, resultado resumido (badges A/B/C por regime), responsável, atualizado em.
- Status possíveis: Rascunho · Aguardando dados · Pronto para calcular · Calculado · Em revisão · Aprovado · Rejeitado.
- Filtros por status e responsável.

### 7.7 Novo diagnóstico — questionário inicial

Assistente em etapas (stepper) com 4 campos:

1. **Empresa** (selecionar existente ou CNPJ).
2. **Faturamento declarado** dos últimos 12 meses: valor + período (mês/ano inicial e final) + origem (seleção: documento fiscal, sistema contábil, informado pelo cliente).
3. **Faturamento não declarado** (campo separado, opcional, visível só para Contador responsável e Administrador): caixa de aviso explicando que esse valor é tratado **num cenário próprio de exposição e regularização** e nunca é misturado ao cenário declarado.
4. **Regime atual** (Simples Nacional, Lucro Presumido, Lucro Real, MEI, Não sei) com aviso "será conferido com a base cadastral".

### 7.8 Coleta de dados

- Topo: barra de progresso geral e por regime ("Simples: 80% · Presumido: 60% · Real: 25%").
- Duas colunas:
  - **Dados confirmados:** lista com valor, período e badge de **origem** (Base CNPJ · Informado pelo usuário · Documento · Sugerido pela IA — aguardando confirmação).
  - **Dados pendentes:** cada item com a pergunta, **por que é necessário** e **qual o impacto se faltar** (ex.: "Sem a folha de pagamento, não é possível calcular o Fator R. O Simples Nacional ficará inconclusivo para os Anexos III e V.").
- Cada pendência tem: campo para responder · "Não tenho essa informação" (marca como ausente e mostra o impacto) · anexar documento (só visual).
- Rodapé: "Salvar e continuar depois" · "Calcular" (habilitado mesmo com pendências, com aviso de que alguns regimes ficarão inconclusivos).
- Lateral recolhível: **histórico de versões** (v1, v2, v3 com data, autor e o que mudou).

### 7.9 Calculando

- Cena 3D em tela cheia (5.1) com as etapas em texto.
- No mock, dura cerca de 4 segundos e segue para a comparação.

### 7.10 Comparação de regimes

- **Cabeçalho:** empresa, versão do diagnóstico, data, "Versão das regras: 2026.11" e aviso fixo "Cenário estimado, sujeito à revisão do contador".
- **Cena 3D dos pilares** (5.1) + a mesma informação numa tabela ao lado.
- **Cartão por regime** (Simples Nacional, Lucro Presumido, Lucro Real), cada um com badge:
  - **A — Melhor regime identificado** (verde)
  - **B — Inconclusivo** (âmbar) + lista do que falta
  - **C — Não elegível** (vermelho) + motivo legal
- Indicadores por regime: tributos mensais e anuais estimados, alíquota efetiva, custo de conformidade, resultado líquido estimado, riscos e restrições.
- **MEI** em bloco separado: "Enquadramento possível / não possível" com motivo.
- **Sensibilidade:** abas ou controle com Atual · +10% · +20% · +30% · +50% e gráfico de linhas mostrando como cada regime muda.
- **Cenário de exposição e regularização:** seção separada, com borda âmbar, título próprio e aviso de que não substitui análise documental e profissional. Visível só para Contador responsável e Administrador.
- **Premissas e limitações:** lista expansível.
- **Memória de cálculo:** painel expansível com as etapas e a regra usada em cada uma (com referência legal).
- Botões: "Abrir assistente" · "Gerar relatório" · "Voltar à coleta".

### 7.11 Assistente (painel lateral)

- Abre pela direita, dentro do diagnóstico.
- Conversa com sugestões rápidas: "Explique por que o Simples ficou mais vantajoso", "Quais dados ainda faltam?", "Prepare um resumo para o cliente".
- Respostas (mock) sempre com **fontes citadas** e o aviso "Os valores vêm do motor de cálculo; o assistente apenas explica".
- Ações sugeridas pelo assistente aparecem como **botões que pedem confirmação**, nunca executam sozinhas.

### 7.12 Relatório

- Duas abas: **Resumo executivo** e **Relatório técnico**.
- Pré-visualização em formato de página A4, com logo e dados do escritório, empresa analisada, responsável técnico e CRC, data e hora, **identificador do relatório**, versão do diagnóstico e versão das regras.
- Relatório técnico com sumário navegável das seções: capa, resumo, identificação, situação cadastral, metodologia, dados e origem, dados ausentes e limitações, análise de receita, regime atual, simulações (Simples, Presumido, Real), comparação, projeções, sensibilidade, exposição e regularização, riscos, reforma tributária, recomendação técnica, plano de ação, memória de cálculo, premissas e fontes legais, revisão e aprovação.
- Barra de revisão (Contador responsável): "Aprovar" · "Pedir ajustes" (com comentário obrigatório) · "Rejeitar" (com motivo). Após aprovar: selo "Aprovado por [nome] em [data]" e o relatório fica somente leitura.
- Botão "Baixar PDF" (só visual).

### 7.13 Base de regras

- **Lista:** filtros por tributo, regime e status; colunas: regra, tributo, regime, vigência (início–fim), versão, status, proposta por (IA ou usuário).
- Status: Proposta · Em revisão · Aprovada · Rejeitada · Substituída.
- **Detalhe da regra** em três colunas:
  1. **Trecho da lei** (texto da fonte com o trecho destacado, norma, artigo, link e data de consulta).
  2. **Parâmetros extraídos** (tabela) e vigência.
  3. **Casos de teste** (entrada, esperado, obtido, ✓ ou ✗).
- Barra de revisão: "Aprovar" · "Pedir ajuste" · "Rejeitar", com comentário.
- Histórico de versões da regra.

### 7.14 Auditoria

- Lista filtrável por período, usuário, tipo de evento (login, permissão, cálculo, aprovação, uso do assistente, consulta de CNPJ, acesso ao cenário de regularização) e empresa.
- Cada linha: data e hora, usuário, evento, alvo, detalhes expansíveis.
- Selo no topo: "Cadeia de registros íntegra ✓" (mock).

### 7.15 Configurações (abas)

- **Escritório:** nome, CNPJ, logo (upload visual), cores do relatório.
- **Usuários e papéis:** tabela de membros, convidar por e-mail, alterar papel, desativar.
- **Perfil:** nome, e-mail, CRC (para contadores).
- **Segurança:** ativar ou desativar 2FA TOTP, sessões ativas.

---

## 8. Componentes reutilizáveis

| Componente          | Uso                                                               |
| ------------------- | ----------------------------------------------------------------- |
| `ResultadoBadge`    | A / B / C com cor, ícone e texto                                  |
| `OrigemBadge`       | Base CNPJ · Informado pelo usuário · Documento · Sugerido pela IA |
| `StatusDiagnostico` | Status do diagnóstico                                             |
| `StatusRegra`       | Status da regra                                                   |
| `ValorMonetario`    | R$ em pt-BR, números tabulares, animação de contagem opcional     |
| `Percentual`        | % em pt-BR                                                        |
| `CNPJ`              | Exibição e campo com máscara e validação                          |
| `CartaoVidro`       | Cartão com efeito de vidro                                        |
| `AvisoRevisao`      | "Cenário estimado, sujeito à revisão do contador"                 |
| `PendenciaItem`     | Pergunta + motivo + impacto + ações                               |
| `LinhaDoTempo`      | Histórico e atividades                                            |
| `EstadoVazio`       | Ícone 3D + texto + ação                                           |
| `Cena3D*`           | Uma por cena da seção 5.1, todas com fallback estático            |

---

## 9. Textos e linguagem

- Português do Brasil, tom profissional, frases curtas.
- **Nunca** usar "economia garantida", "o melhor regime para você" sem ressalva ou "a IA decidiu".
- Usar: "cenário estimado", "sujeito à revisão do contador", "dados insuficientes para concluir", "regime não elegível por [motivo]".
- Inconclusivo nunca é tratado como erro: tom neutro, mostrando o que falta.

---

## 10. Pronto quando

1. Todas as rotas da seção 6.2 navegáveis com dados fictícios.
2. Seletor de papel muda o que aparece conforme 6.3.
3. As cinco cenas 3D funcionam, com fallback estático e versão simplificada no celular.
4. Todas as telas com estados carregando, vazio e erro.
5. Layout funcionando em celular (360 px), tablet e computador.
6. Nenhum backend, banco ou login real criado.
