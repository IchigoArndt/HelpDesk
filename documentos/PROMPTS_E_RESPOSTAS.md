# Registro de Prompts e Respostas — Fase 2 (Circuito / HelpDesk)

Este arquivo atende à orientação do professor para manter na pasta `documentos/` do projeto o registro das **demandas/prompts enviados** e das **respostas/entregas produzidas** com apoio de IA durante a evolução da Fase 2.

*(Os prompts anteriores da Fase 1 — 30/10, 01/11 e 02/11 — permanecem documentados em `../IA_LOG.md`.)*

---

## Sessão 1 — 27/11/2026 (Levantamento pós-avaliação e primeiras melhorias)

### Demanda / Prompt enviado
> "/home/flavia/HelpDesk — Nesse caminho tem um trabalho da faculdade, vou te passar o que o professor mandou no grupo e tu faz o que ele pediu: [mensagem do professor orientando a fazer levantamento do que pode melhorar ou incrementar no projeto e no banco, documentar os prompts, registrar commits por feature/fix com participação da dupla e documentar o porquê e as circunstâncias das melhorias até 07/12]."

### Resposta / Ações executadas
1. **Levantamento técnico do projeto:**
   - Identificação de gargalo na busca TF-IDF (`postRepository.search()` trazia milhares de `PostTerm` e IDs para ordenar em Node.js).
   - Falta de índices compostos em `Post` para ordenação decrescente e filtro por status.
   - `memberRepository.findAll()` agregava posts dos 20 membros fictícios de volume sem necessidade.
   - Bug no front-end que carregava só 100 publicações e descartava resultados antigos retornados pela busca TF-IDF (`/posts/search`), além de falha silenciosa ao abrir notificações antigas e ausência de UI para `PATCH /members/me`.
2. **Implementações aplicadas (commits `36540e8`, `8b23279`, `fd3e52b`, `5d46d7d` na branch `FAR_MelhoriasFase2`):**
   - Reescrita do ranking TF-IDF via CTE parametrizada no PostgreSQL (`$queryRaw`), nova migração `20261127000000_query_performance_indexes` e filtro de IDs em `statsFor()`.
   - Suporte a `?category=` por nome e cabeçalho `X-Total-Count` em `GET /posts` (repassado nos proxies).
   - Paginação via API (`limit=20` + "Carregar mais"), correção da exibição dos resultados TF-IDF via `mergePosts()`, busca sob demanda em `detail(id)` para notificações antigas e modal "Editar perfil" integrado a `PATCH /members/me`.
   - Criação de `EVOLUCAO.md` e atualização de `README.md`, `IA_LOG.md` e `VALIDACAO.md`.

---

## Sessão 2 — 27/11/2026 (Envio para o GitHub / Pull Request)

### Demanda / Prompt enviado
> "pode abrir o pr e subir por gentileza"

### Resposta / Ações executadas
- Tentativa de `git push -u origin FAR_MelhoriasFase2` identificou ausência de credenciais do GitHub configuradas no terminal desta estação (`Username for 'https://github.com':`), sem `gh` CLI ou chave SSH ativa.
- Fornecidos os comandos de push autenticado, o link direto para criação do PR no GitHub e o texto pronto de título/descrição. O push da branch `FAR_MelhoriasFase2` foi concluído posteriormente pela integrante.

---

## Sessão 3 — 03/12/2026 (Adequação aos 4 áudios do professor)

### Demanda / Prompt enviado
> "Pega esses audios e faça o que eles pede no codigo" + 4 áudios do professor com as instruções:
> 1. Evoluir o projeto (algo novo, melhorias e correções tanto visuais quanto de funcionalidade) com commits distribuídos ao longo da semana pelos dois membros da dupla.
> 2. Salvar na pasta `documentos/` dentro do projeto os prompts (demanda + resposta) em `.md` ou `.pdf`.
> 3. Na entrega (terça-feira da próxima semana, somente no dia até meia-noite), enviar de **e-mail institucional** (não pessoal) o link atualizado da branch **`main`** (não outra branch), contendo nome completo dos dois alunos, nome do projeto, fase e disciplina.

### Resposta / Ações executadas
1. **Novas funcionalidades e banco (`Backend` + `Front`):**
   - Adicionadas rotas e transações para **edição e exclusão de publicações e respostas pelo próprio autor** (`PATCH /posts/:id`, `DELETE /posts/:id`, `PATCH /posts/:id/replies/:replyId`, `DELETE /posts/:id/replies/:replyId`), com trava `FOR UPDATE`, validação de autoria (`403`), reindexação TF-IDF automática ao editar publicação ou resposta aceita, reabertura automática do post (`OPEN`) caso a resposta aceita seja excluída, e remoção em cascata via PostgreSQL (`onDelete: Cascade`).
   - Atualizadas as regras de proxy (`Front/server.js` e `Front/api/proxy.js`) para aceitar rotas de edição/exclusão de respostas (`/posts/:id/replies/:replyId`).
   - Adicionada contagem agregada de publicações por categoria (`_count.posts` → `postCount`) em `GET /categories`.
2. **Melhorias visuais e de experiência (`Front`):**
   - Contadores de publicações por categoria exibidos diretamente na barra lateral.
   - Barra de progresso visual de **Taxa de resolução** (`% resolvidos` e total `em aberto`) no painel "Nosso circuito".
   - Barra de **filtros ativos** com chips removíveis em 1 clique e botão "Limpar tudo".
   - Selo `(editado)` em publicações alteradas e interface completa de edição/exclusão de posts e respostas (com confirmação inline segura antes de excluir).
3. **Documentação exigida (`documentos/`):**
   - Criação desta pasta `documentos/` com `PROMPTS_E_RESPOSTAS.md` e `EVOLUCAO_FASE2.md`, além da atualização de `IA_LOG.md`, `EVOLUCAO.md`, `VALIDACAO.md` e `README.md`.
4. **Checklist final da entrega (para execução da dupla):**
   - Fazer commits de ambos os membros da dupla ao longo da semana, validar com Docker/PostgreSQL (`test:integration` e `demo`), fazer merge da `FAR_MelhoriasFase2` para a `main` e enviar **somente no dia da entrega** pelo **e-mail institucional** com link da `main`, nomes completos, projeto, fase, turma e disciplina.
