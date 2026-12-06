import { categories, filterPosts, mergePosts, setVote, toPost, toReply, relativeTime } from './data.js';
import { registrationView, bindRegistration } from './registration.js';
import { api, ApiError, loadSession, saveSession, updateSessionUser, clearSession, hasSession, setSessionExpiredHandler } from './api.js';

const paths = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M9 3v3m6-3v3m-6 12v3m6-3v3M3 9h3m-3 6h3m12-6h3m-3 6h3"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  arrow: '<path d="m9 5 7 7-7 7"/>',
  up: '<path d="m6 14 6-6 6 6"/>',
  down: '<path d="m6 10 6 6 6-6"/>',
  chat: '<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l-2 2V11.5a9.5 9.5 0 0 1 19 0Z"/>',
  bookmark: '<path d="M6 3h12v18l-6-4-6 4V3Z"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  users: '<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3m1-16a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5v2"/>',
  trophy: '<path d="M7 3h10v6a5 5 0 0 1-10 0V3Zm0 2H3v3a4 4 0 0 0 4 4m10-7h4v3a4 4 0 0 1-4 4m-5 2v7m-5 0h10"/>',
  book: '<path d="M12 5c-3-2-6-2-10-1v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-4-1-7-1-10 1Zm0 0v15"/>',
  bolt: '<path d="m13 2-9 12h7l-1 8 10-13h-8l1-7Z"/>',
  gpu: '<rect x="3" y="5" width="18" height="12" rx="2"/><circle cx="13" cy="11" r="4"/><path d="M6 9h2m-2 4h2m-1 4v3m4-3v3m4-3v3m4-3v3"/>',
  memory: '<rect x="2" y="7" width="20" height="10" rx="1"/><path d="M6 10v4m4-4v4m4-4v4m4-4v4M6 17v3m4-3v3m4-3v3m4-3v3"/>',
  drive: '<rect x="4" y="3" width="16" height="18" rx="3"/><circle cx="12" cy="10" r="4"/><path d="m12 10 5 5M8 18h1m3 0h4"/>',
  wifi: '<path d="M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0m-11 4a6 6 0 0 1 8 0"/><circle cx="12" cy="20" r="1"/>',
  mouse: '<rect x="6" y="2" width="12" height="20" rx="6"/><path d="M12 2v7M6 10h12"/>',
  box: '<path d="m12 2 9 5v10l-9 5-9-5V7l9-5ZM3 7l9 5 9-5m-9 5v10"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8" cy="8" r="1.5"/><path d="m3 17 5-5 4 4 4-6 5 7"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  logout: '<path d="M9 3H4v18h5m5-14 5 5-5 5m-6-5h13"/>',
  fan: '<circle cx="12" cy="12" r="2"/><path d="M10 10C2 8 4 2 9 3c3 0 3 4 3 7m2 0c2-8 8-6 7-1 0 3-4 3-7 3m0 2c8 2 6 8 1 7-3 0-3-4-3-7m-2 0c-2 8-8 6-7 1 0-3 4-3 7-3"/>'
};
const icon = (name, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.cpu}</svg>`;
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rich = value => escape(value).replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>').replace(/`([^`\n]+)`/g, '<code>$1</code>').replace(/\n/g, '<br>');
try { localStorage.removeItem('circuito-v1'); } catch { /* dados locais antigos da versão demonstrativa */ }
const FEED_PAGE_SIZE = 20;
const PROFILE_LEVELS = ['Estou começando', 'Entusiasta de hardware', 'Trabalho com tecnologia'];
const PROFILE_INTERESTS = ['Placas de vídeo', 'Processadores', 'Memória RAM', 'Armazenamento', 'Redes', 'Periféricos'];
const session = loadSession();
// Os dados da comunidade vêm da API; no navegador ficam só o token e o perfil da sessão.
const state = {
  posts: [], totalPosts: 0, articles: [], members: [], stats: null, notifications: [],
  categoryCounts: new Map(), searchIds: new Set(), searchHits: [], searchRank: new Map(), profilePosts: new Map(),
  user: session?.user || null, loading: true, loadingFeed: false, loadingMore: false, loadError: '',
  page: 'feed', category: categories[0][0], status: 'all', query: '', sort: 'recent', unread: false,
  editingReplyId: null, confirmDeletePostId: null, confirmDeleteReplyId: null
};
let searchTimer; let searchSeq = 0; let feedSeq = 0; const viewed = new Set();
const pages = new Set(['feed', 'mine', 'saved', 'members', 'articles', 'profile', 'register']);
const initialPage = location.hash.slice(1);
if (pages.has(initialPage)) state.page = initialPage;
const app = document.querySelector('#app');
const modal = document.querySelector('#modal');
let returnFocus;
let toastTimer;
function toast(message) { const el = document.querySelector('#toast'); el.textContent = message; el.classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('visible'), 4000); }
function startSession(token, user) {
  state.user = user;
  if (!saveSession(token, user)) toast('Armazenamento indisponível. Você continuará conectado apenas nesta sessão.');
}
function failure(error, fallback = 'Algo deu errado. Tente novamente.') { return error instanceof ApiError ? error.message : fallback; }
function currentFeedParams(offset = 0) {
  const params = { status: state.status, sort: state.sort, limit: FEED_PAGE_SIZE, offset };
  if (state.category !== categories[0][0]) params.category = state.category;
  if (state.page === 'mine') {
    if (!state.user) return null;
    params.authorId = state.user.id;
  } else if (state.page === 'saved') {
    if (!state.user) return null;
    params.saved = 'me';
  }
  return params;
}
async function loadFeed({ append = false, silent = false } = {}) {
  const params = currentFeedParams(append ? state.posts.length : 0);
  const seq = ++feedSeq;
  if (!params) {
    state.posts = []; state.totalPosts = 0; state.loadingFeed = false; state.loadingMore = false;
    if (!silent) render();
    return;
  }
  if (append) state.loadingMore = true;
  else if (!silent) state.loadingFeed = true;
  if (!silent) {
    const list = document.querySelector('#posts');
    if (list && !append) list.innerHTML = postsContent();
    else if (append) render();
  }
  try {
    const { items, total } = await api.postsPage(params);
    if (seq !== feedSeq) return;
    const mapped = items.map(toPost);
    state.posts = append ? mergePosts(state.posts, mapped) : mapped;
    state.totalPosts = total;
  } catch (error) {
    if (seq !== feedSeq) return;
    if (silent) throw error;
    toast(failure(error, 'Não foi possível carregar as publicações.'));
  } finally {
    if (seq === feedSeq) {
      state.loadingFeed = false;
      state.loadingMore = false;
      if (!silent) {
        const list = document.querySelector('#posts');
        if (list) list.innerHTML = postsContent();
        else render();
      }
    }
  }
}
function setCategoryCounts(cats = []) {
  state.categoryCounts = new Map(cats.map(cat => [cat.name, cat.postCount ?? 0]));
}
async function refreshPosts() {
  const [, articles, members, stats, cats] = await Promise.all([
    loadFeed({ silent: true }), api.articles(), api.members(), api.stats(), api.categories().catch(() => [])
  ]);
  state.articles = articles; state.members = members; state.stats = stats; setCategoryCounts(cats);
}
async function refreshNotifications() {
  if (!hasSession()) { state.notifications = []; state.unread = false; return; }
  try { const { unread, items } = await api.notifications(); state.notifications = items; state.unread = unread > 0; } catch { /* notificações são opcionais */ }
}
// Carrega a comunidade; usada na abertura, ao entrar/sair e após erro de rede.
async function bootstrap() {
  state.loading = true; state.loadError = ''; render();
  try {
    if (hasSession()) {
      try { state.user = await api.me(); updateSessionUser(state.user); }
      catch (error) { if (!(error instanceof ApiError && error.status === 401)) throw error; state.user = null; }
    }
    await refreshPosts();
    await refreshNotifications();
  } catch (error) { state.loadError = failure(error, 'Não foi possível carregar a comunidade.'); }
  state.loading = false; render();
}
setSessionExpiredHandler(() => { state.user = null; state.notifications = []; state.unread = false; toast('Sua sessão expirou. Entre novamente.'); });
const avatar = (name, color = 'mint', large = false) => `<span class="avatar ${color} ${large ? 'large' : ''}" aria-hidden="true">${escape(name.split(' ').map(x => x[0]).slice(0, 2).join(''))}</span>`;
const navItem = (page, label, glyph, extra = '') => `<button class="nav-item ${state.page === page ? 'active' : ''}" data-page="${page}" ${state.page === page ? 'aria-current="page"' : ''}>${icon(glyph)}<span>${label}</span>${extra}</button>`;

function render() {
  if (location.hash !== '#' + state.page) history.pushState(null, '', '#' + state.page);
  document.title = state.page === 'register' ? 'Crie seu perfil — Circuito' : 'Circuito — Comunidade de hardware';
  if (state.page === 'register') {
    app.innerHTML = registrationView({ icon, escape, user: state.user });
    bindRegistration(async data => {
      try {
        const { member, token } = await api.register({ name: data.name, email: data.email, level: data.level || null, interests: data.interests });
        startSession(token, member);
      } catch (error) {
        if (error.status === 409) toast('Este e-mail já tem um perfil. Use "Entrar" para acessar.');
        else toast(failure(error, 'Não foi possível criar o perfil.'));
        return false;
      }
      state.page = 'profile';
      await refreshNotifications();
      render();
      window.scrollTo(0, 0);
      document.querySelector('#main')?.focus({ preventScroll: true });
      toast('Perfil criado! Seu conhecimento já faz parte do Circuito.');
      return true;
    });
    return;
  }
  app.innerHTML = `<aside class="sidebar" id="sidebar" aria-label="Navegação principal">
    <a href="#feed" class="brand" aria-label="Circuito, início"><span class="brand-mark">${icon('cpu')}</span>circuito<span class="brand-dot">.</span></a>
    <div class="workspace-label">COMUNIDADE DE HARDWARE</div>
    <nav>${navItem('feed', 'Feed da comunidade', 'grid')}${navItem('mine', 'Minhas publicações', 'chat')}${navItem('saved', 'Itens salvos', 'bookmark')}${navItem('members', 'Membros', 'users')}${navItem('articles', 'Base de conhecimento', 'book')}</nav>
    <div class="sidebar-label">EXPLORE POR CATEGORIA</div>
    <nav class="category-nav">${categories.slice(1).map(([label, glyph]) => {
      const count = state.categoryCounts.get(label);
      const badge = count !== undefined ? `<span class="category-count">${count.toLocaleString('pt-BR')}</span>` : '<span class="category-dot"></span>';
      return `<button class="nav-item ${state.category === label ? 'selected' : ''}" data-category="${label}">${icon(glyph)}<span>${label}</span>${badge}</button>`;
    }).join('')}</nav>
    <div class="sidebar-invite"><span class="invite-icon">${icon('bolt')}</span><strong>Conhecimento que conecta.</strong><p>Uma boa resposta pode transformar o dia de alguém.</p><button data-action="new">Compartilhe o que sabe ${icon('arrow')}</button></div>
    <div class="sidebar-bottom"><span class="online-dot"></span> Feito para quem resolve.</div>
  </aside>
  <div class="main-shell"><header class="topbar"><button class="icon-button mobile-menu" data-action="menu" aria-label="Abrir navegação" aria-expanded="false">${icon('menu')}</button><span class="breadcrumb">Comunidade <span>/</span> <strong>${pageTitle()}</strong></span><div class="header-actions"><span class="demo-label">Acesso sem senha</span><button class="icon-button notification-button" data-action="notifications" aria-label="Notificações${state.unread ? ', novas notificações' : ''}">${icon('bell')}${state.unread ? '<i></i>' : ''}</button><span class="header-divider"></span><button class="user-button" data-action="profile" aria-label="Abrir meu perfil ou entrar na comunidade">${avatar(state.user?.name || 'Visitante')}<span>${escape(state.user?.name || 'Visitante')}<small>${state.user ? 'Meu perfil' : 'Entrar na comunidade'}</small></span>${icon('down')}</button></div></header>
    <main id="main" tabindex="-1"><div class="page-heading"><div><div class="eyebrow">JUNTOS, A GENTE RESOLVE</div><h1>${pageTitle()}</h1><p>${state.page === 'feed' ? 'Conecte ideias. Compartilhe soluções. Evolua seu hardware.' : pageDescription()}</p></div><button class="button primary" data-action="new">${icon('plus')} Nova publicação</button></div>
    ${state.page === 'feed' ? hero() : ''}
    <div class="content-grid"><section class="feed-column" aria-label="${pageTitle()}">${mainContent()}</section>${rightRail()}</div>
    <footer class="page-footer"><span>© ${new Date().getFullYear()} Circuito · Conhecimento compartilhado, problemas resolvidos.</span><button data-action="about">Sobre a comunidade</button></footer></main></div>`;
  bindFeed();
}
window.addEventListener('hashchange', () => {
  const page = location.hash.slice(1);
  if (pages.has(page)) { state.page = page; modal.close(); render(); }
});
function pageTitle() { return ({ feed: 'Feed da comunidade', mine: 'Minhas publicações', saved: 'Itens salvos', members: 'Nossa comunidade', articles: 'Base de conhecimento', profile: 'Meu perfil' })[state.page] || 'Feed da comunidade'; }
function pageDescription() { return ({ mine: 'Suas dúvidas, descobertas e soluções em um só lugar.', saved: 'Aquele conhecimento que vale guardar para depois.', members: 'Pessoas que fazem o conhecimento circular.', articles: 'Guias práticos para entender, cuidar e evoluir seu setup.', profile: 'Cada contribuição faz a comunidade ir mais longe.' })[state.page]; }
function hero() { return `<section class="hero"><div class="hero-copy"><span class="hero-tag"><span></span> SEU PRÓXIMO INSIGHT ESTÁ AQUI</span><h2>Todo problema tem uma solução.<br>Vamos encontrar a sua?</h2><p>Da primeira montagem ao diagnóstico mais complexo,<br>tem uma comunidade inteira com você.</p><button data-action="new">Faça sua pergunta ${icon('arrow')}</button></div><div class="circuit-art" aria-hidden="true"><span class="circuit-line line-one"></span><span class="circuit-line line-two"></span><span class="circuit-line line-three"></span><div class="chip-outline"><div class="chip">${icon('cpu')}<span>CONNECT. SOLVE. EVOLVE.</span></div></div><span class="art-node node-one">${icon('bolt')}</span><span class="art-node node-two">${icon('chat')}</span><span class="art-node node-three">${icon('check')}</span></div></section>`; }
function postCard(p) { const totalReplies = p.replyCount ?? p.replies.length; return `<article class="post-card"><div class="post-author">${avatar(p.author, p.color)}<div><button class="author-name" data-author="${escape(p.author)}">${escape(p.author)}</button><div class="author-meta">${escape(p.role)} <span>·</span> ${escape(p.time)}${p.edited ? ' <span class="edited-tag">(editado)</span>' : ''}</div></div><span class="status ${p.status === 'resolved' ? 'resolved' : ''}">${p.status === 'resolved' ? icon('check') + ' Resolvido' : '<span class="status-dot"></span> Em aberto'}</span></div><button class="post-title" data-post="${p.id}"><h2>${escape(p.title)}</h2></button><p class="post-excerpt">${escape(p.description.replace(/\*\*/g, ''))}</p>${p.image ? `<button class="post-image-button" data-post="${p.id}"><img class="post-image" src="${safeImage(p.image)}" alt="Componente de hardware anexado por ${escape(p.author)}" loading="lazy"></button>` : (p.hasImage ? `<button class="post-image-badge" data-post="${p.id}">${icon('image')} Imagem anexada · ver na publicação</button>` : '')}<div class="post-tags"><button class="tag category-tag" data-category="${escape(p.category)}">${icon(categories.find(c => c[0] === p.category)?.[1])}${escape(p.category)}</button>${p.tags.map(t => `<span class="tag">${escape(t)}</span>`).join('')}</div><div class="post-footer"><div class="engagement"><div class="vote-group"><button class="${p.myVote === 1 ? 'voted' : ''}" data-vote="${p.id}" data-direction="1" aria-label="Votar positivamente" aria-pressed="${p.myVote === 1}">${icon('up')}</button><strong>${p.votes}</strong><button class="${p.myVote === -1 ? 'voted' : ''}" data-vote="${p.id}" data-direction="-1" aria-label="Votar negativamente" aria-pressed="${p.myVote === -1}">${icon('down')}</button></div><button class="reply-link" data-post="${p.id}">${icon('chat')} ${totalReplies} <span>${totalReplies === 1 ? 'resposta' : 'respostas'}</span></button><span class="views">${icon('eye')} ${p.views}</span></div><button class="save-button ${p.saved ? 'saved' : ''}" data-save="${p.id}" aria-label="${p.saved ? 'Remover dos salvos' : 'Salvar publicação'}" aria-pressed="${!!p.saved}">${icon('bookmark')}</button></div></article>`; }
function safeImage(image) { return /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(image) ? image : ''; }
function mainContent() {
  if (state.loading) return `<div class="empty-state" role="status">${icon('cpu')}<h2>Conectando ao circuito...</h2><p>Buscando as conversas da comunidade.</p></div>`;
  if (state.loadError) return `<div class="empty-state" role="alert">${icon('close')}<h2>Não foi possível carregar</h2><p>${escape(state.loadError)}</p><button class="button secondary" data-action="retry">Tentar novamente</button></div>`;
  if (state.page === 'members') return `<div class="section-heading"><h2>Quem faz acontecer</h2><span>${state.members.length} ${state.members.length === 1 ? 'membro' : 'membros'}</span></div><div class="member-grid">${state.members.slice(0, 60).map(m => `<button class="member-card" data-author="${escape(m.name)}">${avatar(m.name, m.color, true)}<h2>${escape(m.name)}</h2><span>${escape(m.role)}</span><p>${m.stats.reputation.toLocaleString('pt-BR')} pontos de reputação</p><span class="member-badge">${icon('trophy')} ${m.stats.accepted ? 'Mestre do hardware' : m.stats.replies ? 'Sempre por perto' : 'Novo no circuito'}</span></button>`).join('')}</div>`;
  if (state.page === 'articles') return `<div class="article-list">${state.articles.map((a, i) => `<button class="knowledge-card" data-article="${i}"><span class="knowledge-icon">${icon(a.icon)}</span><span class="eyebrow">${escape(a.label)}</span><h2>${escape(a.title)}</h2><p>${escape(a.body)}</p><span class="text-link">Ler guia completo ${icon('arrow')}</span></button>`).join('')}</div>`;
  if (state.page === 'profile') return profileContent(state.user?.name || 'Visitante');
  return `<div class="composer"><span>${avatar(state.user?.name || 'Você')}</span><button data-action="new">Qual é o desafio do seu hardware hoje?</button><button class="icon-button" data-action="new" aria-label="Criar publicação com imagem">${icon('image')}</button></div><div class="feed-toolbar"><div class="feed-tabs" role="group" aria-label="Status das publicações">${[['all', 'Todas'], ['open', 'Em aberto'], ['resolved', 'Resolvidas'], ['unanswered', 'Sem resposta']].map(([key, label]) => `<button class="${state.status === key ? 'active' : ''}" data-status="${key}" aria-pressed="${state.status === key}">${label}</button>`).join('')}</div><label class="sort-control"><span class="sr-only">Ordenar publicações</span><select id="sort"><option value="recent" ${state.sort === 'recent' ? 'selected' : ''}>Mais recentes</option><option value="popular" ${state.sort === 'popular' ? 'selected' : ''}>Mais votadas</option></select></label></div><div class="filter-row"><label class="search-field">${icon('search')}<input id="search" type="search" placeholder="Buscar dúvidas, peças ou soluções..." aria-label="Buscar publicações" value="${escape(state.query)}"></label><label class="category-select"><span class="sr-only">Filtrar por categoria</span><select id="category">${categories.map(([name]) => `<option ${state.category === name ? 'selected' : ''}>${name}</option>`).join('')}</select></label></div><div id="posts" aria-live="polite">${postsContent()}</div>`;
}
function activeFiltersBar() {
  const statusLabels = { open: 'Em aberto', resolved: 'Resolvidas', unanswered: 'Sem resposta' };
  const chips = [];
  if (state.category !== categories[0][0]) chips.push(`<button class="filter-chip" data-clear-filter="category">Categoria: ${escape(state.category)} ${icon('close')}</button>`);
  if (state.status !== 'all') chips.push(`<button class="filter-chip" data-clear-filter="status">Status: ${statusLabels[state.status] || state.status} ${icon('close')}</button>`);
  if (state.sort !== 'recent') chips.push(`<button class="filter-chip" data-clear-filter="sort">Ordem: Mais votadas ${icon('close')}</button>`);
  if (state.query.trim()) chips.push(`<button class="filter-chip" data-clear-filter="query">Busca: "${escape(state.query.trim())}" ${icon('close')}</button>`);
  if (!chips.length) return '';
  return `<div class="active-filters" aria-label="Filtros ativos">${chips.join('')}<button class="filter-clear-all" data-action="clear">Limpar tudo</button></div>`;
}
function postsContent() {
  if ((state.page === 'mine' || state.page === 'saved') && !state.user) {
    const isSaved = state.page === 'saved';
    return `<div class="empty-state">${icon(isSaved ? 'bookmark' : 'chat')}<h2>${isSaved ? 'Entre para ver seus itens salvos' : 'Entre para ver suas publicações'}</h2><p>${isSaved ? 'Salve perguntas e soluções úteis no seu perfil para consultar quando precisar.' : 'Conecte seu perfil com seu e-mail para acompanhar suas conversas na comunidade.'}</p><button class="button primary" data-auth="login">Entrar na comunidade</button></div>`;
  }
  if (state.loadingFeed) return `<div class="empty-state" role="status">${icon('cpu')}<h2>Buscando publicações...</h2><p>Consultando o banco de dados da comunidade.</p></div>`;
  const trimmed = state.query.trim();
  const hasTfidf = trimmed.length >= 3 && state.searchHits.length > 0;
  const pool = hasTfidf ? mergePosts(state.posts, state.searchHits) : state.posts;
  const posts = filterPosts(pool, { ...state, user: state.user?.name, userId: state.user?.id, extraIds: state.searchIds });
  if (hasTfidf) {
    posts.sort((a, b) => (state.searchRank.get(a.id) ?? Number.MAX_SAFE_INTEGER) - (state.searchRank.get(b.id) ?? Number.MAX_SAFE_INTEGER));
  }
  const countLabel = !trimmed && state.totalPosts > posts.length
    ? `Exibindo ${posts.length.toLocaleString('pt-BR')} de ${state.totalPosts.toLocaleString('pt-BR')} publicações`
    : `${posts.length} ${posts.length === 1 ? 'publicação' : 'publicações'}${hasTfidf ? ' · busca TF-IDF' : ''}`;
  const remaining = Math.max(0, state.totalPosts - state.posts.length);
  const loadMore = !trimmed && remaining > 0
    ? `<div class="load-more-wrap"><button class="button secondary" data-action="load-more" ${state.loadingMore ? 'disabled' : ''}>${state.loadingMore ? 'Carregando...' : `Carregar mais (${remaining.toLocaleString('pt-BR')} restantes)`}</button></div>`
    : '';
  return `${activeFiltersBar()}<div class="results-heading"><span>${state.category === categories[0][0] ? 'Conversas que conectam' : escape(state.category)}</span><span>${countLabel}</span></div>${posts.length ? posts.map(postCard).join('') + loadMore : `<div class="empty-state">${icon('search')}<h2>${state.page === 'saved' ? 'Seu próximo aprendizado fica aqui' : 'Nenhuma publicação por aqui'}</h2><p>${state.page === 'saved' ? 'Toque no marcador de uma publicação para guardá-la.' : 'Experimente outros filtros ou comece uma nova conversa.'}</p><button class="button secondary" data-action="${state.page === 'saved' ? 'feed' : 'clear'}">${state.page === 'saved' ? 'Explorar a comunidade' : 'Limpar filtros'}</button></div>`}`;
}
function rightRail() {
  const totalCount = state.stats?.posts ?? state.posts.length;
  const resolvedCount = state.stats?.resolved ?? state.posts.filter(p => p.status === 'resolved').length;
  const openCount = Math.max(0, totalCount - resolvedCount);
  const resolutionRate = totalCount > 0 ? Math.round((resolvedCount / totalCount) * 100) : 0;
  return `<aside class="right-rail" aria-label="Destaques da comunidade"><section class="rail-card community-card"><div class="rail-heading"><h2>${icon('users')} Nosso circuito</h2><span class="live-pill"><i></i> Online</span></div><p>Gente que compartilha. Hardware que evolui.</p><div class="community-stats"><div><strong>${totalCount.toLocaleString('pt-BR')}</strong><span>publicações</span></div><div><strong>${resolvedCount.toLocaleString('pt-BR')}</strong><span>resolvidas</span></div><div><strong>${state.stats?.members ?? state.members.length}</strong><span>membros</span></div></div><div class="resolution-meter"><div class="resolution-meta"><span>Taxa de resolução</span><strong>${resolutionRate}% · ${openCount.toLocaleString('pt-BR')} em aberto</strong></div><div class="resolution-track" role="progressbar" aria-valuenow="${resolutionRate}" aria-valuemin="0" aria-valuemax="100" aria-label="Taxa de resolução da comunidade"><span style="width:${resolutionRate}%"></span></div></div><div class="community-note"><span class="online-dot"></span> Explore as conversas da comunidade</div></section><section class="rail-card"><div class="rail-heading"><h2>${icon('bolt')} Em alta por aqui</h2></div><div class="trending">${[['01', 'Montando meu primeiro PC', 'Processadores'], ['02', 'De olho nas temperaturas', 'Placa de vídeo'], ['03', 'Mais velocidade, menos espera', 'Armazenamento']].map(([n, title, category]) => `<button data-category="${category}"><span>${n}</span><div><strong>${title}</strong><small>${category}</small></div>${icon('arrow')}</button>`).join('')}</div></section><section class="rail-card"><div class="rail-heading"><h2>${icon('trophy')} Quem faz a diferença</h2><span class="tiny-label">DESTAQUES</span></div>${state.members.slice(0, 3).map((m, i) => `<button class="leader-row" data-author="${escape(m.name)}"><span class="rank">${i + 1}</span>${avatar(m.name, m.color)}<span><strong>${escape(m.name)}</strong><small>${m.stats.reputation.toLocaleString('pt-BR')} pontos</small></span>${i === 0 ? '<span class="gold">' + icon('trophy') + '</span>' : ''}</button>`).join('')}<button class="rail-link" data-page="members">Conheça a comunidade ${icon('arrow')}</button></section><section class="tip-card"><div class="tip-art">${icon('fan')}<span>DICA DO CIRCUITO</span></div><div class="tip-content"><h2>Seu setup está<br>respirando bem?</h2><p>Pequenos ajustes no airflow fazem uma grande diferença.</p><button data-article="0">Confira o guia ${icon('arrow')}</button></div></section><div class="rail-bottom">Um espaço para aprender e ajudar.<br><span>Respeito é parte do nosso circuito.</span></div></aside>`;
}
function bindFeed() {
  document.querySelector('#search')?.addEventListener('input', e => {
    state.query = e.target.value; state.searchIds = new Set(); state.searchHits = []; state.searchRank = new Map();
    document.querySelector('#posts').innerHTML = postsContent();
    clearTimeout(searchTimer);
    const query = state.query.trim();
    if (query.length < 3) return;
    // Complementa o filtro local com o ranking TF-IDF da API (inclui publicações antigas e o texto da solução aceita).
    const seq = ++searchSeq;
    searchTimer = setTimeout(async () => {
      try {
        const hits = await api.search(query, 20);
        if (seq !== searchSeq || state.query.trim() !== query) return;
        const mapped = hits.map(hit => toPost(hit.post));
        state.searchHits = mapped;
        state.searchIds = new Set(mapped.map(post => post.id));
        state.searchRank = new Map(mapped.map((post, index) => [post.id, index]));
        const list = document.querySelector('#posts'); if (list) list.innerHTML = postsContent();
      } catch { /* a busca local continua funcionando */ }
    }, 300);
  });
  document.querySelector('#sort')?.addEventListener('change', e => { state.sort = e.target.value; loadFeed(); });
  document.querySelector('#category')?.addEventListener('change', e => { state.category = e.target.value; render(); loadFeed(); });
}
function showModal(content) { returnFocus = document.activeElement; modal.innerHTML = `<button class="modal-close icon-button" data-action="close" aria-label="Fechar janela">${icon('close')}</button>${content}`; if (!modal.open) modal.showModal(); }
modal.addEventListener('close', () => { if (returnFocus?.isConnected) returnFocus.focus(); });
modal.addEventListener('click', e => { if (e.target === modal) { const bounds = modal.getBoundingClientRect(); if (e.clientX < bounds.left || e.clientX > bounds.right || e.clientY < bounds.top || e.clientY > bounds.bottom) modal.close(); } });
function auth(mode = 'login') {
  if (mode === 'register') {
    modal.close();
    state.page = 'register';
    render();
    window.scrollTo(0, 0);
    document.querySelector('#main')?.focus({ preventScroll: true });
    return;
  }
  showModal(`<div class="modal-eyebrow">BEM-VINDO AO CIRCUITO</div><h2 id="modal-title">Bom ter você por aqui.</h2><p class="muted">Entre com o e-mail do seu perfil. Esta versão não usa senha: não cadastre dados sensíveis.</p><form id="auth-form" class="form-stack"><label>E-mail<input type="email" name="email" autocomplete="email" placeholder="voce@exemplo.com" required maxlength="120"></label><p id="auth-error" class="form-error" role="alert"></p><button class="button primary" type="submit">Entrar ${icon('arrow')}</button></form><button class="auth-switch" data-auth="register">Primeira vez aqui? Crie seu perfil</button>`);
  document.querySelector('#auth-form').onsubmit = async e => {
    e.preventDefault(); const form = e.target; const button = form.querySelector('button[type=submit]'); button.disabled = true;
    try {
      const { member, token } = await api.login(new FormData(form).get('email').trim());
      startSession(token, member); await refreshNotifications(); await refreshPosts();
      modal.close(); render(); toast(`Bem-vindo de volta, ${member.name}!`);
    } catch (error) { document.querySelector('#auth-error').textContent = failure(error, 'Não foi possível entrar.'); button.disabled = false; }
  };
}
function requireUser() { if (state.user) return true; auth(); return false; }
function postFormHtml({ eyebrow, title, submitLabel, initial = {} }) {
  const selectedCategory = initial.category || (state.category !== categories[0][0] ? state.category : categories[1][0]);
  return `<div class="modal-eyebrow">${eyebrow}</div><h2 id="modal-title">${title}</h2><p class="muted">Conte os detalhes. A comunidade ajuda a conectar as peças.</p><form class="form-stack" id="post-form"><label>Título da publicação<input name="title" placeholder="Ex.: Meu computador liga, mas não dá vídeo" required minlength="10" maxlength="160" value="${escape(initial.title || '')}"></label><label>Categoria<select name="category">${categories.slice(1).map(([name]) => `<option ${selectedCategory === name ? 'selected' : ''}>${name}</option>`).join('')}</select></label><label for="post-description">Descreva seu problema ou compartilhe uma solução<span class="editor-toolbar"><button type="button" data-format="bold" aria-label="Inserir texto em negrito"><strong>B</strong></button><button type="button" data-format="code" aria-label="Inserir código">&lt;/&gt;</button><span>**negrito** e &#96;código&#96;</span></span><textarea id="post-description" aria-label="Descreva seu problema ou compartilhe uma solução" name="description" rows="6" placeholder="Inclua seu setup, o que aconteceu e o que você já tentou..." required minlength="20" maxlength="10000">${escape(initial.description || '')}</textarea></label><label>Tags <span class="muted">(separadas por vírgula, até 4)</span><input name="tags" placeholder="Ex.: BIOS, RTX 4060, Windows" maxlength="120" value="${escape((initial.tags || []).join(', '))}"></label><label class="upload-label">${icon('image')} Adicionar foto do hardware <small>PNG, JPG, WebP ou GIF · até 2 MB</small><input type="file" name="image" accept="image/png,image/jpeg,image/webp,image/gif"></label><div id="image-preview"></div><p id="form-error" class="form-error" role="alert"></p><div class="form-footer"><span>Visível para toda a comunidade</span><button type="submit" class="button primary">${submitLabel} ${icon('arrow')}</button></div></form>`;
}
function bindPostImageInput(initialImage = '') {
  let attachment = initialImage; let reading = false;
  const renderPreview = () => {
    const box = document.querySelector('#image-preview');
    if (!modal.open || !box) return;
    box.innerHTML = attachment ? `<img src="${safeImage(attachment)}" alt="Prévia do anexo"><button type="button" id="remove-image">Remover imagem</button>` : '';
    document.querySelector('#remove-image')?.addEventListener('click', () => { attachment = ''; document.querySelector('[name=image]').value = ''; renderPreview(); });
  };
  renderPreview();
  document.querySelector('[name=image]').onchange = async e => {
    const file = e.target.files[0]; attachment = ''; renderPreview(); document.querySelector('#form-error').textContent = '';
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type) || file.size > 2 * 1024 * 1024) { e.target.value = ''; document.querySelector('#form-error').textContent = 'Escolha uma imagem PNG, JPG, WebP ou GIF com até 2 MB.'; return; }
    reading = true;
    try { attachment = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file); }); renderPreview(); }
    catch { document.querySelector('#form-error').textContent = 'Não foi possível ler a imagem. Tente outro arquivo.'; } finally { reading = false; }
  };
  return () => ({ attachment, reading });
}
function newPost() {
  if (!requireUser()) return;
  showModal(postFormHtml({ eyebrow: 'CONHECIMENTO COMEÇA COM UMA PERGUNTA', title: 'O que está acontecendo?', submitLabel: 'Publicar' }));
  const getAttachment = bindPostImageInput('');
  document.querySelector('#post-form').onsubmit = async e => {
    e.preventDefault(); const { attachment, reading } = getAttachment();
    if (reading) { document.querySelector('#form-error').textContent = 'Aguarde a imagem terminar de carregar.'; return; }
    const data = new FormData(e.target);
    if (data.get('title').trim().length < 10 || data.get('description').trim().length < 20) { document.querySelector('#form-error').textContent = 'Escreva pelo menos 10 caracteres no título e 20 na descrição.'; return; }
    const submitButton = e.target.querySelector('button[type=submit]'); submitButton.disabled = true;
    try {
      const created = await api.createPost({ title: data.get('title').trim(), description: data.get('description').trim(), category: data.get('category'), tags: data.get('tags').split(',').map(t => t.trim()).filter(Boolean).slice(0, 4), image: attachment || null });
      const mapped = toPost(created);
      state.profilePosts.delete(mapped.author);
      state.page = 'feed'; state.category = categories[0][0]; state.status = 'all'; state.query = ''; state.searchIds = new Set(); state.searchHits = []; state.searchRank = new Map();
      modal.close(); render(); await Promise.all([loadFeed(), refreshMembers()]);
    } catch (error) { document.querySelector('#form-error').textContent = failure(error, 'Não foi possível publicar.'); submitButton.disabled = false; return; }
    toast('Publicação criada. Vamos conectar soluções!');
  };
}
function editPostModal(p) {
  if (!requireUser() || !p || state.user.id !== p.authorId) return;
  showModal(postFormHtml({ eyebrow: 'ATUALIZAR PUBLICAÇÃO', title: 'Editar publicação', submitLabel: 'Salvar alterações', initial: p }));
  const getAttachment = bindPostImageInput(p.image || '');
  document.querySelector('#post-form').onsubmit = async e => {
    e.preventDefault(); const { attachment, reading } = getAttachment();
    if (reading) { document.querySelector('#form-error').textContent = 'Aguarde a imagem terminar de carregar.'; return; }
    const data = new FormData(e.target);
    if (data.get('title').trim().length < 10 || data.get('description').trim().length < 20) { document.querySelector('#form-error').textContent = 'Escreva pelo menos 10 caracteres no título e 20 na descrição.'; return; }
    const submitButton = e.target.querySelector('button[type=submit]'); submitButton.disabled = true;
    try {
      const updated = toPost(await api.updatePost(p.id, { title: data.get('title').trim(), description: data.get('description').trim(), category: data.get('category'), tags: data.get('tags').split(',').map(t => t.trim()).filter(Boolean).slice(0, 4), image: attachment || null }));
      Object.assign(p, updated);
      state.profilePosts.delete(p.author);
      await refreshMembers();
      render(); detail(p.id);
      toast('Publicação atualizada!');
    } catch (error) { document.querySelector('#form-error').textContent = failure(error, 'Não foi possível atualizar a publicação.'); submitButton.disabled = false; }
  };
}
const byId = id => state.posts.find(p => String(p.id) === String(id)) || state.searchHits.find(p => String(p.id) === String(id));
async function detail(id, { preserveEdits = false } = {}) {
  if (!preserveEdits) { state.editingReplyId = null; state.confirmDeletePostId = null; state.confirmDeleteReplyId = null; }
  let p = byId(id);
  if (!p || !p.hasDetail) {
    showModal(`<div class="modal-eyebrow">CIRCUITO</div><h2 id="modal-title">Carregando conversa...</h2><p class="muted" role="status">Buscando detalhes da publicação.</p>`);
    try {
      const full = toPost(await api.post(id));
      if (p) {
        Object.assign(p, full);
      } else {
        p = full;
        state.posts = mergePosts(state.posts, [p]);
      }
      viewed.add(p.id);
    } catch (error) {
      modal.close();
      toast(failure(error, 'Não foi possível abrir esta publicação.'));
      return;
    }
    if (!modal.open) return;
  } else if (!viewed.has(p.id)) {
    viewed.add(p.id);
    api.post(p.id).then(fresh => { p.views = fresh.views; }).catch(() => viewed.delete(p.id));
  }
  const isOwner = state.user && state.user.id === p.authorId;
  const ownerBar = isOwner ? `<div class="owner-actions">${state.confirmDeletePostId === p.id
    ? `<span class="confirm-label">Excluir esta publicação e todas as respostas?</span><button class="text-action danger" data-confirm-delete-post="${p.id}">Confirmar exclusão</button><button class="text-action" data-cancel-delete-post="${p.id}">Cancelar</button>`
    : `<button class="text-action" data-edit-post="${p.id}">Editar publicação</button><button class="text-action danger" data-delete-post="${p.id}">Excluir publicação</button>`}</div>` : '';
  showModal(`<div class="modal-eyebrow">${escape(p.category)} · ${p.status === 'resolved' ? 'RESOLVIDO' : 'EM ABERTO'}${p.edited ? ' · EDITADO' : ''}</div><h2 id="modal-title">${escape(p.title)}</h2><div class="detail-author">${avatar(p.author, p.color)}<span><strong>${escape(p.author)}</strong><small>${escape(p.time)}</small></span>${ownerBar}</div><div class="detail-body">${rich(p.description)}</div>${p.image ? `<img class="detail-image" src="${safeImage(p.image)}" alt="Hardware anexado à publicação">` : ''}<div class="answers-heading"><h3>${p.replies.length} ${p.replies.length === 1 ? 'resposta' : 'respostas'}</h3><span>Ajude com respeito e clareza.</span></div>${p.replies.map(r => {
    const isReplyOwner = state.user && state.user.id === r.authorId;
    const isEditing = state.editingReplyId === r.id;
    const isConfirmingDelete = state.confirmDeleteReplyId === r.id;
    return `<article class="answer ${r.accepted ? 'accepted' : ''}"><div class="answer-author">${avatar(r.author)}<strong>${escape(r.author)}</strong>${r.accepted ? '<span class="accepted-label">' + icon('check') + ' Solução aceita</span>' : ''}</div>${isEditing
      ? `<form class="form-stack inline-reply-edit" data-save-reply-form="${r.id}" data-post-id="${p.id}"><textarea name="body" rows="3" required minlength="10" maxlength="5000">${escape(r.body)}</textarea><div class="inline-edit-actions"><button type="button" class="button secondary" data-cancel-edit-reply="${p.id}">Cancelar</button><button type="submit" class="button primary">Salvar resposta</button></div></form>`
      : `<p>${rich(r.body)}</p>`}<div class="answer-actions"><button data-reply-vote="${r.id}" data-post-id="${p.id}" data-direction="1" aria-label="Votar positivamente na resposta" aria-pressed="${r.myVote === 1}" class="${r.myVote === 1 ? 'voted' : ''}">${icon('up')} ${r.votes}</button><button data-reply-vote="${r.id}" data-post-id="${p.id}" data-direction="-1" aria-label="Votar negativamente na resposta" aria-pressed="${r.myVote === -1}">${icon('down')}</button>${isOwner ? `<button data-accept="${r.id}" data-post-id="${p.id}">${icon('check')}${r.accepted ? 'Desmarcar solução' : 'Aceitar solução'}</button>` : ''}${isReplyOwner && !isEditing ? `<button data-edit-reply="${r.id}" data-post-id="${p.id}">Editar</button>` : ''}${isReplyOwner ? (isConfirmingDelete ? `<button class="danger" data-confirm-delete-reply="${r.id}" data-post-id="${p.id}">Confirmar exclusão</button><button data-cancel-delete-reply="${p.id}">Cancelar</button>` : `<button class="danger" data-delete-reply="${r.id}" data-post-id="${p.id}">Excluir</button>`) : ''}</div></article>`;
  }).join('') || '<p class="muted">Esta conversa está esperando a primeira contribuição. Que tal ajudar?</p>'}<form id="reply-form" class="form-stack"><label for="reply-body">Sua contribuição<textarea id="reply-body" name="body" rows="3" placeholder="Compartilhe uma ideia ou os próximos passos do diagnóstico..." required minlength="10" maxlength="5000"></textarea></label><button class="button primary" type="submit">${icon('chat')} Enviar resposta</button></form>`);
  document.querySelector('#reply-form').onsubmit = async e => {
    e.preventDefault(); if (!requireUser()) return;
    const body = new FormData(e.target).get('body').trim(); if (body.length < 10) { toast('Escreva uma resposta com pelo menos 10 caracteres.'); return; }
    const button = e.target.querySelector('button[type=submit]'); button.disabled = true;
    try { p.replies.push(toReply(await api.reply(p.id, body))); p.replyCount = p.replies.length; refreshMembers(); } catch (error) { toast(failure(error, 'Não foi possível enviar a resposta.')); button.disabled = false; return; }
    render(); detail(id); toast('Resposta publicada. Obrigado por contribuir!');
  };
  const editReplyForm = document.querySelector('[data-save-reply-form]');
  if (editReplyForm) {
    editReplyForm.onsubmit = async e => {
      e.preventDefault();
      const replyId = Number(editReplyForm.dataset.saveReplyForm);
      const body = new FormData(editReplyForm).get('body').trim();
      if (body.length < 10) { toast('Escreva uma resposta com pelo menos 10 caracteres.'); return; }
      const btn = editReplyForm.querySelector('button[type=submit]'); btn.disabled = true;
      try {
        const updated = toReply(await api.updateReply(p.id, replyId, body));
        const target = p.replies.find(r => r.id === replyId);
        if (target) Object.assign(target, updated);
        state.editingReplyId = null;
        render(); detail(p.id); toast('Resposta atualizada!');
      } catch (error) { toast(failure(error, 'Não foi possível atualizar a resposta.')); btn.disabled = false; }
    };
  }
}
function profileContent(name) {
  const member = state.members.find(m => m.name === name);
  const memberPosts = state.profilePosts.get(name) || state.posts.filter(p => p.author === name);
  const replies = state.posts.flatMap(p => p.replies).filter(r => r.author === name);
  const localAccepted = replies.filter(r => r.accepted).length;
  const isMe = state.user?.name === name;
  const counts = (isMe ? state.user?.stats : null) || member?.stats || { posts: memberPosts.length, replies: replies.length, accepted: localAccepted };
  const accepted = counts.accepted;
  const levelText = isMe && state.user.level ? state.user.level : (member?.level || 'Membro da comunidade Circuito');
  const interests = isMe ? state.user.interests : member?.interests;
  return `<section class="profile-card">${avatar(name, (isMe ? state.user?.color : member?.color) || 'mint', true)}<h2>${escape(name)}</h2><p>${escape(levelText)}</p>${interests?.length ? `<div class="profile-interests">${interests.map(interest => `<span>${escape(interest)}</span>`).join('')}</div>` : ''}<div class="profile-stats"><div><strong>${counts.posts}</strong>publicações</div><div><strong>${counts.replies}</strong>respostas</div><div><strong>${accepted}</strong>soluções aceitas</div></div><div class="profile-badges"><span>${icon('users')} Conectado à comunidade</span>${counts.replies ? `<span>${icon('bolt')} Conhecimento compartilhado</span>` : ''}${accepted ? `<span>${icon('trophy')} Resolveu o circuito</span>` : ''}</div>${isMe ? '<div class="profile-actions"><button class="button secondary" data-action="edit-profile">Editar perfil</button><button class="button secondary" data-action="logout">Sair do perfil</button></div>' : ''}</section><h3 class="history-title">Últimas contribuições</h3>${memberPosts.map(postCard).join('') || '<div class="empty-state"><p>As publicações deste membro aparecerão aqui.</p></div>'}${replies.length ? `<h3 class="history-title">Respostas compartilhadas</h3>${state.posts.filter(p => p.replies.some(r => r.author === name)).map(p => `<button class="history-answer" data-post="${p.id}"><strong>${escape(p.title)}</strong><p>${escape(p.replies.find(r => r.author === name).body)}</p><span class="text-link">Ver conversa ${icon('arrow')}</span></button>`).join('')}` : ''}`;
}
async function ensureAuthorPosts(name, { inModal = false } = {}) {
  if (!name || state.profilePosts.has(name)) return;
  const memberId = state.user?.name === name ? state.user.id : state.members.find(m => m.name === name)?.id;
  if (!memberId) return;
  try {
    const items = await api.posts({ authorId: memberId, limit: 20 });
    state.profilePosts.set(name, items.map(toPost));
    if (inModal && modal.open) showModal(`<h2 id="modal-title">Perfil da comunidade</h2>${profileContent(name)}`);
    else if (!inModal && state.page === 'profile' && state.user?.name === name) render();
  } catch { /* mantém as publicações já em memória */ }
}
function editProfileModal() {
  if (!requireUser()) return;
  const currentInterests = new Set(state.user.interests || []);
  showModal(`<div class="modal-eyebrow">ATUALIZE SEU PERFIL</div><h2 id="modal-title">Editar perfil</h2><p class="muted">Ajuste seu nome, nível de experiência e áreas de interesse.</p><form id="edit-profile-form" class="form-stack"><label>Nome ou apelido<input name="name" required minlength="2" maxlength="70" value="${escape(state.user.name)}"></label><label>Experiência com hardware<select name="level"><option value="">Todo mundo começa de algum lugar</option>${PROFILE_LEVELS.map(level => `<option value="${escape(level)}" ${state.user.level === level ? 'selected' : ''}>${escape(level)}</option>`).join('')}</select></label><fieldset class="profile-edit-interests"><legend>Áreas de interesse</legend><div class="profile-edit-grid">${PROFILE_INTERESTS.map(item => `<label class="profile-edit-chip"><input type="checkbox" name="interests" value="${escape(item)}" ${currentInterests.has(item) ? 'checked' : ''}><span>${escape(item)}</span></label>`).join('')}</div></fieldset><p id="edit-profile-error" class="form-error" role="alert"></p><div class="form-footer"><span>Alterações visíveis no perfil da comunidade</span><button type="submit" class="button primary">Salvar alterações ${icon('arrow')}</button></div></form>`);
  document.querySelector('#edit-profile-form').onsubmit = async e => {
    e.preventDefault();
    const form = new FormData(e.target);
    const name = String(form.get('name') || '').trim();
    const level = String(form.get('level') || '').trim();
    const interests = form.getAll('interests').map(String);
    if (name.length < 2) { document.querySelector('#edit-profile-error').textContent = 'Informe um nome com pelo menos 2 caracteres.'; return; }
    const submitBtn = e.target.querySelector('button[type=submit]'); submitBtn.disabled = true;
    try {
      const updated = await api.updateMe({ name, level: level || null, interests });
      state.user = updated;
      updateSessionUser(updated);
      state.profilePosts.clear();
      await Promise.all([refreshMembers(), loadFeed({ silent: true }).catch(() => {})]);
      modal.close();
      render();
      toast('Perfil atualizado com sucesso!');
    } catch (error) {
      document.querySelector('#edit-profile-error').textContent = failure(error, 'Não foi possível atualizar o perfil.');
      submitBtn.disabled = false;
    }
  };
}
const refreshMembers = () => Promise.all([api.members(), api.stats(), api.categories().catch(() => [])]).then(([members, stats, cats]) => {
  state.members = members; state.stats = stats; if (cats.length) setCategoryCounts(cats);
  const rail = document.querySelector('.right-rail'); if (rail) rail.outerHTML = rightRail();
}).catch(() => {});
async function toggleSave(p) {
  const saved = !p.saved; p.saved = saved; render();
  try { await api.bookmark(p.id, saved); toast(saved ? 'Publicação guardada nos seus itens salvos.' : 'Publicação removida dos salvos.'); }
  catch (error) { p.saved = !saved; render(); toast(failure(error, 'Não foi possível atualizar os itens salvos.')); }
}
// Voto otimista: reflete na hora e reconcilia com o placar devolvido pela API.
async function castVote(item, target, direction, reopenPostId) {
  const before = { votes: item.votes, myVote: item.myVote || 0 };
  setVote(item, direction); render(); if (reopenPostId) detail(reopenPostId);
  try { const result = await api.vote({ ...target, direction }); item.votes = result.score; item.myVote = result.myVote; }
  catch (error) { Object.assign(item, before); toast(failure(error, 'Não foi possível registrar o voto.')); }
  render(); if (reopenPostId) detail(reopenPostId);
}
async function acceptReply(p, replyId) {
  try { Object.assign(p, toPost(await api.accept(p.id, replyId))); refreshMembers(); }
  catch (error) { toast(failure(error, 'Não foi possível atualizar a solução.')); return; }
  render(); detail(p.id);
}
document.addEventListener('click', e => {
  const button = e.target.closest('button, a.brand'); if (!button) return;
  if (button.matches('a.brand')) { e.preventDefault(); state.page = 'feed'; render(); loadFeed(); return; }
  const d = button.dataset;
  if (d.page) { state.page = d.page; state.query = ''; state.searchIds = new Set(); state.searchHits = []; state.searchRank = new Map(); state.category = categories[0][0]; state.status = 'all'; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); if (d.page === 'feed' || d.page === 'mine' || d.page === 'saved') loadFeed(); else if (d.page === 'profile' && state.user) ensureAuthorPosts(state.user.name); return; }
  if (d.category) { state.category = d.category; state.page = 'feed'; render(); loadFeed(); return; }
  if (d.status) { state.status = d.status; render(); loadFeed(); return; }
  if (d.post) { detail(d.post); return; }
  if (d.save) { if (!requireUser()) return; toggleSave(byId(d.save)); return; }
  if (d.vote) { if (!requireUser()) return; castVote(byId(d.vote), { postId: Number(d.vote) }, Number(d.direction)); return; }
  if (d.replyVote) { if (!requireUser()) return; const p = byId(d.postId); castVote(p.replies.find(r => String(r.id) === d.replyVote), { replyId: Number(d.replyVote) }, Number(d.direction), p.id); return; }
  if (d.accept) { const p = byId(d.postId); if (!state.user || state.user.id !== p.authorId) return; acceptReply(p, Number(d.accept)); return; }
  if (d.editPost) { editPostModal(byId(d.editPost)); return; }
  if (d.deletePost) { state.confirmDeletePostId = Number(d.deletePost); detail(d.deletePost, { preserveEdits: true }); return; }
  if (d.cancelDeletePost) { state.confirmDeletePostId = null; detail(d.cancelDeletePost, { preserveEdits: true }); return; }
  if (d.confirmDeletePost) {
    const id = Number(d.confirmDeletePost);
    button.disabled = true;
    api.deletePost(id).then(async () => {
      state.posts = state.posts.filter(p => p.id !== id);
      state.searchHits = state.searchHits.filter(p => p.id !== id);
      state.totalPosts = Math.max(0, state.totalPosts - 1);
      state.profilePosts.clear();
      modal.close(); render(); await Promise.all([loadFeed(), refreshMembers()]);
      toast('Publicação excluída.');
    }).catch(error => { button.disabled = false; toast(failure(error, 'Não foi possível excluir a publicação.')); });
    return;
  }
  if (d.editReply) { state.editingReplyId = Number(d.editReply); state.confirmDeleteReplyId = null; detail(d.postId, { preserveEdits: true }); return; }
  if (d.cancelEditReply) { state.editingReplyId = null; detail(d.cancelEditReply, { preserveEdits: true }); return; }
  if (d.deleteReply) { state.confirmDeleteReplyId = Number(d.deleteReply); state.editingReplyId = null; detail(d.postId, { preserveEdits: true }); return; }
  if (d.cancelDeleteReply) { state.confirmDeleteReplyId = null; detail(d.cancelDeleteReply, { preserveEdits: true }); return; }
  if (d.confirmDeleteReply) {
    const postId = Number(d.postId), replyId = Number(d.confirmDeleteReply);
    button.disabled = true;
    api.deleteReply(postId, replyId).then(async updated => {
      const p = byId(postId);
      if (p) Object.assign(p, toPost(updated));
      state.confirmDeleteReplyId = null;
      await refreshMembers(); render(); detail(postId);
      toast('Resposta excluída.');
    }).catch(error => { button.disabled = false; toast(failure(error, 'Não foi possível excluir a resposta.')); });
    return;
  }
  if (d.clearFilter) {
    if (d.clearFilter === 'category') state.category = categories[0][0];
    if (d.clearFilter === 'status') state.status = 'all';
    if (d.clearFilter === 'sort') state.sort = 'recent';
    if (d.clearFilter === 'query') { state.query = ''; state.searchIds = new Set(); state.searchHits = []; state.searchRank = new Map(); }
    render(); loadFeed(); return;
  }
  if (d.author) { showModal(`<h2 id="modal-title">Perfil da comunidade</h2>${profileContent(d.author)}`); ensureAuthorPosts(d.author, { inModal: true }); return; }
  if (d.article !== undefined) { const a = state.articles[Number(d.article)]; if (!a) return; showModal(`<div class="modal-eyebrow">${escape(a.label)}</div><h2 id="modal-title">${escape(a.title)}</h2><div class="article-hero">${icon(a.icon)}</div><p class="detail-body">${escape(a.body)}</p><p class="muted">Guia introdutório da comunidade Circuito. Consulte sempre a documentação dos seus componentes.</p>`); return; }
  if (d.auth) { auth(d.auth); return; }
  if (d.format) { const textarea = document.querySelector('[name=description]'); const marker = d.format === 'bold' ? '**' : '`'; const start = textarea.selectionStart; const end = textarea.selectionEnd; textarea.setRangeText(marker + (textarea.value.slice(start, end) || 'seu texto') + marker, start, end, 'select'); textarea.focus(); return; }
  switch (d.action) {
    case 'new': newPost(); break;
    case 'close': modal.close(); break;
    case 'menu': { const open = document.querySelector('#sidebar').classList.toggle('mobile-open'); button.setAttribute('aria-expanded', String(open)); break; }
    case 'profile': if (!requireUser()) return; state.page = 'profile'; render(); ensureAuthorPosts(state.user.name); break;
    case 'edit-profile': editProfileModal(); break;
    case 'load-more': loadFeed({ append: true }); break;
    case 'logout': (async () => { try { await api.logout(); } catch { /* a sessão local é removida de qualquer forma */ } clearSession(); state.user = null; state.profilePosts.clear(); state.page = 'feed'; modal.close(); await refreshPosts().catch(() => {}); await refreshNotifications(); render(); toast('Você saiu do perfil.'); })(); break;
    case 'retry': bootstrap(); break;
    case 'clear': state.query = ''; state.searchIds = new Set(); state.searchHits = []; state.searchRank = new Map(); state.status = 'all'; state.sort = 'recent'; state.category = categories[0][0]; render(); loadFeed(); break;
    case 'feed': state.page = 'feed'; render(); loadFeed(); break;
    case 'notifications': openNotifications(); break;
    case 'about': showModal('<div class="modal-eyebrow">CONECTE. RESOLVA. EVOLUA.</div><h2 id="modal-title">Hardware se aprende em comunidade.</h2><p class="detail-body">O Circuito é um espaço para tirar dúvidas, compartilhar diagnósticos e encontrar soluções com outras pessoas. Seja gentil, explique seus testes e valorize quem ajuda.</p><p class="muted">As publicações, respostas, votos e itens salvos ficam guardados na API da comunidade. O acesso usa apenas nome e e-mail, sem senha: não há autenticação forte nem envio de e-mails, e as notificações aparecem ao abrir o sino ou recarregar.</p>'); break;
  }
});
async function openNotifications() {
  if (!requireUser()) return;
  showModal(`<div class="modal-eyebrow">ACOMPANHE AS CONEXÕES</div><h2 id="modal-title">Suas notificações</h2><p class="muted" role="status">Carregando...</p>`);
  try {
    const { items } = await api.notifications(); state.notifications = items;
    if (state.unread) { await api.markNotificationsRead(); state.unread = false; render(); }
  } catch (error) { toast(failure(error, 'Não foi possível carregar as notificações.')); }
  if (!modal.open) return;
  showModal(`<div class="modal-eyebrow">ACOMPANHE AS CONEXÕES</div><h2 id="modal-title">Suas notificações</h2>${state.notifications.map(n => `<div class="notification-item">${icon('users')}<div><strong>${escape(n.message)}</strong>${n.postId ? `<p><button class="text-link" data-post="${n.postId}">Ver conversa ${icon('arrow')}</button></p>` : ''}<small>${escape(relativeTime(n.createdAt))}</small></div></div>`).join('') || '<p class="muted">Nenhuma notificação por enquanto.</p>'}`);
}
bootstrap();
