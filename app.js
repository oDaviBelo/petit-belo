// Petit Belo — catálogo alimentado pelo Google Drive (via /api/catalogo).
const WHATSAPP = '5571986362655';
const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

const ICONS = {
  lacos: '<svg viewBox="0 0 24 24"><path d="M12 12c-2-3.5-6-5.5-8.5-4.5-1.6.7-1.6 7.3 0 8 2.5 1 6.5-.5 8.5-3.5zM12 12c2-3.5 6-5.5 8.5-4.5 1.6.7 1.6 7.3 0 8-2.5 1-6.5-.5-8.5-3.5z"/><path d="M10.6 13.2 8.5 20l2.2-1 1.3 1.6M13.4 13.2l2.1 6.8-2.2-1"/><circle cx="12" cy="12" r="1.6"/></svg>',
  vestidos: '<svg viewBox="0 0 24 24"><path d="M9 3l1 4-3.5 13h11L14 7l1-4M10 7h4M9 3c1 1.2 2 1.8 3 1.8S14 4.2 15 3"/></svg>',
  conjuntos: '<svg viewBox="0 0 24 24"><path d="M5 4l3-1h8l3 1 2 4-3 1.2V12H6V9.2L3 8zM7 14h10l1 7h-5l-1-4-1 4H6z"/></svg>',
  blusas: '<svg viewBox="0 0 24 24"><path d="M8.5 3.5 4 6l2 4 2-1v11h8V9l2 1 2-4-4.5-2.5c-.5 1.4-1.8 2.3-3.5 2.3s-3-.9-3.5-2.3z"/></svg>',
  'shorts-saias': '<svg viewBox="0 0 24 24"><path d="M7 4h10l3 15h-6l-2-7-2 7H4z M7 7h10"/></svg>',
  bebe: '<svg viewBox="0 0 24 24"><path d="M9 3h6l1 3 3 2-2 3-2-1v6c0 2-1.3 3-3 3s-3-1-3-3v-6l-2 1-2-3 3-2z"/><path d="M10.5 18.5h3"/></svg>',
  pijamas: '<svg viewBox="0 0 24 24"><path d="M18.5 14.5A7 7 0 0 1 9.5 5.5a7 7 0 1 0 9 9z"/><path d="M16 4.5v3M14.5 6h3"/></svg>',
  praia: '<svg viewBox="0 0 24 24"><circle cx="12" cy="9" r="3.5"/><path d="M12 2.5v1.3M12 14.2v1.3M5.5 9H4.2M19.8 9h-1.3M3 19c1.5 0 1.5-1 3-1s1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1"/></svg>',
  acessorios: '<svg viewBox="0 0 24 24"><path d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4z"/><path d="M18 15l.8 2 2 .8-2 .8L18 21l-.8-2.4-2-.8 2-.8z"/></svg>',
  tiaras: '<svg viewBox="0 0 24 24"><path d="M3.5 18a8.5 8.5 0 0 1 17 0"/><path d="M7.5 11.5 8.5 7l2 2.4L12 5.5l1.5 3.9 2-2.4 1 4.5"/><circle cx="12" cy="4" r=".9"/></svg>',
  meias: '<svg viewBox="0 0 24 24"><path d="M9 3h6v8.5l3.6 4.3a3 3 0 0 1-4.5 4L9.6 15.3A2.5 2.5 0 0 1 9 13.7z"/><path d="M9 6.5h6M14.5 16.5l2-2"/></svg>',
  outros: '<svg viewBox="0 0 24 24"><path d="M4 8l8-4 8 4-8 4zM4 8v8l8 4 8-4V8M12 12v8"/></svg>',
};
const TINTS = ['var(--peach-tint)', 'var(--caramel-tint)', 'var(--sage-tint)', 'var(--baby-tint)', 'var(--peach-soft)'];
const WA_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 0 1-11.8 7L4 20l1.1-4A8 8 0 1 1 20 12z"/><path d="M9.2 8.6c.2-.4.5-.4.8-.4h.5c.2 0 .4.1.5.4l.7 1.6c.1.2 0 .5-.1.6l-.5.6c-.1.2-.1.4 0 .5.6 1 1.4 1.8 2.5 2.4.2.1.4.1.5-.1l.6-.7c.2-.2.4-.2.6-.1l1.6.8c.2.1.4.3.3.5 0 .7-.4 1.6-1.6 1.8-1 .2-2.4-.2-4-1.5-1.5-1.2-2.6-2.9-2.8-3.8-.3-1.2.1-2.1.4-2.6z" class="fill"/></svg>';

const BAG_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 8h13l-1.1 11.2a1 1 0 0 1-1 .8H7.6a1 1 0 0 1-1-.8z"/><path d="M9 10V7a3 3 0 0 1 6 0v3"/></svg>';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const norm = (s = '') => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// Imagens servidas direto do Google Drive
const img = (id, w = 800) => `https://lh3.googleusercontent.com/d/${id}=w${w}`;
const imgFallback = (id, w = 800) => `https://drive.google.com/thumbnail?id=${id}&sz=w${w}`;
window.__imgErr = (el) => {
  if (el.dataset.fb) return;
  el.dataset.fb = 1;
  el.src = imgFallback(el.dataset.id, el.dataset.w);
};
const imgTag = (id, w, alt, cls = '', eager = false) =>
  `<img src="${img(id, w)}" data-id="${id}" data-w="${w}" alt="${esc(alt)}" class="${cls}" loading="${eager ? 'eager' : 'lazy'}" decoding="async" referrerpolicy="no-referrer" onerror="__imgErr(this)">`;

const money = (v) => (v == null ? 'Consulte' : BRL.format(v));
const priceHtml = (p, cls = '') =>
  `<span class="price ${cls}">${p.oldPrice && p.price ? `<s>${money(p.oldPrice)}</s>` : ''}${money(p.price)}</span>`;

const waLink = (text) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
const productUrl = (p) => `${location.origin}/#/p/${p.id}`;
const waProduct = (p, size) =>
  waLink(
    `Olá, Petit Belo! 💕 Tenho interesse neste produto:\n\n*${p.title}*${p.code ? `\nCódigo: ${p.code}` : ''}${size ? `\nTamanho: ${size}` : ''}\nValor: ${money(p.price)}\n\n${productUrl(p)}`
  );

const state = { data: null, cat: 'todos', q: '', sort: 'destaque' };

/* ---------------- Data ---------------- */
async function load() {
  renderSkeleton();
  try {
    const r = await fetch('/api/catalogo', { headers: { Accept: 'application/json' } });
    if (!r.ok) throw new Error(r.status);
    state.data = await r.json();
  } catch (e) {
    $('[data-grid]').innerHTML = `
      <div class="empty">
        <h3>Ops, o catálogo não carregou</h3>
        <p>Tente atualizar a página. Se preferir, chame a gente no WhatsApp que mandamos as fotos por lá.</p>
        <a class="btn btn--wa" href="${waLink('Olá, Petit Belo! Quero ver o catálogo 💕')}" target="_blank" rel="noopener">${WA_ICON}Pedir catálogo no WhatsApp</a>
      </div>`;
    $('[data-results]').textContent = '';
    return;
  }
  renderHero();
  renderCats();
  cart.sync();
  route();
}

/* ---------------- Render ---------------- */
function renderSkeleton() {
  $('[data-grid]').innerHTML = Array.from({ length: 8 }, () =>
    `<div class="card skeleton" aria-hidden="true"><div class="card__media"></div><div class="sk"></div><div class="sk sk--s"></div></div>`
  ).join('');
}

function renderHero() {
  const p = state.data.products.find((x) => x.featured && x.images.length) || state.data.products.find((x) => x.images.length);
  const el = $('[data-hero-img]');
  if (!p || !el) return;
  const pre = new Image();
  pre.referrerPolicy = 'no-referrer';
  const set = (src) => { el.style.backgroundImage = `url("${src}")`; el.classList.add('is-loaded'); };
  pre.onload = () => set(pre.src);
  pre.onerror = () => { if (!pre.dataset.fb) { pre.dataset.fb = 1; pre.src = imgFallback(p.images[0], 900); } };
  pre.src = img(p.images[0], 900);
}

// Círculo da categoria: sempre a ilustração (nunca foto), com animação leve.
function catVisual(c, i) {
  return `<span class="cat__img" style="--bg:${TINTS[i % TINTS.length]};--d:${(i % 5) * -0.7}s">${ICONS[c.icon] || ICONS.outros}</span>`;
}

function renderCats() {
  const cats = state.data.categories;
  // Categorias com produto primeiro
  const ordered = [...cats].sort((a, b) => (b.count > 0) - (a.count > 0));
  $('[data-cats]').innerHTML = ordered
    .map(
      (c, i) => `
      <li class="cat ${c.count ? '' : 'cat--empty'}">
        <a href="#/c/${c.slug}">
          <span class="cat__ring">${catVisual(c, i)}</span>
          <span class="cat__name">${esc(c.name)}</span>
          <span class="cat__count">${c.count ? `${c.count} ${c.count === 1 ? 'peça' : 'peças'}` : 'em breve'}</span>
        </a>
      </li>`
    )
    .join('');

  const total = state.data.products.length;
  $('[data-chips]').innerHTML =
    `<button class="chip" role="tab" data-cat="todos">Todos<small>${total}</small></button>` +
    ordered
      .map((c) => `<button class="chip ${c.count ? '' : 'chip--empty'}" role="tab" data-cat="${c.slug}">${esc(c.name)}<small>${c.count}</small></button>`)
      .join('');

  $('[data-drawer-cats]').innerHTML =
    `<li><a href="#/c/todos" data-close-drawer>Todos os produtos <span>${total}</span></a></li>` +
    ordered.map((c) => `<li><a href="#/c/${c.slug}" data-close-drawer>${esc(c.name)} <span>${c.count}</span></a></li>`).join('');
}

function filtered() {
  let list = state.data.products.slice();
  if (state.cat !== 'todos') list = list.filter((p) => p.category === state.cat);
  if (state.q) {
    const q = norm(state.q);
    list = list.filter((p) => norm(`${p.code} ${p.title} ${p.description} ${p.categoryName} ${p.colors.join(' ')}`).includes(q));
  }
  const byPrice = (dir) => (a, b) => ((a.price ?? Infinity) - (b.price ?? Infinity)) * dir;
  if (state.sort === 'menor') list.sort(byPrice(1));
  if (state.sort === 'maior') list.sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
  if (state.sort === 'az') list.sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
  return list;
}

function cardHtml(p) {
  const badge = p.soldOut
    ? '<span class="card__badge card__badge--out">Esgotado</span>'
    : p.oldPrice
    ? '<span class="card__badge">Promo</span>'
    : p.featured
    ? '<span class="card__badge">Destaque</span>'
    : '';
  const media = p.images.length
    ? imgTag(p.images[0], 600, p.title) + (p.images[1] ? imgTag(p.images[1], 600, '', 'alt') : '')
    : `<div class="gallery__noimg">${ICONS[p.categoryIcon] || ICONS.outros}<span>Foto em breve</span></div>`;
  return `
    <article class="card">
      <a class="card__link" href="#/p/${p.id}" aria-label="${esc(p.title)}, ${money(p.price)}">
        <div class="card__media">${badge}${media}</div>
        <div class="card__body">
          <span class="card__cat">${esc(p.categoryName)}</span>
          <h3 class="card__title">${esc(p.title)}</h3>
          ${priceHtml(p, 'card__price')}
        </div>
      </a>
    </article>`;
}

// Há algo filtrando/ordenando a lista? (busca, categoria ou ordenação diferente do padrão)
const hasFilters = () => !!state.q || state.cat !== 'todos' || state.sort !== 'destaque';

function clearFilters() {
  state.q = '';
  state.cat = 'todos';
  state.sort = 'destaque';
  $$('[data-search]').forEach((i) => (i.value = ''));
  $('[data-sort]').value = 'destaque';
  if (location.hash.startsWith('#/c/')) history.replaceState(null, '', '#/');
  renderGrid();
}

function renderGrid() {
  const list = filtered();
  const cat = state.data.categories.find((c) => c.slug === state.cat);
  $('[data-catalog-title]').textContent = state.q ? `Busca: “${state.q}”` : cat ? cat.name : 'Todos os produtos';
  $('[data-catalog-eyebrow]').textContent = cat ? 'Categoria' : 'Catálogo';
  $$('.chip').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.cat === state.cat)));
  $('[data-results]').textContent = list.length ? `${list.length} ${list.length === 1 ? 'produto' : 'produtos'}` : '';
  $('[data-clear-filters]').hidden = !hasFilters();

  if (!list.length) {
    const msg = state.q
      ? `Não achamos nada para “${esc(state.q)}”. Tente outra palavra ou fale com a gente.`
      : 'Novidades chegando nesta categoria. Chame no WhatsApp para saber o que já tem disponível.';
    $('[data-grid]').innerHTML = `
      <div class="empty">
        <h3>${state.q ? 'Nada por aqui' : 'Em breve ♡'}</h3>
        <p>${msg}</p>
        <a class="btn btn--wa" target="_blank" rel="noopener" href="${waLink(`Olá, Petit Belo! Vocês têm ${cat ? cat.name.toLowerCase() : state.q}? 💕`)}">${WA_ICON}Perguntar no WhatsApp</a>
        ${hasFilters() ? '<p><button type="button" class="link-btn" data-clear-filters>Ver todos os produtos</button></p>' : ''}
      </div>`;
    return;
  }
  $('[data-grid]').innerHTML = list.map(cardHtml).join('');
}

/* ---------------- Product sheet ---------------- */
let lastFocus = null;
function openProduct(id) {
  const p = state.data.products.find((x) => x.id === id);
  if (!p) return closeProduct(true);
  lastFocus = document.activeElement;
  let size = p.sizes.length === 1 ? p.sizes[0] : '';

  const slides = p.images.length
    ? p.images.map((im, i) => `<div class="gallery__slide">${imgTag(im, 1200, `${p.title} — foto ${i + 1}`, '', i === 0)}</div>`).join('')
    : `<div class="gallery__slide gallery__noimg">${ICONS[p.categoryIcon] || ICONS.outros}<span>Foto em breve</span></div>`;
  const multi = p.images.length > 1;

  const related = state.data.products.filter((x) => x.id !== p.id && x.category === p.category).slice(0, 4);
  const more = related.length ? related : state.data.products.filter((x) => x.id !== p.id).slice(0, 4);

  const panel = $('[data-sheet-panel]');
  panel.innerHTML = `
    <button class="icon-btn sheet__close" aria-label="Fechar" data-close-sheet>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
    </button>
    <div class="pd">
      <div class="gallery">
        <div class="gallery__track" data-track>${slides}</div>
        ${multi ? `<div class="gallery__dots">${p.images.map((_, i) => `<span class="${i ? '' : 'on'}"></span>`).join('')}</div>` : ''}
        ${multi ? `<div class="gallery__thumbs">${p.images.map((im, i) => `<button class="${i ? '' : 'on'}" data-thumb="${i}" aria-label="Foto ${i + 1}">${imgTag(im, 160, '')}</button>`).join('')}</div>` : ''}
      </div>
      <div class="pd__info">
        <div>
          <p class="eyebrow"><a href="#/c/${p.category}" style="text-decoration:none">${esc(p.categoryName)}</a></p>
          <h1 id="p-title">${esc(p.title)}</h1>
          ${p.code ? `<p class="pd__code">Cód. ${esc(p.code)}</p>` : ''}
        </div>
        ${priceHtml(p, 'pd__price')}
        ${p.description ? `<p class="pd__desc">${esc(p.description)}</p>` : ''}
        ${
          p.sizes.length
            ? `<div><p class="pd__label">Tamanho</p><div class="sizes" role="group" aria-label="Tamanho">${p.sizes
                .map((s) => `<button class="size" aria-pressed="${s === size}" data-size="${esc(s)}">${esc(s)}</button>`)
                .join('')}</div></div>`
            : ''
        }
        ${
          p.colors.length || p.fabric
            ? `<ul class="pd__meta">${p.colors.length ? `<li><strong>Cores:</strong> ${esc(p.colors.join(', '))}</li>` : ''}${p.fabric ? `<li><strong>Tecido:</strong> ${esc(p.fabric)}</li>` : ''}</ul>`
            : ''
        }
        <div class="pd__buy">
          ${
            p.soldOut
              ? `<a class="btn btn--wa" aria-disabled="true">${WA_ICON}Esgotado</a>
                 <p class="pd__hint">Chame no <a href="${waLink(`Olá, Petit Belo! O produto ${p.title}${p.code ? ` (${p.code})` : ''} vai voltar? 💕`)}" target="_blank" rel="noopener">WhatsApp</a> para saber quando volta.</p>`
              : `<button class="btn btn--primary" type="button" data-add>${BAG_ICON}Adicionar à sacola</button>
                 <a class="pd__direct" data-buy target="_blank" rel="noopener" href="${waProduct(p, size)}">${WA_ICON}Comprar só este pelo WhatsApp</a>`
          }
          <button class="pd__share" data-share>Compartilhar produto</button>
        </div>
      </div>
    </div>
    <section class="related">
      <h2>Você também vai amar</h2>
      <div class="grid">${more.map(cardHtml).join('')}</div>
    </section>`;

  const sheet = $('[data-sheet]');
  sheet.hidden = false;
  document.body.classList.add('lock');
  panel.scrollTop = 0;
  panel.focus({ preventScroll: true });
  document.title = `${p.title} · Petit Belo`;

  // Tamanhos
  const buy = $('[data-buy]', panel);
  $$('[data-size]', panel).forEach((b) =>
    b.addEventListener('click', () => {
      size = size === b.dataset.size ? '' : b.dataset.size;
      $$('[data-size]', panel).forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.size === size)));
      if (buy) buy.href = waProduct(p, size);
    })
  );

  const add = $('[data-add]', panel);
  if (add) {
    add.addEventListener('click', () => {
      if (p.sizes.length && !size) {
        const group = $('.sizes', panel);
        group.classList.remove('sizes--alert');
        void group.offsetWidth; // reinicia a animação
        group.classList.add('sizes--alert');
        group.scrollIntoView({ behavior: 'smooth', block: 'center' });
        toast('Escolha o tamanho primeiro');
        return;
      }
      cart.add(p, size);
      add.innerHTML = `${BAG_ICON}Adicionado ✓`;
      setTimeout(() => (add.innerHTML = `${BAG_ICON}Adicionar à sacola`), 1600);
      toast(`${p.title}${size ? ` (${size})` : ''} na sacola`, { label: 'Ver sacola', fn: () => openCart() });
    });
  }

  // Galeria
  const track = $('[data-track]', panel);
  const sync = () => {
    const i = Math.round(track.scrollLeft / track.clientWidth);
    $$('.gallery__dots span', panel).forEach((d, j) => d.classList.toggle('on', j === i));
    $$('[data-thumb]', panel).forEach((d, j) => d.classList.toggle('on', j === i));
  };
  track.addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true });
  $$('[data-thumb]', panel).forEach((b) =>
    b.addEventListener('click', () => track.scrollTo({ left: track.clientWidth * Number(b.dataset.thumb), behavior: 'smooth' }))
  );

  $('[data-share]', panel).addEventListener('click', async () => {
    const url = productUrl(p);
    try {
      if (navigator.share) await navigator.share({ title: p.title, text: `${p.title} — Petit Belo`, url });
      else { await navigator.clipboard.writeText(url); toast('Link copiado!'); }
    } catch { /* cancelado */ }
  });
}

function closeProduct(silent) {
  const sheet = $('[data-sheet]');
  if (sheet.hidden) return;
  sheet.hidden = true;
  document.body.classList.remove('lock');
  document.title = 'Petit Belo · Moda infantil & acessórios';
  if (!silent && location.hash.startsWith('#/p/')) history.replaceState(null, '', state.cat !== 'todos' ? `#/c/${state.cat}` : '#/');
  if (lastFocus) lastFocus.focus({ preventScroll: true });
}

function toast(msg, action) {
  $$('.toast').forEach((t) => t.remove());
  const t = document.createElement('div');
  t.className = 'toast';
  t.setAttribute('role', 'status');
  t.textContent = msg;
  if (action) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = action.label;
    b.addEventListener('click', () => { t.remove(); action.fn(); });
    t.appendChild(b);
  }
  document.body.appendChild(t);
  setTimeout(() => t.remove(), action ? 4000 : 2200);
}

/* ---------------- Sacola (carrinho) ---------------- */
// Fica salva no navegador (localStorage). Cada item: produto + tamanho + quantidade,
// com uma cópia de título/preço/foto para aparecer mesmo antes do catálogo carregar.
const CART_KEY = 'petitbelo:sacola';
const MAX_QTY = 20;

const cart = {
  items: [],
  load() {
    try {
      const raw = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      this.items = Array.isArray(raw) ? raw.filter((i) => i && i.id && i.qty > 0) : [];
    } catch {
      this.items = [];
    }
  },
  save() {
    try { localStorage.setItem(CART_KEY, JSON.stringify(this.items)); } catch { /* modo privado */ }
    renderCartCount();
    if (!$('[data-cart]').hidden) renderCart();
  },
  key: (id, size) => `${id}|${size || ''}`,
  find(key) { return this.items.find((i) => this.key(i.id, i.size) === key); },
  add(p, size) {
    const it = this.find(this.key(p.id, size));
    if (it) it.qty = Math.min(MAX_QTY, it.qty + 1);
    else this.items.push({ id: p.id, size: size || '', qty: 1, title: p.title, code: p.code || '', price: p.price, image: p.images[0] || '' });
    this.save();
    bumpCartCount();
  },
  setQty(key, qty) {
    const it = this.find(key);
    if (!it) return;
    if (qty <= 0) this.items = this.items.filter((i) => i !== it);
    else it.qty = Math.min(MAX_QTY, qty);
    this.save();
  },
  remove(key) { this.setQty(key, 0); },
  clear() { this.items = []; this.save(); },
  // Atualiza título/preço/foto com o catálogo atual
  sync() {
    if (!state.data) return;
    let changed = false;
    for (const it of this.items) {
      const p = state.data.products.find((x) => x.id === it.id);
      if (!p) continue;
      const fresh = { title: p.title, code: p.code || '', price: p.price, image: p.images[0] || '' };
      for (const k in fresh) if (it[k] !== fresh[k]) { it[k] = fresh[k]; changed = true; }
    }
    if (changed) this.save();
    else { renderCartCount(); if (!$('[data-cart]').hidden) renderCart(); }
  },
  // Itens com a situação atual: indisponível se saiu do catálogo ou esgotou
  lines() {
    return this.items.map((it) => {
      const p = state.data ? state.data.products.find((x) => x.id === it.id) : null;
      const unavailable = state.data ? !p || p.soldOut : false;
      const reason = !state.data ? '' : !p ? 'Saiu do catálogo' : p.soldOut ? 'Esgotado no momento' : '';
      return { ...it, key: this.key(it.id, it.size), unavailable, reason };
    });
  },
  count() { return this.items.reduce((n, i) => n + i.qty, 0); },
};

function renderCartCount() {
  const n = cart.count();
  const el = $('[data-cart-count]');
  el.hidden = !n;
  el.textContent = n > 99 ? '99+' : n;
  $('[data-open-cart]').setAttribute('aria-label', n ? `Abrir sacola, ${n} ${n === 1 ? 'item' : 'itens'}` : 'Abrir sacola');
}

function bumpCartCount() {
  const el = $('[data-cart-count]');
  el.classList.remove('bump');
  void el.offsetWidth;
  el.classList.add('bump');
}

function cartMessage(lines) {
  const ok = lines.filter((l) => !l.unavailable);
  const priced = ok.filter((l) => l.price != null);
  const total = priced.reduce((s, l) => s + l.price * l.qty, 0);
  const consult = ok.length - priced.length;
  const body = ok
    .map((l, i) => {
      const parts = [l.size ? `Tamanho: ${l.size}` : '', `Qtd: ${l.qty}`, l.price != null ? money(l.price * l.qty) : 'Valor a consultar'].filter(Boolean);
      return `${i + 1}. *${l.title}*${l.code ? ` (${l.code})` : ''}\n    ${parts.join(' · ')}`;
    })
    .join('\n');
  const n = ok.reduce((s, l) => s + l.qty, 0);
  return (
    `Olá, Petit Belo! 💕 Quero fazer este pedido:\n\n${body}\n\n` +
    `*${n} ${n === 1 ? 'peça' : 'peças'} · Total: ${money(total)}*${consult ? ` + ${consult} ${consult === 1 ? 'item' : 'itens'} a consultar` : ''}`
  );
}

function renderCart() {
  const body = $('[data-cart-body]');
  const foot = $('[data-cart-foot]');
  const lines = cart.lines();

  if (!lines.length) {
    body.innerHTML = `
      <div class="cart__empty">
        ${BAG_ICON}
        <p><strong>Sua sacola está vazia</strong></p>
        <p>Abra um produto e toque em “Adicionar à sacola”.</p>
        <a class="btn btn--ghost" href="#catalogo" data-close-cart>Ver catálogo</a>
      </div>`;
    foot.innerHTML = '';
    return;
  }

  body.innerHTML = `<ul class="cart__list">${lines
    .map(
      (l) => `
      <li class="ci ${l.unavailable ? 'ci--off' : ''}">
        <a class="ci__img" href="#/p/${esc(l.id)}" data-close-cart>${l.image ? imgTag(l.image, 200, l.title) : ICONS.outros}</a>
        <div class="ci__info">
          <a class="ci__title" href="#/p/${esc(l.id)}" data-close-cart>${esc(l.title)}</a>
          <p class="ci__meta">${[l.code ? `Cód. ${esc(l.code)}` : '', l.size ? `Tam. ${esc(l.size)}` : ''].filter(Boolean).join(' · ')}</p>
          ${l.reason ? `<p class="ci__warn">${l.reason}. Não vai no pedido.</p>` : `<p class="ci__price">${l.price != null ? money(l.price * l.qty) : 'Consulte'}</p>`}
        </div>
        <div class="ci__actions">
          ${
            l.unavailable
              ? ''
              : `<div class="qty" role="group" aria-label="Quantidade de ${esc(l.title)}">
                  <button type="button" data-qty="${esc(l.key)}" data-step="-1" aria-label="Diminuir">−</button>
                  <span aria-live="polite">${l.qty}</span>
                  <button type="button" data-qty="${esc(l.key)}" data-step="1" aria-label="Aumentar" ${l.qty >= MAX_QTY ? 'disabled' : ''}>+</button>
                </div>`
          }
          <button type="button" class="ci__remove" data-remove="${esc(l.key)}">Remover</button>
        </div>
      </li>`
    )
    .join('')}</ul>`;

  const ok = lines.filter((l) => !l.unavailable);
  const total = ok.filter((l) => l.price != null).reduce((s, l) => s + l.price * l.qty, 0);
  const consult = ok.some((l) => l.price == null);
  const n = ok.reduce((s, l) => s + l.qty, 0);
  foot.innerHTML = `
    <div class="cart__total"><span>Total${n ? ` · ${n} ${n === 1 ? 'peça' : 'peças'}` : ''}</span><strong>${money(total)}</strong></div>
    ${consult ? '<p class="cart__note">Alguns itens estão com valor a consultar.</p>' : ''}
    <a class="btn btn--wa" target="_blank" rel="noopener" ${ok.length ? `href="${waLink(cartMessage(lines))}"` : 'aria-disabled="true"'}>${WA_ICON}Finalizar pelo WhatsApp</a>
    <p class="cart__note">A loja confirma disponibilidade, frete e pagamento com você.</p>
    <button type="button" class="cart__clear" data-clear-cart>Esvaziar sacola</button>`;
}

function openCart() {
  if (!$('[data-sheet]').hidden) closeProduct();
  toggleDrawer(false);
  renderCart();
  const c = $('[data-cart]');
  c.hidden = false;
  document.body.classList.add('lock');
  $('[data-cart-panel]').focus({ preventScroll: true });
}

function closeCart() {
  const c = $('[data-cart]');
  if (c.hidden) return;
  c.hidden = true;
  document.body.classList.remove('lock');
}

/* ---------------- Router ---------------- */
function route() {
  if (!state.data) return;
  const h = location.hash;
  const p = h.match(/^#\/p\/([\w-]+)/);
  const c = h.match(/^#\/c\/([\w-]+)/);
  if (p) {
    renderGrid();
    openProduct(p[1]);
    return;
  }
  closeProduct(true);
  if (c) {
    state.cat = state.data.categories.some((x) => x.slug === c[1]) ? c[1] : 'todos';
    state.q = '';
    $$('[data-search]').forEach((i) => (i.value = ''));
    renderGrid();
    document.getElementById('catalogo').scrollIntoView({ behavior: 'smooth' });
    return;
  }
  renderGrid();
}

/* ---------------- Events ---------------- */
function bind() {
  window.addEventListener('hashchange', route);

  document.addEventListener('click', (e) => {
    const wa = e.target.closest('[data-wa]');
    if (wa) {
      e.preventDefault();
      window.open(waLink('Olá, Petit Belo! Vim pelo site e quero ver as novidades 💕'), '_blank', 'noopener');
    }
    const chip = e.target.closest('[data-cat]');
    if (chip) {
      const slug = chip.dataset.cat;
      history.replaceState(null, '', slug === 'todos' ? '#/' : `#/c/${slug}`);
      state.cat = slug;
      renderGrid();
    }
    // "Início" e o logo: volta ao banner principal mesmo se o endereço já for #/
    if (e.target.closest('[data-home]')) {
      e.preventDefault();
      closeProduct(true);
      closeCart();
      toggleDrawer(false);
      if (location.hash && location.hash !== '#/') history.pushState(null, '', '#/');
      document.getElementById('inicio').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (e.target.closest('[data-close-sheet]')) closeProduct();
    if (e.target.closest('[data-clear-filters]')) clearFilters();
    if (e.target.closest('[data-open-cart]')) openCart();
    if (e.target.closest('[data-close-cart]')) closeCart();
    const q = e.target.closest('[data-qty]');
    if (q) {
      const it = cart.find(q.dataset.qty);
      if (it) cart.setQty(q.dataset.qty, it.qty + Number(q.dataset.step));
    }
    const rm = e.target.closest('[data-remove]');
    if (rm) cart.remove(rm.dataset.remove);
    if (e.target.closest('[data-clear-cart]') && confirm('Tirar todos os itens da sacola?')) cart.clear();
    if (e.target.closest('[data-open-drawer]')) toggleDrawer(true);
    if (e.target.closest('[data-close-drawer]')) toggleDrawer(false);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeCart(); closeProduct(); toggleDrawer(false); }
  });

  let t;
  $$('[data-search]').forEach((input) =>
    input.addEventListener('input', () => {
      clearTimeout(t);
      t = setTimeout(() => {
        state.q = input.value.trim();
        $$('[data-search]').forEach((i) => i !== input && (i.value = input.value));
        if (state.q) state.cat = 'todos';
        if (state.data) renderGrid();
      }, 180);
    })
  );
  $$('[data-search]').forEach((input) =>
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { toggleDrawer(false); document.getElementById('catalogo').scrollIntoView({ behavior: 'smooth' }); }
    })
  );

  $('[data-sort]').addEventListener('change', (e) => { state.sort = e.target.value; renderGrid(); });

  const header = $('.header');
  window.addEventListener('scroll', () => header.classList.toggle('is-scrolled', scrollY > 8), { passive: true });

  $('[data-year]').textContent = new Date().getFullYear();

  window.addEventListener('storage', (e) => {
    if (e.key === CART_KEY) { cart.load(); renderCartCount(); if (!$('[data-cart]').hidden) renderCart(); }
  });
}

function toggleDrawer(open) {
  const d = $('#drawer');
  if (open === !d.hidden) return;
  d.hidden = !open;
  $('[data-open-drawer]').setAttribute('aria-expanded', String(open));
  document.body.classList.toggle('lock', open);
}

cart.load();
renderCartCount();
bind();
load();
