# Evolução do Projeto — Circuito (HelpDesk Comunitário) — Fase 2

Este documento consolida todas as melhorias de banco de dados, API, funcionalidades novas, correções visuais e ajustes de fluxo implementados na Fase 2, explicando **o porquê** e **sob quais circunstâncias** cada decisão foi tomada.

---

## 1. Melhorias em Banco de Dados e Consultas (`Backend` / PostgreSQL / Prisma)

### 1.1 Agregação TF-IDF diretamente no PostgreSQL
- **Circunstância:** Com a base populada com 5.000+ publicações e mais de 176.000 registros em `PostTerm`, buscas por termos comuns de hardware (`placa`, `video`, `ssd`, `memoria`) traziam milhares de linhas `PostTerm` e milhares de IDs de `Post` para ordenar no Node.js.
- **Por quê:** Reduzir tráfego de rede entre banco e API e aproveitar o índice `Term_token_key` / `PostTerm_termId_idx` diretamente no SGBD.
- **Solução:** `postRepository.search()` agora executa uma CTE SQL parametrizada (`$queryRaw`) que calcula `df`, `idf` suavizado e `SUM(tf * idf)`, ordena por relevância, data e ID com `LIMIT` no SQL e hidrata apenas os `limit` vencedores.

### 1.2 Índices compostos para paginação e filtros do feed
- **Circunstância:** A tabela `Post` possuía índices em `[categoryId, status, createdAt]`, `[authorId]` e `[score]`, mas não possuía índices alinhados à ordenação decrescente padrão do feed (`createdAt DESC, id DESC`), filtro por status (`status, createdAt DESC, id DESC`) e popularidade (`score DESC, createdAt DESC, id DESC`).
- **Solução:** Criada a migração `20261127000000_query_performance_indexes` com os três índices compostos em `Post`.

### 1.3 Otimização da agregação de reputação (`memberRepository.statsFor`) e contagem por categoria
- **Circunstância:** `memberRepository.findAll()` executava `groupBy` sobre todas as 5.000+ publicações de volume (`@massa.circuito.example`) antes de descartá-las; além disso, a sidebar não exibia o volume real de cada categoria.
- **Solução:** `findAll()` passou a filtrar `statsFor(members.map((m) => m.id))`, e `categoryRepository` passou a incluir `_count.posts` (`postCount`) via consulta agregada do Prisma em `GET /categories`.

---

## 2. Novas Funcionalidades de Negócio (CRUD completo + Reindexação Transacional)

### 2.1 Edição e exclusão de publicações e respostas pelo próprio autor
- **Circunstância:** Na versão da Nota 1, um membro que cometesse erro de digitação ou precisasse atualizar dados de uma dúvida ou resposta não tinha como editar nem excluir seu conteúdo — apesar de o schema já possuir `updatedAt` e `onDelete: Cascade` nas chaves estrangeiras.
- **Por quê:** Completar o ciclo de vida dos dados mantendo consistência absoluta entre texto exibido, status da dúvida e índice invertido TF-IDF.
- **Solução:**
  - `PATCH /posts/:id` e `DELETE /posts/:id` em `postRoutes` / `postController` / `postUseCases` / `postRepository`: trava a linha com `FOR UPDATE`, valida autoria (`403` para terceiros), atualiza tags (`deleteMany` + `connectOrCreate`) e reindexa os termos na mesma transação; na exclusão, o PostgreSQL remove respostas, votos, tags, salvos, notificações e postings em cascata.
  - `PATCH /posts/:id/replies/:replyId` e `DELETE /posts/:id/replies/:replyId`: se a resposta editada for a solução aceita, o índice TF-IDF do post é recalculado; se a resposta aceita for excluída, o status do post volta automaticamente para `OPEN` e o índice é atualizado na mesma transação.
  - Proxies `Front/server.js` e `Front/api/proxy.js` atualizados para liberar rotas `posts/:id/replies/:replyId`.

---

## 3. Correções de Bugs, UX e Melhorias Visuais (`Front`)

### 3.1 Bug de descarte na busca TF-IDF + Paginação real via API
- **Circunstância:** O front carregava apenas `limit=100` posts no boot e filtrava tudo em memória. Resultados antigos encontrados por `/posts/search` tinham o objeto completo descartado em `app.js` (guardando só o ID), nunca aparecendo na interface.
- **Solução:** Cabeçalho `X-Total-Count` em `GET /posts`, suporte a `?category=` por nome, paginação sob demanda (`limit=20` + botão **"Carregar mais"**) e `mergePosts()` em `Front/src/data.js` incorporando os resultados TF-IDF em ordem de relevância.

### 3.2 Notificações antigas, edição de perfil e melhorias visuais
- **Circunstância:** Cliques em notificações de publicações antigas falhavam silenciosamente; `PATCH /members/me` não tinha tela no front; faltavam feedback visual da taxa de resolução, filtros ativos e contadores de categoria.
- **Solução:**
  - `detail(id)` busca `GET /posts/:id` quando o post não está em memória.
  - Adicionado modal **"Editar perfil"** (`PATCH /members/me`) e carga de posts do autor via `authorId`.
  - Contadores de publicações por categoria na barra lateral.
  - Barra visual de **Taxa de resolução** (`% resolvidos` e total `em aberto`) no painel "Nosso circuito".
  - Barra de **filtros ativos** com chips removíveis em 1 clique, selo `(editado)` nos posts alterados e ações de edição/exclusão de posts e respostas com confirmação inline segura.

---

## 4. Regras da Entrega Final (Checklist da dupla)

1. **Participação dos dois membros no GitHub:** fazer commits distribuídos ao longo da semana por ambos (`Flavia Andrade Ribeiro` e `IchigoArndt`).
2. **Merge obrigatório na `main`:** todas as melhorias e validações devem estar na branch **`main`** antes do envio (o professor avaliará apenas a `main`).
3. **Execução com Docker/PostgreSQL:** validar `docker compose up --build -d --wait`, `npm run test:integration` e `npm run demo` e registrar os resultados em `VALIDACAO.md`.
4. **Envio do e-mail:** **somente no dia da aula de entrega**, a partir do **e-mail institucional** de um dos integrantes, contendo:
   - Nome completo dos dois alunos
   - Nome do projeto (`Circuito — HelpDesk Comunitário`)
   - Fase (`Fase 2`), turma e disciplina
   - Link atualizado do repositório no GitHub (branch `main`)
