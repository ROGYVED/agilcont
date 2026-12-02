# Plano do MVP — ÁgilConte

**Nome do produto:** ÁgilConte.
**Versão do plano:** 0.1 · novembro de 2026
**Base:** documento mestre do produto, v1.0 (nome de trabalho anterior: NEXUS — não usar em código, telas ou repositório).
**Status:** aprovado, com as atualizações abaixo.

> **Atualizações (26/11/2026):**
>
> - Nome definido: **ÁgilConte**.
> - Visual: **tema escuro** (substitui os tons claros da seção 13; a paleta verde/azul continua como acento).
> - Banco: **Supabase próprio** em São Paulo, montado manualmente com os scripts de `banco/`.
> - Aprovação de diagnósticos e relatórios: **Contador responsável e Administrador**.
> - Recuperação de 2FA: em vez de códigos de recuperação (não existem no Supabase), o usuário cadastra um **segundo autenticador** de reserva.

> Este plano separa **decisões tomadas**, **recomendações** e **pendências**. Nenhuma alíquota, limite ou regra tributária está escrita aqui de propósito: elas entram no sistema como dados versionados, com fonte legal e aprovação (seção 7).

> **Estado do motor (01/12/2026):** a versão 1.4.0 está publicada no site e na Edge Function de produção. As regras de Simples, Lucro Presumido, MEI, Lucro Real e IBS/CBS estão no banco de produção como propostas, sem aprovação automática. Nenhum modelo está pronto para recomendação: tributos locais/previdenciários, créditos e compensações da transição seguem pendentes, e cada regra precisa de revisão e aprovação do contador.

---

## 1. Decisões já tomadas

| #   | Tema               | Decisão                                                                                                                                                                              |
| --- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| D1  | Nome               | Provisório. Código, banco e telas usam termos neutros; a marca entra por configuração (nome, logo, cores).                                                                           |
| D2  | Tecnologia         | Padrão Lovable: React + TanStack Start, Tailwind, shadcn/ui. Back-end no Supabase (Postgres com RLS, Auth, Storage, Edge Functions).                                                 |
| D3  | Motor tributário   | Pacote TypeScript **separado e puro** (sem banco, sem rede, sem IA), com testes. Roda dentro de uma Edge Function.                                                                   |
| D4  | Dados              | Na nuvem (Supabase), região **São Paulo (sa-east-1)**. Cada escritório isolado por RLS.                                                                                              |
| D5  | Regras tributárias | A IA lê a legislação oficial e **propõe** regras com citação e casos de teste. O contador do escritório piloto **aprova** cada regra. Regra não aprovada nunca é usada em cálculo.   |
| D6  | CNPJ               | **Dados abertos do CNPJ da Receita Federal** importados mensalmente para o banco, com conferência manual. API paga do Serpro só se o piloto exigir. Sem raspagem do site da Receita. |
| D7  | Escopo tributário  | **Completo**: Simples Nacional, Lucro Presumido, Lucro Real, MEI (avaliado à parte) e transição da reforma tributária. Construção nessa ordem; o piloto começa com tudo pronto.      |
| D8  | Piloto             | Escritório já definido.                                                                                                                                                              |
| D9  | Fora do MVP        | Portal do cliente, Documentos, Tarefas, BI, Monitoramento contínuo, Financeiro.                                                                                                      |
| D10 | Visual             | Tons claros (branco, verde, azul), estilo futurista, animações 3D interativas com temas de contabilidade, finanças, tributos e R$ (seção 13).                                        |

---

## 2. Escopo do MVP

### 2.1 Dentro

1. **Conta e escritório:** cadastro do escritório, convite de usuários, papéis, 2FA, dados e logo do escritório.
2. **Empresas atendidas:** cadastro a partir do CNPJ, página da empresa com dados cadastrais, regime atual, estabelecimentos e histórico de diagnósticos.
3. **Consulta de CNPJ:** validação do dígito, busca na base de dados abertos, data de referência visível, conferência e correção manual com origem registrada.
4. **Diagnóstico tributário:**
   - questionário inicial (CNPJ, faturamento declarado 12 meses, faturamento não declarado, regime atual);
   - coleta inteligente: o sistema identifica o que falta, pergunta só o necessário e explica por quê;
   - todo dado com **origem, autor, data e qualidade**;
   - "não tenho essa informação" é uma resposta válida, com impacto mostrado;
   - salvar e continuar depois;
   - cada alteração gera **nova versão** do diagnóstico.
5. **Motor tributário:** Simples Nacional (todos os anexos, Fator R, limites e sublimites, ICMS/ISS), Lucro Presumido, Lucro Real, MEI à parte, regras com vigência (incluindo transição da reforma).
6. **Comparação e resultado:** resultado **A (melhor regime)**, **B (inconclusivo)** ou **C (não elegível)** por regime; indicadores da seção 5.6 do documento mestre; cenários de sensibilidade de receita.
7. **Cenário de exposição e regularização:** separado do cenário declarado, nunca misturado, com ressalvas.
8. **Assistente de IA** (nome provisório): explica resultados, aponta lacunas, formula perguntas de coleta, prepara rascunho de resumo. Nunca calcula.
9. **Base de regras:** cadastro de fontes legais, regras versionadas, proposta pela IA, tela de revisão e aprovação pelo contador.
10. **Relatórios:** resumo executivo e relatório técnico (estrutura da seção 9.2 do documento mestre), PDF com identificador único, versões e memória de cálculo.
11. **Revisão e aprovação** do diagnóstico pelo contador responsável.
12. **Auditoria:** registro imutável de logins, permissões, cálculos, aprovações, uso da IA e consultas de CNPJ.
13. **Link público do escritório:** ao enviar, criar/associar a empresa e o diagnóstico, registrar os dados e preparar um pré-relatório privado para o contador. Sem regras fiscais aprovadas ou dados essenciais, os regimes permanecem inconclusivos; o envio nunca representa recomendação ao cliente.

### 2.2 Fora (fases seguintes)

Portal do cliente · documentos e solicitações · tarefas · BI da carteira · monitoramento contínuo e alertas · integrações com sistemas contábeis · assinatura digital · cobrança e planos do SaaS · transmissão de qualquer declaração.

### 2.3 Nunca (por princípio)

- Transmitir, retificar ou alterar declarações e regimes automaticamente.
- Tratar dado ausente como zero.
- Recomendar regime com impedimento legal ou com dados essenciais faltando.
- Sugerir ocultação de receita.
- Prometer economia garantida.

---

## 3. Perfis e permissões

### 3.1 Dentro do escritório

| Papel                    | Pode                                                                              |
| ------------------------ | --------------------------------------------------------------------------------- |
| **Administrador**        | Tudo do escritório: usuários, papéis, dados do escritório, todas as empresas.     |
| **Contador responsável** | Criar e editar diagnósticos, **aprovar** diagnósticos e relatórios. Informar CRC. |
| **Analista**             | Criar e editar diagnósticos e empresas. Não aprova.                               |
| **Somente leitura**      | Ver empresas, diagnósticos e relatórios aprovados.                                |

**Recomendação:** o campo **faturamento não declarado** fica visível só para Administrador e Contador responsável, e todo acesso a ele entra na auditoria.

### 3.2 Na plataforma (fora dos escritórios)

| Papel                   | Pode                                                                                                                                            |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| **Admin da plataforma** | Gerir escritórios, importar base de CNPJ, ver métricas técnicas. **Não** lê dados dos escritórios sem acesso de suporte justificado e auditado. |
| **Revisor de regras**   | Aprovar ou rejeitar regras tributárias propostas. No MVP: o contador do escritório piloto.                                                      |

2FA **opcional por usuário**. Quando ativado, o código é exigido nos próximos acessos e nas operações protegidas.

---

## 4. Fluxos principais

### 4.1 Primeiro acesso

Convite por e-mail → criar senha → painel do escritório → ativar 2FA opcionalmente em Configurações → Segurança.

### 4.2 Nova empresa

Digitar CNPJ → validar dígito → buscar na base → mostrar dados com **data de referência** → usuário confirma ou corrige (correção registra origem "informado pelo usuário") → empresa criada.

Situações tratadas: CNPJ inválido (bloqueia e explica) · não encontrado na base (permite cadastro manual) · empresa inapta, suspensa ou baixada (alerta e impede conclusões incompatíveis).

### 4.3 Diagnóstico

```mermaid
flowchart TD
    A[Novo diagnóstico] --> B[Questionário inicial]
    B --> C[Dados cadastrais da base de CNPJ]
    C --> D[Validação e consistência]
    D --> E{Dados suficientes<br/>para cada regime?}
    E -- Não --> F[Coleta: perguntas com motivo e impacto]
    F --> D
    E -- Sim ou parcial --> G[Motor tributário<br/>regras aprovadas e vigentes]
    G --> H[Comparação: A / B / C por regime]
    H --> I[Assistente explica os resultados]
    I --> J[Relatórios: resumo + técnico]
    J --> K[Contador revisa]
    K --> L{Decisão}
    L -- Aprova --> M[Diagnóstico aprovado e congelado]
    L -- Ajustes --> F
    L -- Rejeita --> N[Arquivado com motivo]
```

### 4.4 Regras tributárias

```mermaid
flowchart LR
    A[Fonte legal oficial<br/>cadastrada] --> B[IA propõe regra:<br/>parâmetros, vigência,<br/>citação, casos de teste]
    B --> C[Testes automáticos<br/>dos casos propostos]
    C --> D[Revisor de regras<br/>confere com a fonte]
    D -- Aprova --> E[Regra vigente<br/>usada pelo motor]
    D -- Pede ajuste --> B
    D -- Rejeita --> F[Arquivada com motivo]
```

Uma regra aprovada **nunca é editada**: qualquer mudança gera nova versão, que passa pelo mesmo fluxo.

---

## 5. Requisitos

### 5.1 Funcionais (critérios do documento mestre, seção 17)

| Situação                                   | Comportamento                                             |
| ------------------------------------------ | --------------------------------------------------------- |
| CNPJ inválido                              | Bloquear e explicar.                                      |
| CNPJ válido                                | Consultar a base e registrar origem e data de referência. |
| Empresa inapta                             | Alertar e impedir conclusões incompatíveis.               |
| Optante do Simples                         | Registrar situação e data da informação.                  |
| Receita insuficiente                       | Pedir dados complementares.                               |
| Receita não declarada                      | Cenário separado.                                         |
| Atividade diferente do CNAE                | Pedir revisão.                                            |
| Fator R sem folha                          | Não presumir zero; pedir dados.                           |
| Lucro Real sem dados essenciais            | Resultado B (inconclusivo).                               |
| Regime impedido                            | Resultado C; nunca recomendar.                            |
| Regra mudou no tempo                       | Usar a versão vigente no período de apuração.             |
| Mesmos dados e mesmas versões              | Mesmo resultado, sempre.                                  |
| Dados alterados                            | Nova versão do diagnóstico.                               |
| Acesso entre escritórios                   | Bloqueado.                                                |
| Relatório incompleto                       | Mostrar premissas e limitações.                           |
| Base de CNPJ indisponível ou desatualizada | Avisar; nunca inventar dado.                              |
| Ação de alto impacto                       | Exigir autorização e revisão.                             |

### 5.2 Não funcionais

- **Segurança:** RLS em todas as tabelas de escritório; 2FA; segredos só no servidor; limite de requisições nas Edge Functions.
- **LGPD:** inventário de dados pessoais; exportação e exclusão de usuário; política de retenção; dados enviados à IA reduzidos ao mínimo.
- **Auditoria:** tabela só de inclusão, encadeada por hash, verificável.
- **Backups:** backup diário com recuperação pontual (PITR) e **teste de restauração** antes do piloto.
- **Desempenho:** cálculo de um diagnóstico completo em até 5 s; telas comuns abrindo em até 2 s em 4G.
- **Acessibilidade:** contraste WCAG AA (atenção aos tons claros de verde e azul); navegação por teclado; animações respeitam "reduzir movimento".
- **Reprodutibilidade:** cada cálculo guarda snapshot dos dados, versão do motor e versões das regras.

---

## 6. Arquitetura

```mermaid
flowchart TB
    U[Usuários do escritório] --> FE[App web<br/>React + TanStack Start<br/>Tailwind + shadcn + 3D]
    FE -->|supabase-js + RLS| DB[(Postgres<br/>sa-east-1)]
    FE --> AUTH[Supabase Auth<br/>e-mail + 2FA TOTP]
    FE --> EF[Edge Functions]
    EF --> MOTOR[Pacote motor-tributario<br/>TypeScript puro]
    EF --> DB
    EF --> ST[Storage<br/>logos e PDFs]
    EF --> IA[Provedor de IA<br/>Claude / Anthropic]
    IMP[Importador mensal<br/>dados abertos CNPJ] --> DB
    REC[Receita Federal<br/>dados abertos] --> IMP
```

### 6.1 Peças

| Peça                   | Responsabilidade                                                                                                                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **App web**            | Telas, formulários, 3D. Nunca calcula tributo.                                                                                                                                        |
| **Postgres + RLS**     | Dados de escritórios isolados por `escritorio_id`. Tabelas globais (regras, base de CNPJ) somente leitura para escritórios.                                                           |
| **Edge Functions**     | Tudo que exige servidor: consulta de CNPJ, cálculo, IA, geração de relatório, aprovações.                                                                                             |
| **motor-tributario**   | Recebe dados + regras vigentes, devolve resultado com memória de cálculo. Sem banco, sem rede, sem relógio interno (a data de apuração é parâmetro).                                  |
| **Importador de CNPJ** | Job mensal **fora** das Edge Functions (limite de tempo): baixa os arquivos da Receita, carrega uma tabela enxuta e registra a data de referência. Sugestão: GitHub Actions agendado. |
| **Assistente (IA)**    | Explica, pergunta, resume, propõe regras. Ferramentas limitadas e registradas.                                                                                                        |

### 6.2 Princípio do motor

**Fórmula é código; número é dado.**

- A forma de calcular (ex.: alíquota efetiva do Simples) é código do motor, versionado e testado.
- Alíquotas, faixas, parcelas a deduzir, percentuais de presunção, limites e vigências são **dados** na base de regras, aprovados pelo revisor.

### 6.3 Etapas do motor tributário

A versão 1.1.0, publicada em produção, calcula uma estimativa do DAS do Simples Nacional pelos Anexos I a V e Fator R. O cálculo exige situação cadastral ativa, confirmação de que a empresa não é MEI, atividade permitida, anexo e ausência de receitas com segregação especial. Faturamento não declarado, dados ausentes, regra não aprovada ou receita acima do sublimite conservador mantêm o resultado inconclusivo. Anexo IV alerta que a contribuição previdenciária patronal é apurada fora do DAS.

O valor anual é anualizado pelo RBT12 e o valor mensal é sua média; não é uma guia PGDAS-D nem recomendação de regime. A regra seedada em produção permanece como proposta até revisão profissional.

A versão 1.2.0 adiciona um subtotal federal do Lucro Presumido (IRPJ, adicional, CSLL, PIS e COFINS) para categorias gerais confirmadas pelo contador. A versão 1.3.0 adiciona DAS-MEI estimado e subtotal federal do Lucro Real com bases e créditos informados pelo contador. A versão 1.4.0, publicada em produção, apresenta separadamente o valor bruto de teste IBS/CBS para 2026, sem afirmar que seja imposto devido ou somá-lo aos regimes. Não apura LALUR/LACS, valida créditos, calcula ISS/ICMS, contribuição previdenciária patronal, IPI, receitas especiais, créditos ou compensações da transição; os resultados seguem inconclusivos e não representam carga tributária total.

As migrações 13–15 foram aplicadas em produção; as regras permanecem com status `proposta`. Não há escolha automática do melhor regime enquanto qualquer regime candidato tiver dados ou componentes tributários essenciais pendentes.

### 6.4 Processos demorados

Sem Redis no MVP. Relatórios em PDF e chamadas de IA longas usam uma tabela `jobs` (status, progresso, tentativas, erro) consultada pela tela.

---

## 7. Base de regras tributárias

### 7.1 Estrutura de uma versão de regra

| Campo                   | Descrição                                                      |
| ----------------------- | -------------------------------------------------------------- |
| tributo, regime         | Ex.: IRPJ / Lucro Presumido                                    |
| escopo                  | Atividade, operação, anexo, UF, município (quando aplicável)   |
| vigência                | Início e fim (período de apuração)                             |
| parâmetros              | JSON validado por esquema da regra                             |
| fórmula                 | Identificador da fórmula no motor + versão                     |
| condições e exceções    | Estruturadas, não em texto livre                               |
| referência legal        | Norma, artigo, inciso, link da fonte oficial, data de consulta |
| casos de teste          | Entradas e resultado esperado                                  |
| proposta por            | IA (com id da execução) ou usuário                             |
| validado e aprovado por | Revisor, data, comentário                                      |
| status                  | proposta · em revisão · aprovada · rejeitada · substituída     |

### 7.2 Como a IA propõe regras

1. Fontes oficiais cadastradas (LC 123/2006, Resolução CGSN 140/2018 e alterações, normas da Receita, legislação da reforma, etc.), com data de consulta.
2. A IA extrai os parâmetros **apenas do texto da fonte** e cita o trecho exato.
3. A IA gera casos de teste; o sistema roda no motor.
4. O revisor vê, lado a lado: trecho da lei · parâmetros extraídos · casos de teste · resultado.
5. Só depois da aprovação a regra fica vigente.

### 7.3 Ordem de construção das regras

1. Simples Nacional (anexos I a V, Fator R, limites e sublimites, ICMS/ISS).
2. MEI (enquadramento à parte).
3. Lucro Presumido (presunção por atividade, IRPJ, adicional, CSLL, PIS/COFINS, ISS/ICMS).
4. Lucro Real (resultado, adições, exclusões, compensações, créditos).
5. Transição da reforma tributária (CBS/IBS por período).

---

## 8. Modelo de dados inicial

### 8.1 Por escritório (todas com `escritorio_id` e RLS)

| Tabela                     | Conteúdo                                                                 |
| -------------------------- | ------------------------------------------------------------------------ |
| `escritorios`              | Nome, CNPJ, logo, cores do relatório                                     |
| `membros`                  | Usuário × escritório × papel, CRC                                        |
| `empresas`                 | Empresa atendida (CNPJ, razão social, situação, regime atual)            |
| `empresa_estabelecimentos` | Filiais, município, UF                                                   |
| `diagnosticos`             | Cabeçalho: empresa, status, responsável                                  |
| `diagnostico_versoes`      | **Imutável**: snapshot de todos os dados daquela versão                  |
| `dados_informados`         | Campo, valor, período, **origem**, autor, data, qualidade                |
| `lacunas`                  | Dado faltante, motivo, impacto, status ("não possui" é válido)           |
| `calculos`                 | Versão do motor, versões das regras, entradas, intermediários, resultado |
| `comparacoes`              | Resultado A/B/C por regime, indicadores, sensibilidade                   |
| `cenarios_regularizacao`   | Separado, acesso restrito                                                |
| `relatorios`               | Tipo, versão, identificador único, arquivo                               |
| `aprovacoes`               | Quem, quando, decisão, comentário                                        |
| `ia_execucoes`             | Pedido, ferramentas usadas, dados enviados (resumo), custo, resultado    |
| `jobs`                     | Processos demorados                                                      |
| `auditoria`                | Só inclusão, encadeada por hash                                          |

### 8.2 Globais (somente leitura para escritórios)

| Tabela                     | Conteúdo                                            |
| -------------------------- | --------------------------------------------------- |
| `fontes_legais`            | Norma, link, data de consulta, arquivo              |
| `regras` / `regra_versoes` | Seção 7                                             |
| `motor_versoes`            | Versões publicadas do motor                         |
| `cnpj_base`                | Tabela enxuta dos dados abertos + `data_referencia` |
| `cnpj_simples`             | Opção pelo Simples e MEI, datas                     |
| `cnaes`, `municipios`      | Tabelas de apoio                                    |

---

## 9. Contratos de API (Edge Functions)

O CRUD simples (empresas, dados informados, listagens) vai direto pelo `supabase-js`, protegido por RLS. O que exige regra de negócio fica no servidor:

| Função                 | Entrada                                    | Saída                                                                          |
| ---------------------- | ------------------------------------------ | ------------------------------------------------------------------------------ |
| `cnpj-consultar`       | `{ cnpj }`                                 | Dados cadastrais + `data_referencia` + situação Simples/MEI, ou erro explicado |
| `diagnostico-validar`  | `{ diagnostico_id }`                       | Lista de lacunas por regime, com motivo e impacto                              |
| `diagnostico-calcular` | `{ diagnostico_id }`                       | Nova versão + cálculo + comparação (A/B/C)                                     |
| `diagnostico-aprovar`  | `{ versao_id, decisao, comentario }`       | Aprovação registrada; versão congelada                                         |
| `relatorio-gerar`      | `{ versao_id, tipo }`                      | `job_id`                                                                       |
| `assistente-perguntar` | `{ diagnostico_id?, pergunta }`            | Resposta + fontes + registro da execução                                       |
| `regra-propor`         | `{ fonte_id, escopo }`                     | Regra em status "proposta" + casos de teste                                    |
| `regra-decidir`        | `{ regra_versao_id, decisao, comentario }` | Regra aprovada, ajustes pedidos ou rejeitada                                   |
| `job-status`           | `{ job_id }`                               | Status, progresso, resultado ou erro                                           |

Todas: autenticação obrigatória, validação de entrada por esquema, checagem de papel, registro na auditoria.

---

## 10. Segurança entre escritórios

- `escritorio_id` em toda tabela de escritório; RLS **forçado**; políticas por papel.
- Funções `security definer` mínimas, revisadas e testadas.
- Storage com caminho `escritorio/{id}/...` e política equivalente.
- A chave de serviço do Supabase existe **só** nas Edge Functions e no importador.
- Testes automáticos com **dois escritórios**: nenhum dado, arquivo, relatório ou registro de IA de um aparece para o outro.
- Acesso de suporte: justificado, com prazo e auditado.
- Antes do piloto: auditoria de segurança completa (RLS, segredos, LGPD).

---

## 11. Plano de testes

| Camada                         | O que testa                                                                                                              |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| **Motor (unitário)**           | Cada fórmula com os casos aprovados pelo revisor; limites, exceções, arredondamento, vigência, transição da reforma.     |
| **Motor (reprodutibilidade)**  | Mesmos dados + mesmas versões = mesmo resultado, byte a byte.                                                            |
| **Regras**                     | Toda regra aprovada tem casos de teste passando; regra sem aprovação não é carregada.                                    |
| **Banco (RLS)**                | Isolamento entre dois escritórios; papéis dentro do escritório; campo de faturamento não declarado restrito.             |
| **Edge Functions**             | Entrada inválida, papel sem permissão, falha da base de CNPJ, falha da IA.                                               |
| **Ponta a ponta (Playwright)** | Convite → empresa → diagnóstico com lacunas → cálculo → relatório → aprovação.                                           |
| **IA**                         | A IA não devolve número que não veio do motor; tentativas de instrução maliciosa em dados informados não disparam ações. |
| **Casos reais do piloto**      | Casos anonimizados do escritório piloto, com resultado esperado definido pelo contador.                                  |

---

## 12. Dependências legais e de integração

| Item                 | Situação           | Ação                                                                            |
| -------------------- | ------------------ | ------------------------------------------------------------------------------- |
| Dados abertos CNPJ   | Público e gratuito | Medir volume, definir colunas da tabela enxuta, montar importador mensal.       |
| Serpro Consulta CNPJ | Não contratado     | Reavaliar após o piloto.                                                        |
| Fontes legais        | A coletar          | Montar a biblioteca oficial com data de consulta.                               |
| Provedor de IA       | Claude (Anthropic) | Chave guardada como segredo no Supabase; definir limite de custo mensal.        |
| Supabase             | A criar            | Projeto próprio em sa-east-1, plano com backups e PITR.                         |
| LGPD                 | A avaliar          | Papel de controlador/operador, termos de uso, contrato com o escritório piloto. |
| Marca                | Nome a definir     | Checar marca e domínio antes de lançar.                                         |

---

## 13. Direção visual

### 13.1 Personalidade

**Claro, limpo, confiável e futurista.** Transmite precisão (contabilidade) com sensação de tecnologia (IA). Nada carregado: o 3D impressiona nas áreas de destaque e some nas telas de trabalho.

### 13.2 Paleta (sugestão inicial — ajustar no Lovable)

| Papel                | Cor sugerida                  | Uso                                |
| -------------------- | ----------------------------- | ---------------------------------- |
| Fundo                | `#FFFFFF` e `#F5F9FC`         | Base de todas as telas             |
| Superfície "vidro"   | Branco 70% + desfoque         | Cartões flutuantes                 |
| Verde principal      | `#10B981`                     | Ações, sucesso, "melhor regime"    |
| Verde profundo       | `#047857`                     | Textos e ícones verdes (contraste) |
| Azul principal       | `#2563EB`                     | Navegação, links, foco             |
| Azul céu             | `#38BDF8`                     | Brilhos, gradientes, 3D            |
| Gradiente assinatura | `#10B981 → #38BDF8 → #2563EB` | Destaques, botões principais, 3D   |
| Texto                | `#0F172A` / `#475569`         | Principal / secundário             |
| Alerta               | `#F59E0B`                     | Inconclusivo, dados faltando       |
| Erro                 | `#DC2626`                     | Não elegível, bloqueios            |

Tema escuro: opcional, depois do MVP.

### 13.3 Tipografia (sugestão)

- Títulos: **Space Grotesk** (futurista, legível).
- Interface e tabelas: **Inter**, com números tabulares para valores em R$.
- Valores sempre em `pt-BR`: `R$ 1.234.567,89`, `12,34%`.

### 13.4 3D e animações

**Tecnologia sugerida:** `@react-three/fiber` + `@react-three/drei` para 3D; `framer-motion` para transições.

| Onde                       | Ideia                                                                                                                                                                           |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Login**                  | Cena com moedas de R$ e documentos de vidro flutuando em órbita, reagindo ao mouse.                                                                                             |
| **Painel do escritório**   | Faixa superior com gráfico 3D suave (ondas ou barras de vidro) que reage ao passar o mouse.                                                                                     |
| **Calculando diagnóstico** | Cubos de dados se encaixando em blocos, formando os três regimes, enquanto o motor trabalha.                                                                                    |
| **Comparação de regimes**  | Três pilares de vidro com altura proporcional aos tributos anuais. Regime **inconclusivo** aparece como pilar em "wireframe" (em construção); **não elegível** aparece apagado. |
| **Estados vazios**         | Ícones 3D pequenos: calculadora, pasta, lupa sobre documento, cofre.                                                                                                            |
| **Detalhes**               | Botões com brilho no gradiente, cartões que inclinam levemente com o mouse, números que "contam" até o valor.                                                                   |

**Regras do 3D:**

1. O 3D **nunca** é a única forma de mostrar uma informação: todo número do pilar está também em texto ou tabela.
2. Telas de trabalho (formulários, tabelas, relatório) ficam **sem 3D pesado**, só microanimações.
3. Respeitar "reduzir movimento" do sistema: o 3D vira imagem estática.
4. Celular e computador fraco: versão simplificada automática; meta de 60 quadros por segundo no computador.
5. Carregar o 3D sob demanda para não atrasar a primeira tela.
6. **Não usar** brasão, logotipo ou identidade visual oficial da Receita Federal ou do governo. O tema "Receita" aparece por ícones genéricos (documento, carimbo, recibo, lupa, balança, cofre).

---

## 14. Telas do MVP

1. Login, 2FA, esqueci a senha, aceitar convite.
2. Painel do escritório.
3. Lista de empresas.
4. Página da empresa.
5. Novo diagnóstico — questionário inicial.
6. Diagnóstico — coleta de dados (progresso, origem de cada dado, motivo de cada pergunta, "não tenho essa informação").
7. Diagnóstico — calculando.
8. Comparação de regimes (A/B/C, indicadores, sensibilidade, cenário de regularização separado).
9. Assistente (painel lateral de conversa dentro do diagnóstico).
10. Relatório — visualização, revisão e aprovação.
11. Base de regras — lista, detalhe com trecho da lei, revisão e aprovação.
12. Configurações — escritório, usuários e papéis, perfil, 2FA.
13. Auditoria (consulta para administrador).

Em todas: estados **carregando**, **vazio** e **erro**, e versão para **celular**.

---

## 15. Ordem de construção

| Fase                   | Entrega                                                                                                                        | Pronto quando                                                                        |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| **0 — Preparação**     | Projeto no Lovable ligado ao GitHub; projeto Supabase em sa-east-1; biblioteca de fontes legais; casos anonimizados do piloto. | Repositório e banco acessíveis; ao menos 20 casos de teste definidos com o contador. |
| **1 — Visual**         | Todas as telas da seção 14 no Lovable, com dados fictícios.                                                                    | Você aprova o visual.                                                                |
| **2 — Fundamento**     | Auth + 2FA, escritórios, membros, papéis, empresas, auditoria, RLS.                                                            | Testes de isolamento entre dois escritórios passando.                                |
| **3 — CNPJ**           | Importador mensal, consulta, conferência manual.                                                                               | CNPJ válido, inválido, inexistente e inapto tratados conforme seção 5.1.             |
| **4 — Coleta**         | Questionário, dados com origem, lacunas, salvar e continuar, versões.                                                          | Nenhum dado ausente vira zero; cada alteração gera versão.                           |
| **5 — Base de regras** | Fontes, proposta pela IA, revisão e aprovação.                                                                                 | Fluxo completo com uma regra real aprovada pelo contador.                            |
| **6 — Motor**          | Simples → MEI → Presumido → Real → reforma.                                                                                    | Casos aprovados passando para cada regime; reprodutibilidade comprovada.             |
| **7 — Comparação**     | A/B/C, indicadores, sensibilidade, regularização separada.                                                                     | Critérios da seção 5.1 cobertos por testes.                                          |
| **8 — Assistente**     | Explicações, perguntas de coleta, resumo, registro e limite de custo.                                                          | A IA nunca apresenta número fora do motor (testado).                                 |
| **9 — Relatórios**     | Resumo e técnico em PDF, identificador, revisão e aprovação.                                                                   | Relatório reproduz exatamente a versão aprovada.                                     |
| **10 — Pré-piloto**    | Auditoria de segurança, teste de restauração de backup, LGPD.                                                                  | Nenhum problema crítico ou alto em aberto.                                           |
| **11 — Piloto**        | Uso real no escritório definido.                                                                                               | Métricas da seção 16 coletadas.                                                      |

---

## 16. Critérios para considerar o MVP pronto

1. Todos os comportamentos da seção 5.1 cobertos por testes automáticos e passando.
2. Isolamento entre escritórios comprovado em banco, arquivos, relatórios e registros de IA.
3. 100% das regras usadas em cálculo com fonte legal, vigência, casos de teste e aprovação registrada.
4. Os casos reais do piloto calculados pelo motor batem com o resultado esperado pelo contador (meta de acerto definida com ele antes dos testes).
5. Todo diagnóstico pode ser reproduzido a partir do snapshot e das versões.
6. Relatório técnico com memória de cálculo, premissas e limitações em todos os casos, inclusive inconclusivos.
7. Auditoria íntegra (cadeia de hash verificável).
8. Teste de restauração de backup aprovado.
9. Visual aprovado, com 3D funcionando no computador e versão simplificada no celular.

**Métricas do piloto:** diagnósticos concluídos, inconclusivos e seus motivos, tempo médio por diagnóstico, correções manuais, erros encontrados na revisão, uso semanal, custo de IA por diagnóstico.

---

## 17. Pendências

| #   | Pendência                                                                                                    | Responsável                         |
| --- | ------------------------------------------------------------------------------------------------------------ | ----------------------------------- |
| P1  | Nome e marca do produto                                                                                      | Você                                |
| P2  | Volume real dos dados abertos de CNPJ e colunas da tabela enxuta (impacta o plano do Supabase)               | Claude, na fase 3                   |
| P3  | Biblioteca de fontes legais oficiais                                                                         | Claude, com conferência do contador |
| P4  | Casos de teste anonimizados do piloto e meta de acerto                                                       | Contador do piloto                  |
| P5  | Biblioteca de PDF que funcione nas Edge Functions                                                            | Claude, na fase 9                   |
| P6  | Limite de custo mensal de IA                                                                                 | Você                                |
| P7  | Avaliação jurídica LGPD (controlador/operador) e contrato com o piloto                                       | Você / jurídico                     |
| P8  | Confirmar no Lovable a conexão com um projeto Supabase próprio em sa-east-1 (em vez do Lovable Cloud padrão) | Você, ao criar o projeto            |

---

## 18. Prompt inicial sugerido para o Lovable

> Copie o texto abaixo no primeiro pedido do projeto. Ele cria **só o visual**, com dados fictícios. A ligação com o banco vem depois.

```text
Crie o front-end de uma plataforma SaaS de inteligência tributária para escritórios de contabilidade. O nome ainda não foi definido: use "[Produto]" como marca provisória, num único lugar fácil de trocar.

FASE ATUAL: somente visual. NÃO ative backend, banco, Lovable Cloud nem login real. Use dados fictícios em arquivos de mock, com nomes e CNPJs claramente inventados.

Stack: React, TypeScript, Tailwind, shadcn/ui. 3D com @react-three/fiber e @react-three/drei. Animações com framer-motion.

Visual: claro, limpo, confiável e futurista. Fundo branco e #F5F9FC, cartões de vidro (branco translúcido com desfoque), verde #10B981 (texto verde em #047857), azul #2563EB, azul céu #38BDF8, gradiente assinatura #10B981 → #38BDF8 → #2563EB. Alerta #F59E0B, erro #DC2626. Títulos em Space Grotesk, interface em Inter com números tabulares. Valores em pt-BR (R$ 1.234,56). Contraste WCAG AA.

3D interativo com temas de contabilidade, finanças, tributos e R$:
- Login: moedas de R$ e documentos de vidro flutuando, reagindo ao mouse.
- Painel: faixa superior com gráfico 3D suave.
- Tela "calculando": cubos de dados se encaixando em três blocos (os regimes).
- Comparação: três pilares de vidro com altura proporcional aos tributos anuais; regime inconclusivo em wireframe, não elegível apagado; os mesmos valores também em tabela.
Regras: 3D carregado sob demanda, versão simplificada no celular, estático quando o sistema pede "reduzir movimento", e nada de 3D pesado em formulários e tabelas. Não usar brasão nem logotipo oficial da Receita Federal ou do governo; use ícones genéricos (documento, carimbo, lupa, balança, cofre, calculadora).

Telas (todas com estados carregando, vazio e erro, e versão celular):
1. Login, 2FA, esqueci a senha, aceitar convite.
2. Painel do escritório: total de empresas, diagnósticos em andamento, aguardando dados, aguardando revisão, atividades recentes.
3. Lista de empresas com busca e filtros.
4. Página da empresa: dados cadastrais com "data de referência", regime atual, estabelecimentos, histórico de diagnósticos.
5. Novo diagnóstico: CNPJ, faturamento declarado dos últimos 12 meses, faturamento não declarado (campo separado, com aviso de que é tratado num cenário de regularização), regime atual.
6. Coleta de dados: barra de progresso, lista de dados confirmados e pendentes, origem de cada dado, motivo de cada pergunta, botão "não tenho essa informação" com o impacto explicado, "salvar e continuar depois", histórico de versões.
7. Calculando (3D).
8. Comparação de regimes: Simples Nacional, Lucro Presumido e Lucro Real lado a lado, cada um com resultado A (melhor regime), B (inconclusivo) ou C (não elegível); MEI em bloco separado; indicadores (tributos mensais e anuais, alíquota efetiva, custo de conformidade, riscos); cenários de sensibilidade (+10%, +20%, +30%, +50%); cenário de regularização em seção separada e destacada.
9. Assistente: painel lateral de conversa dentro do diagnóstico, que cita as fontes.
10. Relatório: resumo executivo e relatório técnico, com identificador, versão, logo do escritório e botões revisar, aprovar, pedir ajustes.
11. Base de regras: lista de regras por tributo e regime, status (proposta, em revisão, aprovada, rejeitada), detalhe com o trecho da lei ao lado dos parâmetros e casos de teste, botões aprovar, pedir ajuste, rejeitar.
12. Configurações: escritório (nome, CNPJ, logo), usuários e papéis (Administrador, Contador responsável, Analista, Somente leitura), perfil, 2FA.
13. Auditoria: lista filtrável de eventos.

Linguagem: português do Brasil, tom profissional. Nunca prometer economia garantida; resultados aparecem como "cenário estimado, sujeito à revisão do contador".
```
