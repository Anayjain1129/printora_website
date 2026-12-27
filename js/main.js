/**
 * PRINTORA - Main JavaScript
 * Handles: config, products, cart, UI interactions, hero animation,
 * custom form, and shared components across pages.
 */
(function () {
  'use strict';

  const CONFIG = window.PRINTORA_CONFIG || {};
  const STORAGE_KEY = 'printora_cart';
  const WISHLIST_KEY = 'printora_wishlist';

  /* -------------------- Utilities -------------------- */
  const qs = (s, ctx = document) => ctx.querySelector(s);
  const qsa = (s, ctx = document) => Array.from(ctx.querySelectorAll(s));
  const money = (n) => `Rs. ${Number(n).toLocaleString('en-IN')}`;
  const slugify = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const getParam = (key) => new URLSearchParams(window.location.search).get(key);
  const isPhotoFile = (path) => /\.(webp|jpe?g|png|avif)(\?|$)/i.test(path || '');

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function waLink(message) {
    const num = (CONFIG.whatsappNumber || '').replace(/\D/g, '');
    const text = encodeURIComponent(message);
    if (!num || num.includes('X')) {
      // Fallback: open WhatsApp without number (user can pick contact) or show notice
      return `https://wa.me/?text=${text}`;
    }
    return `https://wa.me/${num}?text=${text}`;
  }

  function toast(msg) {
    let el = qs('.toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 2400);
  }

  /* -------------------- Products -------------------- */
  let PRODUCTS = [];

  async function loadProducts() {
    // Try fetching products.json (works on a server / Live Server / deployed)
    try {
      const res = await fetch('/products.json', { cache: 'no-store' });
      if (res.ok) {
        PRODUCTS = await res.json();
        return PRODUCTS;
      }
    } catch (e) { /* fallback below */ }
    // Fallback for file:// opening
    if (window.PRINTORA_PRODUCTS) {
      PRODUCTS = window.PRINTORA_PRODUCTS;
    }
    return PRODUCTS;
  }

  function getBasePath() {
    // Clean URLs are served from root-absolute paths (/, /shop, /refund, ...)
    return '/';
  }

  function getProductById(id) {
    return PRODUCTS.find(p => p.id === id);
  }

  /* -------------------- Cart (localStorage) -------------------- */
  function getCart() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
    catch { return []; }
  }
  function saveCart(cart) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    updateCartCount();
    renderCartDrawer();
  }
  function cartCount() {
    return getCart().reduce((s, i) => s + i.qty, 0);
  }
  function cartTotal() {
    return getCart().reduce((s, i) => s + (i.salePrice || i.price) * i.qty, 0);
  }
  function updateCartCount() {
    const count = cartCount();
    qsa('#cartCount, .cart-count').forEach(el => {
      el.textContent = count;
      el.classList.toggle('show', count > 0);
    });
  }

  function addToCart(item) {
    const cart = getCart();
    const custom = (item.customText || '').toString().trim();
    const key = `${item.id}__${item.colour || 'default'}__${item.size || 'default'}__${custom.toLowerCase()}`;
    const existing = cart.find(i => i.key === key);
    if (existing) {
      existing.qty += item.qty || 1;
    } else {
      cart.push({
        key,
        id: item.id,
        name: item.name,
        price: item.price,
        salePrice: item.salePrice,
        colour: item.colour || '',
        colourName: item.colourName || '',
        size: item.size || '',
        customText: custom,
        image: item.image || '',
        qty: item.qty || 1
      });
    }
    saveCart(cart);
    openCart();
    toast('Added to cart');
  }

  function updateQty(key, delta) {
    const cart = getCart();
    const item = cart.find(i => i.key === key);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      saveCart(cart.filter(i => i.key !== key));
    } else {
      saveCart(cart);
    }
  }

  function removeFromCart(key) {
    saveCart(getCart().filter(i => i.key !== key));
  }

  /* -------------------- Wishlist (localStorage) -------------------- */
  function getWishlist() {
    try { return JSON.parse(localStorage.getItem(WISHLIST_KEY)) || []; }
    catch { return []; }
  }
  function toggleWishlist(id) {
    const list = getWishlist();
    const idx = list.indexOf(id);
    if (idx > -1) list.splice(idx, 1); else list.push(id);
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(list));
    // update buttons
    qsa(`[data-wish="${CSS.escape(id)}"]`).forEach(btn => {
      btn.classList.toggle('wished', list.includes(id));
      btn.setAttribute('aria-pressed', list.includes(id) ? 'true' : 'false');
      btn.setAttribute('aria-label', list.includes(id) ? 'Remove from wishlist' : 'Add to wishlist');
    });
    toast(idx > -1 ? 'Removed from wishlist' : 'Saved to wishlist');
    return list.includes(id);
  }
  function isWished(id) { return getWishlist().includes(id); }

  /* -------------------- Cart Drawer -------------------- */
  function buildCartDrawer() {
    if (qs('#cartDrawer')) return;
    const drawer = document.createElement('div');
    drawer.id = 'cartDrawer';
    drawer.className = 'cart-drawer';
    drawer.setAttribute('aria-hidden', 'true');
    drawer.innerHTML = `
      <div class="cart-overlay" id="cartOverlay"></div>
      <aside class="cart-panel" role="dialog" aria-modal="true" aria-label="Your cart">
        <div class="cart-header">
          <h2>Your cart</h2>
          <button class="icon-btn" id="cartClose" aria-label="Close cart">
            <svg viewBox="0 0 24 24"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>
          </button>
        </div>
        <div class="cart-body" id="cartBody"></div>
        <div class="cart-footer">
          <div class="cart-total-row">
            <span>Subtotal</span>
            <span id="cartSubtotal">Rs. 0</span>
          </div>
          <p class="cart-note">Shipping calculated at confirmation. Free shipping above Rs. ${CONFIG.freeShippingAbove || 999}.</p>
          <button class="btn btn-primary btn-block" id="checkoutBtn">Place order on WhatsApp</button>
          <p class="cart-note small">No online payment is collected on this site. We'll confirm your order on WhatsApp and share payment options (UPI / Razorpay link) manually. <span class="muted">Razorpay/Shopify can be plugged in later.</span></p>
        </div>
      </aside>
    `;
    document.body.appendChild(drawer);

    qs('#cartOverlay').addEventListener('click', closeCart);
    qs('#cartClose').addEventListener('click', closeCart);
    qs('#checkoutBtn').addEventListener('click', checkoutWhatsApp);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { closeCart(); closeQuickView(); closeMobileNav(); }
    });
  }

  function renderCartDrawer() {
    const body = qs('#cartBody');
    const subtotal = qs('#cartSubtotal');
    if (!body) return;
    const cart = getCart();
    if (cart.length === 0) {
      body.innerHTML = `
        <div class="cart-empty">
          <div class="cart-empty-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M6 8V6a6 6 0 1 1 12 0v2"/><path d="M3 8h18l-1 13H4L3 8z"/></svg>
          </div>
          <p class="cart-empty-title">Your cart is empty</p>
          <p class="cart-empty-text">Looks like you haven't added anything yet. Let's find something you'll love.</p>
          <a href="${getBasePath()}shop" class="btn btn-primary btn-sm">Start shopping</a>
        </div>`;
      if (subtotal) subtotal.textContent = money(0);
      return;
    }

    body.innerHTML = cart.map(item => `
      <div class="cart-item">
        <div class="cart-item-img ${isPhotoFile(item.image) ? 'is-photo' : ''}">
          <img src="${getBasePath()}${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" loading="lazy">
        </div>
        <div class="cart-item-info">
          <p class="cart-item-name">${escapeHtml(item.name)}</p>
          <p class="cart-item-variant">${[item.colourName, item.size].filter(Boolean).map(escapeHtml).join(' / ') || 'Standard'}</p>
          ${item.customText ? `<p class="cart-item-variant cart-item-custom">Details: ${escapeHtml(item.customText)}</p>` : ''}
          <p class="cart-item-price">${money(item.salePrice || item.price)}</p>
          <div class="cart-qty">
            <button class="qty-btn" data-qty-dec="${escapeHtml(item.key)}" aria-label="Decrease quantity">−</button>
            <span class="qty-num">${item.qty}</span>
            <button class="qty-btn" data-qty-inc="${escapeHtml(item.key)}" aria-label="Increase quantity">+</button>
          </div>
        </div>
        <button class="cart-remove" data-remove="${escapeHtml(item.key)}" aria-label="Remove ${escapeHtml(item.name)}">
          <svg viewBox="0 0 24 24"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>
        </button>
      </div>
    `).join('');

    if (subtotal) subtotal.textContent = money(cartTotal());

    body.querySelectorAll('[data-qty-dec]').forEach(b => b.addEventListener('click', () => updateQty(b.dataset.qtyDec, -1)));
    body.querySelectorAll('[data-qty-inc]').forEach(b => b.addEventListener('click', () => updateQty(b.dataset.qtyInc, 1)));
    body.querySelectorAll('[data-remove]').forEach(b => b.addEventListener('click', () => removeFromCart(b.dataset.remove)));
  }

  function openCart() {
    buildCartDrawer();
    renderCartDrawer();
    const drawer = qs('#cartDrawer');
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function closeCart() {
    const drawer = qs('#cartDrawer');
    if (!drawer) return;
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function checkoutWhatsApp() {
    const cart = getCart();
    if (cart.length === 0) { toast('Your cart is empty'); return; }
    const lines = cart.map((i, idx) => {
      const variant = [i.colourName, i.size].filter(Boolean).join(', ');
      const custom = i.customText ? ` | Details: ${i.customText}` : '';
      return `${idx + 1}. ${i.name}${variant ? ` (${variant})` : ''} x ${i.qty} - ${money((i.salePrice || i.price) * i.qty)}${custom}`;
    });
    const total = cartTotal();
    const msg = `Hi Printora! I'd like to place an order:\n\n${lines.join('\n')}\n\nSubtotal: ${money(total)}\n\nName:\nDelivery pincode:\nAddress:\n\nPlease confirm availability and payment details. Thank you!`;
    window.open(waLink(msg), '_blank');
  }

﻿  /* -------------------- Mobile nav -------------------- */
  function initMobileNav() {
    const toggle = qs('#mobileToggle');
    const mobileNav = qs('#mobileNav');
    if (!toggle || !mobileNav) return;
    toggle.addEventListener('click', () => {
      const open = mobileNav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      mobileNav.setAttribute('aria-hidden', open ? 'false' : 'true');
      toggle.innerHTML = open
        ? '<svg viewBox="0 0 24 24"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>'
        : '<svg viewBox="0 0 24 24"><line x1="3" y1="7" x2="21" y2="7"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="17" x2="21" y2="17"/></svg>';
    });
    qsa('a', mobileNav).forEach(a => a.addEventListener('click', closeMobileNav));
  }
  function closeMobileNav() {
    const toggle = qs('#mobileToggle');
    const mobileNav = qs('#mobileNav');
    if (!mobileNav) return;
    mobileNav.classList.remove('open');
    mobileNav.setAttribute('aria-hidden', 'true');
    if (toggle) {
      toggle.setAttribute('aria-expanded', 'false');
      toggle.innerHTML = '<svg viewBox="0 0 24 24"><line x1="3" y1="7" x2="21" y2="7"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="17" x2="21" y2="17"/></svg>';
    }
  }

  /* -------------------- Scroll progress bar -------------------- */
  function initScrollProgress() {
    const bar = qs('#scrollProgressBar');
    if (!bar) return;
    const onScroll = () => {
      const h = document.documentElement;
      const max = h.scrollHeight - h.clientHeight;
      const pct = max > 0 ? (h.scrollTop / max) * 100 : 0;
      bar.style.width = pct + '%';
      bar.classList.toggle('active', pct > 0.5);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* -------------------- Hero layer-by-layer animation -------------------- */
  function initHeroPrint() {
    const layers = qsa('.print-layer');
    const nozzle = qs('#printNozzle');
    const scanline = qs('#printScanline');
    const layerCount = qs('#layerCount');
    const statusText = qs('#printStatusText');
    if (!layers.length) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      layers.forEach(l => { l.style.opacity = '1'; l.style.transform = 'none'; l.classList.add('built'); });
      if (nozzle) nozzle.style.display = 'none';
      if (scanline) scanline.style.display = 'none';
      if (statusText) statusText.innerHTML = 'Printed with care, layer by layer';
      return;
    }

    let current = 0;
    const total = layers.length;

    function showLayer(i) {
      layers.forEach((l, idx) => {
        if (idx <= i) l.classList.add('built');
        else l.classList.remove('built');
      });
      if (layerCount) layerCount.textContent = Math.min(i + 1, total);
      if (nozzle) {
        const yMap = [140,130,120,110,100,90,80,70,110,60];
        const y = yMap[i] !== undefined ? yMap[i] : 60;
        const x = 60 + (i % 2 === 0 ? 0 : 80);
        nozzle.style.transform = 'translate(' + (x - 100) + 'px,' + (y - 50) + 'px)';
      }
      if (scanline) {
        const progress = (i + 1) / total;
        scanline.style.bottom = (15 + progress * 55) + '%';
        scanline.style.opacity = '1';
      }
    }

    function run() {
      current = 0;
      layers.forEach(l => l.classList.remove('built'));
      if (statusText) statusText.innerHTML = 'Printing layer <span id="layerCount">1</span> of ' + total;
      const countEl = () => qs('#layerCount');

      const interval = setInterval(() => {
        showLayer(current);
        const c = countEl();
        if (c) c.textContent = Math.min(current + 1, total);
        current++;
        if (current >= total) {
          clearInterval(interval);
          if (statusText) statusText.innerHTML = 'Print complete <span class="print-done">✓</span>';
          if (nozzle) nozzle.style.transform = 'translate(60px, -30px)';
          if (scanline) scanline.style.opacity = '0';
          setTimeout(run, 3200);
        }
      }, 650);
    }

    const hero = qs('.hero');
    if ('IntersectionObserver' in window && hero) {
      let started = false;
      const obs = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && !started) { started = true; run(); }
      }, { threshold: 0.2 });
      obs.observe(hero);
    } else {
      run();
    }
  }


﻿  /* -------------------- Product card rendering -------------------- */
  function productCard(p) {
    const base = getBasePath();
    const wished = isWished(p.id);
    const hasSale = p.salePrice && p.salePrice < p.price;
    const pct = hasSale ? Math.round((1 - p.salePrice / p.price) * 100) : 0;
    const badge = p.badge ? `<span class="product-badge ${hasSale ? 'badge-sale' : ''}">${escapeHtml(p.badge)}</span>` : '';
    const swatches = (p.colours || []).slice(0, 4).map((c, i) => {
      const name = (p.colourNames && p.colourNames[i]) || 'Colour';
      const active = i === 0 ? 'active' : '';
      return `<button class="swatch ${active}" data-swatch="${c}" data-name="${escapeHtml(name)}" data-pid="${p.id}" style="--swatch:${c}" aria-label="${escapeHtml(name)}" aria-pressed="${i===0?'true':'false'}"></button>`;
    }).join('');

    return `
      <article class="product-card" data-product-id="${p.id}" data-category="${escapeHtml(p.category)}">
        <div class="product-media">
          <a href="${base}product?id=${encodeURIComponent(p.id)}" class="product-media-link" aria-label="View ${escapeHtml(p.name)}">
            <div class="product-visual ${isPhotoFile(p.images[0]) ? 'is-photo tint-active' : ''}" data-visual-for="${p.id}" style="--tint:${(p.colours&&p.colours[0]) || '#e8e0d6'}">
              <img src="${base}${escapeHtml(p.images[0])}" alt="${escapeHtml(p.name)}" loading="lazy">
            </div>
          </a>
          ${badge}
          ${hasSale ? `<span class="product-badge badge-pct">-${pct}%</span>` : ''}
          <button class="wish-btn ${wished ? 'wished' : ''}" data-wish="${p.id}" aria-label="${wished ? 'Remove from wishlist' : 'Add to wishlist'}" aria-pressed="${wished ? 'true' : 'false'}">
            <svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.5-10.2-8.7C-0.4 8.6 1 4.6 4.2 2.8 6.8 1.3 10 2 12 4.2c2-2.2 5.2-2.9 7.8-1.4 3.2 1.8 4.6 5.8 2.4 9.5C19.5 16.5 12 21 12 21z"/></svg>
          </button>
          <button class="quick-view-btn" data-quick="${p.id}">Quick view</button>
        </div>
        <div class="product-info">
          <p class="product-category">${escapeHtml(p.category)}</p>
          <h3 class="product-name"><a href="${base}product?id=${encodeURIComponent(p.id)}">${escapeHtml(p.name)}</a></h3>
          <div class="product-price">
            <span class="price-current">${money(p.salePrice || p.price)}</span>
            ${hasSale ? `<span class="price-compare">${money(p.price)}</span>` : ''}
          </div>
          <div class="product-swatches" aria-label="Available colours">
            ${swatches}
          </div>
        </div>
      </article>
    `;
  }

  function bindProductCardEvents(container) {
    // Wishlist
    qsa('[data-wish]', container).forEach(btn => {
      btn.addEventListener('click', (e) => { e.preventDefault(); toggleWishlist(btn.dataset.wish); });
    });
    // Swatches recolour the product visual
    qsa('[data-swatch]', container).forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const pid = btn.dataset.pid;
        const colour = btn.dataset.swatch;
        const card = btn.closest('.product-card');
        if (!card) return;
        qsa(`[data-pid="${CSS.escape(pid)}"]`, card).forEach(s => { s.classList.remove('active'); s.setAttribute('aria-pressed', 'false'); });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed', 'true');
        const visual = qs(`[data-visual-for="${CSS.escape(pid)}"]`, card);
        if (visual) {
          visual.style.setProperty('--tint', colour);
          visual.classList.add('tint-active');
        }
        // store selected colour on card for quick add
        card.dataset.selectedColour = colour;
        card.dataset.selectedColourName = btn.dataset.name || '';
      });
    });
    // Quick view
    qsa('[data-quick]', container).forEach(btn => {
      btn.addEventListener('click', (e) => { e.preventDefault(); openQuickView(btn.dataset.quick); });
    });
  }

  /* -------------------- Quick view modal -------------------- */
  function buildQuickView() {
    if (qs('#quickView')) return;
    const modal = document.createElement('div');
    modal.id = 'quickView';
    modal.className = 'qv-modal';
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML = `
      <div class="qv-overlay" id="qvOverlay"></div>
      <div class="qv-panel" role="dialog" aria-modal="true" aria-label="Quick view">
        <button class="icon-btn qv-close" id="qvClose" aria-label="Close quick view">
          <svg viewBox="0 0 24 24"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>
        </button>
        <div class="qv-content" id="qvContent"></div>
      </div>`;
    document.body.appendChild(modal);
    qs('#qvOverlay').addEventListener('click', closeQuickView);
    qs('#qvClose').addEventListener('click', closeQuickView);
  }

  function openQuickView(id) {
    const p = getProductById(id);
    if (!p) return;
    buildQuickView();
    const modal = qs('#quickView');
    const content = qs('#qvContent');
    const base = getBasePath();
    const hasSale = p.salePrice && p.salePrice < p.price;
    const colours = (p.colours || []).map((c, i) => {
      const name = (p.colourNames && p.colourNames[i]) || 'Colour';
      return `<button class="swatch ${i===0?'active':''}" data-qv-swatch="${c}" data-qv-name="${escapeHtml(name)}" style="--swatch:${c}" aria-label="${escapeHtml(name)}" aria-pressed="${i===0?'true':'false'}"></button>`;
    }).join('');

    content.innerHTML = `
      <div class="qv-media">
        <div class="product-visual tint-active ${isPhotoFile(p.images[0]) ? 'is-photo' : ''}" id="qvVisual" style="--tint:${(p.colours&&p.colours[0])||'#e8e0d6'}">
          <img src="${base}${escapeHtml(p.images[0])}" alt="${escapeHtml(p.name)}">
        </div>
      </div>
      <div class="qv-details">
        <p class="product-category">${escapeHtml(p.category)}</p>
        <h2 class="qv-title">${escapeHtml(p.name)}</h2>
        <div class="product-price">
          <span class="price-current">${money(p.salePrice || p.price)}</span>
          ${hasSale ? `<span class="price-compare">${money(p.price)}</span>` : ''}
        </div>
        <p class="qv-desc">${escapeHtml(p.description)}</p>
        <div class="qv-option">
          <span class="qv-option-label">Colour: <strong id="qvColourName">${escapeHtml((p.colourNames&&p.colourNames[0])||'Default')}</strong></span>
          <div class="product-swatches">${colours}</div>
        </div>
        <div class="qv-actions">
          <div class="qty-control">
            <button class="qty-btn" id="qvDec" aria-label="Decrease quantity">−</button>
            <span class="qty-num" id="qvQty">1</span>
            <button class="qty-btn" id="qvInc" aria-label="Increase quantity">+</button>
          </div>
          <button class="btn btn-primary" id="qvAdd">Add to cart</button>
        </div>
        <a class="qv-link" href="${base}product?id=${encodeURIComponent(p.id)}">View full details →</a>
      </div>`;

    let selectedColour = (p.colours && p.colours[0]) || '';
    let selectedColourName = (p.colourNames && p.colourNames[0]) || '';
    let qty = 1;

    qsa('[data-qv-swatch]', content).forEach(btn => {
      btn.addEventListener('click', () => {
        qsa('[data-qv-swatch]', content).forEach(s => { s.classList.remove('active'); s.setAttribute('aria-pressed','false'); });
        btn.classList.add('active');
        btn.setAttribute('aria-pressed','true');
        selectedColour = btn.dataset.qvSwatch;
        selectedColourName = btn.dataset.qvName;
        qs('#qvColourName').textContent = selectedColourName;
        const v = qs('#qvVisual');
        v.style.setProperty('--tint', selectedColour);
      });
    });
    qs('#qvDec').addEventListener('click', () => { if (qty > 1) { qty--; qs('#qvQty').textContent = qty; } });
    qs('#qvInc').addEventListener('click', () => { qty++; qs('#qvQty').textContent = qty; });
    qs('#qvAdd').addEventListener('click', () => {
      addToCart({ id: p.id, name: p.name, price: p.price, salePrice: p.salePrice, colour: selectedColour, colourName: selectedColourName, image: p.images[0], qty });
      closeQuickView();
    });

    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeQuickView() {
    const modal = qs('#quickView');
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    if (!qs('#cartDrawer.open')) document.body.style.overflow = '';
  }


﻿  /* -------------------- Home page renderers -------------------- */
  function renderBestSellers() {
    const grid = qs('#bestSellerGrid');
    if (!grid) return;
    const items = PRODUCTS.filter(p => p.tags && p.tags.includes('bestseller')).slice(0, 8);
    const list = items.length >= 4 ? items : PRODUCTS.slice(0, 8);
    grid.innerHTML = list.map(productCard).join('');
    bindProductCardEvents(grid);
  }

  function renderCategoryTiles() {
    const grid = qs('#categoryGrid');
    if (!grid) return;
    const cats = [
      { name: 'Desk & Organisers', desc: 'Tidy, but make it nice', img: 'assets/images/cat-desk.svg', link: 'shop?category=Desk%20%26%20Organisers' },
      { name: 'Lamps & Decor', desc: 'Warm glows, cosy corners', img: 'assets/images/cat-lamps.svg', link: 'shop?category=Lamps%20%26%20Decor' },
      { name: 'Keychains & Name Tags', desc: 'Small, personal, perfect', img: 'assets/images/cat-keychains.svg', link: 'shop?category=Keychains%20%26%20Name%20Tags' },
      { name: 'Gifts', desc: 'For the ones who matter', img: 'assets/images/cat-gifts.svg', link: 'shop?category=Gifts' }
    ];
    grid.innerHTML = cats.map(c => `
      <a class="category-card" href="${getBasePath()}${c.link}">
        <div class="category-media">
          <img src="${getBasePath()}${c.img}" alt="${escapeHtml(c.name)}" loading="lazy">
        </div>
        <div class="category-overlay">
          <p class="category-desc">${escapeHtml(c.desc)}</p>
          <h3 class="category-name">${escapeHtml(c.name)}</h3>
          <span class="category-cta">Shop now <span aria-hidden="true">→</span></span>
        </div>
      </a>`).join('');
  }

  function renderNewLaunches() {
    const grid = qs('#newLaunchGrid');
    if (!grid) return;
    const items = PRODUCTS.filter(p => p.badge === 'New' || p.badge === 'Make it yours').slice(0, 4);
    const list = items.length ? items : PRODUCTS.slice(0, 4);
    grid.innerHTML = list.map(productCard).join('');
    bindProductCardEvents(grid);
  }

  /* -------------------- Shop page -------------------- */
  function initShopPage() {
    const grid = qs('#shopGrid');
    if (!grid) return;

    const catSelect = qs('#filterCategory');
    const sortSelect = qs('#sortBy');
    const searchInput = qs('#searchInput');
    const countEl = qs('#shopCount');

    // Populate categories
    const categories = ['All', ...Array.from(new Set(PRODUCTS.map(p => p.category)))];
    if (catSelect) {
      catSelect.innerHTML = categories.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
      const preset = getParam('category');
      if (preset && categories.includes(preset)) catSelect.value = preset;
    }
    const presetSearch = getParam('q');
    if (presetSearch && searchInput) searchInput.value = presetSearch;

    function render() {
      let list = [...PRODUCTS];
      const cat = catSelect ? catSelect.value : 'All';
      const sort = sortSelect ? sortSelect.value : 'featured';
      const q = searchInput ? searchInput.value.trim().toLowerCase() : '';
      if (cat && cat !== 'All') list = list.filter(p => p.category === cat);
      if (q) list = list.filter(p => (p.name + ' ' + p.category + ' ' + p.description + ' ' + (p.tags||[]).join(' ')).toLowerCase().includes(q));
      if (sort === 'price-low') list.sort((a,b) => (a.salePrice||a.price) - (b.salePrice||b.price));
      if (sort === 'price-high') list.sort((a,b) => (b.salePrice||b.price) - (a.salePrice||a.price));
      if (sort === 'name') list.sort((a,b) => a.name.localeCompare(b.name));
      if (sort === 'newest') list.reverse();

      grid.innerHTML = list.length ? list.map(productCard).join('') : '<div class="empty-state"><p class="empty-title">No products found</p><p>Try a different category or search term.</p></div>';
      if (countEl) countEl.textContent = `${list.length} product${list.length === 1 ? '' : 's'}`;
      bindProductCardEvents(grid);
      // update URL (non-destructive)
      const url = new URL(window.location.href);
      if (cat && cat !== 'All') url.searchParams.set('category', cat); else url.searchParams.delete('category');
      if (q) url.searchParams.set('q', q); else url.searchParams.delete('q');
      window.history.replaceState({}, '', url);
    }

    [catSelect, sortSelect].forEach(el => el && el.addEventListener('change', render));
    if (searchInput) searchInput.addEventListener('input', render);
    render();
  }

  /* -------------------- Product detail page -------------------- */
  function initProductPage() {
    const wrap = qs('#productDetail');
    if (!wrap) return;
    const id = getParam('id');
    const p = getProductById(id) || PRODUCTS[0];
    if (!p) { wrap.innerHTML = '<p>Product not found. <a href="/shop">Back to shop</a></p>'; return; }

    document.title = `${p.name} | Printora`;
    const metaDesc = qs('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', p.description);

    const base = getBasePath();
    const hasSale = p.salePrice && p.salePrice < p.price;
    const colours = (p.colours || []).map((c, i) => {
      const name = (p.colourNames && p.colourNames[i]) || 'Colour';
      return `<button class="swatch swatch-lg ${i===0?'active':''}" data-pd-swatch="${c}" data-pd-name="${escapeHtml(name)}" style="--swatch:${c}" aria-label="${escapeHtml(name)}" aria-pressed="${i===0?'true':'false'}"></button>`;
    }).join('');

    wrap.innerHTML = `
      <div class="pd-gallery">
        <div class="pd-main-visual product-visual tint-active ${isPhotoFile(p.images[0]) ? 'is-photo' : ''}" id="pdVisual" style="--tint:${(p.colours&&p.colours[0])||'#e8e0d6'}">
          <img src="${base}${escapeHtml(p.images[0])}" alt="${escapeHtml(p.name)}" id="pdMainImg">
        </div>
        <div class="pd-thumbs">
          ${(p.images||[]).map((img, i) => `
            <button class="pd-thumb ${i===0?'active':''} ${isPhotoFile(img) ? 'is-photo' : ''}" data-thumb="${base}${escapeHtml(img)}" aria-label="Image ${i+1}">
              <img src="${base}${escapeHtml(img)}" alt="${escapeHtml(p.name)} view ${i+1}" loading="lazy">
            </button>`).join('')}
        </div>
      </div>
      <div class="pd-info">
        <p class="breadcrumb"><a href="/">Home</a> / <a href="/shop">Shop</a> / <a href="/shop?category=${encodeURIComponent(p.category)}">${escapeHtml(p.category)}</a></p>
        <p class="product-category">${escapeHtml(p.category)}</p>
        <h1 class="pd-title">${escapeHtml(p.name)}</h1>
        <div class="product-price pd-price">
          <span class="price-current">${money(p.salePrice || p.price)}</span>
          ${hasSale ? `<span class="price-compare">${money(p.price)}</span>` : ''}
          ${hasSale ? `<span class="pd-save">You save ${money(p.price - p.salePrice)}</span>` : ''}
        </div>
        <p class="pd-desc">${escapeHtml(p.description)}</p>
        ${p.offerText ? `<div class="pd-offer" role="note"><span class="pd-offer-icon" aria-hidden="true">🏷</span><p><strong>Offer:</strong> ${escapeHtml(p.offerText)}</p></div>` : ''}

        <div class="pd-option">
          <span class="pd-option-label">Colour: <strong id="pdColourName">${escapeHtml((p.colourNames&&p.colourNames[0])||'Default')}</strong></span>
          <div class="product-swatches">${colours}</div>
        </div>

        <div class="pd-option">
          <label class="pd-option-label" for="pdSize">Size / variant</label>
          <select id="pdSize" class="pd-select">
            ${(p.sizes && p.sizes.length ? p.sizes.map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('') : '<option value="Standard">Standard</option><option value="Small">Small (where available)</option><option value="Large">Large (where available)</option>')}
          </select>
          <p class="field-hint">Sizes are indicative. For exact dimensions, message us.</p>
        </div>

        ${p.personalizable ? `
        <div class="pd-personalise">
          <p class="pd-option-label">Personalisation</p>
          ${p.id === 'luggage-tag' ? `
            <label class="field-label" for="pdCustomName">Name(s) to print</label>
            <input class="pd-select pd-input" id="pdCustomName" type="text" maxlength="80" placeholder="e.g. Anay / Tag 2: Priya">
            <label class="field-label" for="pdCustomPhone" style="margin-top:10px;">Phone number(s) to print</label>
            <input class="pd-select pd-input" id="pdCustomPhone" type="text" maxlength="40" placeholder="e.g. 98765 43210 / Tag 2: 91234 56789">
            <p class="field-hint">Getting the 2-for-Rs. 279 offer? Add 2 to cart and enter both names & phone numbers above.</p>
          ` : `
            <label class="field-label" for="pdCustomText">Name / text to print (optional)</label>
            <textarea class="pd-select pd-textarea" id="pdCustomText" rows="3" maxlength="120" placeholder="Enter the name or text you'd like printed"></textarea>
            <p class="field-hint">We'll confirm the details with you on WhatsApp after you place the order.</p>
          `}
        </div>` : ''}

        <div class="pd-actions">
          <div class="qty-control">
            <button class="qty-btn" id="pdDec" aria-label="Decrease quantity">−</button>
            <span class="qty-num" id="pdQty">1</span>
            <button class="qty-btn" id="pdInc" aria-label="Increase quantity">+</button>
          </div>
          <button class="btn btn-primary" id="pdAdd">Add to cart</button>
          <button class="wish-btn wish-btn-inline ${isWished(p.id) ? 'wished' : ''}" data-wish="${p.id}" aria-label="Add to wishlist" aria-pressed="${isWished(p.id)?'true':'false'}">
            <svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.5-10.2-8.7C-0.4 8.6 1 4.6 4.2 2.8 6.8 1.3 10 2 12 4.2c2-2.2 5.2-2.9 7.8-1.4 3.2 1.8 4.6 5.8 2.4 9.5C19.5 16.5 12 21 12 21z"/></svg>
          </button>
        </div>

        <div class="pd-delivery">
          <div class="pd-delivery-item"><span class="pd-delivery-icon">🚚</span><span>${escapeHtml(CONFIG.shippingNote || 'Ships across India.')}</span></div>
          <div class="pd-delivery-item"><span class="pd-delivery-icon">🕒</span><span>Made to order. Usually dispatched in 3-5 business days (placeholder).</span></div>
          <div class="pd-delivery-item"><span class="pd-delivery-icon">📦</span><span>Free shipping on orders above Rs. ${CONFIG.freeShippingAbove || 999}.</span></div>
        </div>

        <div class="pd-accordions">
          <details class="accordion">
            <summary class="accordion-trigger">Product details <span class="acc-icon" aria-hidden="true"></span></summary>
            <div class="accordion-body"><p>3D printed with care using quality PLA filament. Minor layer lines are a natural part of the 3D-printing process and make each piece unique. Colours may vary slightly from screen to screen.</p></div>
          </details>
          <details class="accordion">
            <summary class="accordion-trigger">Shipping & returns <span class="acc-icon" aria-hidden="true"></span></summary>
            <div class="accordion-body"><p>We ship across India via Shiprocket / BlueDart partners. Since items are made to order, we accept returns only for damaged or incorrect items. Please see our <a href="/shipping">Shipping</a> and <a href="/refund">Refund</a> policies.</p></div>
          </details>
          <details class="accordion">
            <summary class="accordion-trigger">Need help? <span class="acc-icon" aria-hidden="true"></span></summary>
            <div class="accordion-body"><p>Message us on <a href="${CONFIG.instagramUrl}" target="_blank" rel="noopener">Instagram</a> or <a href="${waLink('Hi Printora! I have a question about ' + p.name)}" target="_blank" rel="noopener">WhatsApp</a>. We're happy to help.</p></div>
          </details>
        </div>
      </div>`;

    // wire up
    let selectedColour = (p.colours && p.colours[0]) || '';
    let selectedColourName = (p.colourNames && p.colourNames[0]) || '';
    let qty = 1;

    qsa('[data-pd-swatch]', wrap).forEach(btn => {
      btn.addEventListener('click', () => {
        qsa('[data-pd-swatch]', wrap).forEach(s => { s.classList.remove('active'); s.setAttribute('aria-pressed','false'); });
        btn.classList.add('active'); btn.setAttribute('aria-pressed','true');
        selectedColour = btn.dataset.pdSwatch;
        selectedColourName = btn.dataset.pdName;
        qs('#pdColourName').textContent = selectedColourName;
        qs('#pdVisual').style.setProperty('--tint', selectedColour);
      });
    });
    qsa('[data-thumb]', wrap).forEach(btn => {
      btn.addEventListener('click', () => {
        qsa('[data-thumb]', wrap).forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const pdVisualEl = qs('#pdVisual');
        const pdMainImgEl = qs('#pdMainImg');
        pdMainImgEl.src = btn.dataset.thumb;
        pdVisualEl.classList.toggle('is-photo', isPhotoFile(btn.dataset.thumb));
      });
    });
    qs('#pdDec').addEventListener('click', () => { if (qty > 1) { qty--; qs('#pdQty').textContent = qty; } });
    qs('#pdInc').addEventListener('click', () => { qty++; qs('#pdQty').textContent = qty; });
    qs('#pdAdd').addEventListener('click', () => {
      const size = qs('#pdSize') ? qs('#pdSize').value : 'Standard';
      const customName = qs('#pdCustomName', wrap);
      const customPhone = qs('#pdCustomPhone', wrap);
      const customText = qs('#pdCustomText', wrap);
      let personalisation = '';
      if (customName || customPhone) {
        const n = customName ? customName.value.trim() : '';
        const ph = customPhone ? customPhone.value.trim() : '';
        if (n || ph) personalisation = `Name: ${n || '-'} | Phone: ${ph || '-'}`;
      } else if (customText) {
        personalisation = customText.value.trim();
      }
      addToCart({ id: p.id, name: p.name, price: p.price, salePrice: p.salePrice, colour: selectedColour, colourName: selectedColourName, size, customText: personalisation, image: p.images[0], qty });
    });
    qsa('[data-wish]', wrap).forEach(btn => btn.addEventListener('click', () => toggleWishlist(btn.dataset.wish)));

    // Related products
    renderRelated(p);
  }

  function renderRelated(current) {
    const grid = qs('#relatedGrid');
    if (!grid) return;
    const items = PRODUCTS.filter(p => p.id !== current.id && p.category === current.category).slice(0, 4);
    const list = items.length >= 2 ? items : PRODUCTS.filter(p => p.id !== current.id).slice(0, 4);
    grid.innerHTML = list.map(productCard).join('');
    bindProductCardEvents(grid);
  }


﻿  /* -------------------- Custom Studio form -------------------- */
  function initCustomForm() {
    const form = qs('#customOrderForm');
    if (!form) return;
    const status = qs('#customFormStatus');

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const name = (data.get('name') || '').toString().trim();
      const phone = (data.get('phone') || '').toString().trim();
      const idea = (data.get('idea') || '').toString().trim();
      const text = (data.get('customText') || '').toString().trim();
      const colour = (data.get('colour') || '').toString().trim();
      const size = (data.get('size') || '').toString().trim();
      const deadline = (data.get('deadline') || '').toString().trim();
      const notes = (data.get('notes') || '').toString().trim();
      const file = data.get('reference');

      if (!name || !phone || !idea) {
        showFormStatus(status, 'Please fill in your name, phone number, and what you want made.', 'error');
        return;
      }

      const msg = `Hi Printora! I'd like a custom 3D print.\n\nName: ${name}\nPhone: ${phone}\nWhat I want: ${idea}\nText/Name on it: ${text || '-'}\nPreferred colour: ${colour || '-'}\nSize: ${size || '-'}\nNeeded by: ${deadline || '-'}\nNotes: ${notes || '-'}\n\n${file && file.name ? '(I will attach the reference image in this chat.)' : ''}\n\nPlease share a quote and timeline. Thank you!`;

      const wa = waLink(msg);
      const ig = CONFIG.instagramUrl || 'https://www.instagram.com/printora.studios/';

      showFormStatus(status, 'Your request is ready! Send it to us on WhatsApp (recommended) or Instagram DM. Attach your reference image in the chat.', 'success');

      // show action buttons
      let actions = qs('#customFormActions');
      if (!actions) {
        actions = document.createElement('div');
        actions.id = 'customFormActions';
        actions.className = 'custom-form-actions';
        form.appendChild(actions);
      }
      actions.innerHTML = `
        <a class="btn btn-primary" href="${wa}" target="_blank" rel="noopener">Send on WhatsApp</a>
        <a class="btn btn-outline" href="${ig}" target="_blank" rel="noopener">Open Instagram DM</a>
        <p class="field-hint">Tip: WhatsApp lets you attach your reference image directly in the chat.</p>`;
      window.open(wa, '_blank');
    });
  }

  function showFormStatus(el, msg, type) {
    if (!el) return;
    el.textContent = msg;
    el.className = 'form-status show ' + (type || '');
  }

  /* -------------------- FAQ accordion (single-open optional) -------------------- */
  function initAccordions() {
    qsa('[data-accordion-group]').forEach(group => {
      const items = qsa('details', group);
      items.forEach(item => {
        item.addEventListener('toggle', () => {
          if (item.open) {
            items.forEach(other => { if (other !== item) other.open = false; });
          }
        });
      });
    });
  }

  /* -------------------- Newsletter (no backend) -------------------- */
  function initNewsletter() {
    const form = qs('#newsletterForm');
    if (!form) return;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = qs('#newsletterEmail', form);
      const email = input ? input.value.trim() : '';
      if (!email) return;
      // No backend: open a WhatsApp/Instagram friendly message or just acknowledge
      const status = qs('#newsletterStatus');
      if (status) {
        status.textContent = 'Thanks! We\'ll keep you posted. (For now this is a demo — connect this form to your email tool when ready.)';
        status.className = 'form-status show success';
      }
      if (input) input.value = '';
    });
  }

  /* -------------------- Contact form (mailto fallback) -------------------- */
  function initContactForm() {
    const form = qs('#contactForm');
    if (!form) return;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const name = (data.get('name')||'').toString().trim();
      const email = (data.get('email')||'').toString().trim();
      const message = (data.get('message')||'').toString().trim();
      if (!name || !message) {
        showFormStatus(qs('#contactStatus'), 'Please add your name and message.', 'error');
        return;
      }
      const subject = encodeURIComponent('Printora website enquiry from ' + name);
      const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\n${message}`);
      const mail = `mailto:${CONFIG.email || 'printorastudios.3d@gmail.com'}?subject=${subject}&body=${body}`;
      showFormStatus(qs('#contactStatus'), 'Opening your email app... You can also message us on WhatsApp or Instagram for a faster reply.', 'success');
      window.location.href = mail;
    });
  }

  /* -------------------- Smooth anchor offset for sticky header -------------------- */
  function initAnchorOffset() {
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute('href');
      if (!id || id === '#') return;
      const target = qs(id);
      if (!target) return;
      e.preventDefault();
      const headerH = qs('.site-header') ? qs('.site-header').offsetHeight : 0;
      const top = target.getBoundingClientRect().top + window.scrollY - headerH - 16;
      window.scrollTo({ top, behavior: 'smooth' });
      history.pushState(null, '', id);
    });
  }

  /* -------------------- Active nav link -------------------- */
  function initActiveNav() {
    const path = window.location.pathname.toLowerCase();
    qsa('.nav-links a, .mobile-nav-links a').forEach(a => {
      const href = (a.getAttribute('href') || '').toLowerCase();
      if (!href || href.startsWith('http') || href.startsWith('#')) return;
      const normalizedHref = href.replace(/\.html$/, '').replace(/\/+$/, '') || '/';
      const isHome = (path === '/' || path === '/index' || path.endsWith('/index.html')) && normalizedHref === '/';
      const match = !isHome && normalizedHref !== '/' &&
        (path === normalizedHref || path.startsWith(normalizedHref + '/'));
      if (isHome || match) a.classList.add('active');
      else if (!isHome) a.classList.remove('active');
    });
  }

  /* -------------------- Theme toggle -------------------- */
  function initThemeToggle() {
    const btn = qs('#themeToggle');
    const root = document.documentElement;
    const sync = (theme) => {
      const dark = theme === 'dark';
      root.dataset.theme = dark ? 'dark' : 'light';
      const meta = qs('#themeColorMeta');
      if (meta) meta.content = dark ? '#131211' : '#fbf8f4';
      if (btn) {
        btn.setAttribute('aria-pressed', String(dark));
        btn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
        btn.title = dark ? 'Switch to light theme' : 'Switch to dark theme';
      }
    };
    sync(root.dataset.theme || 'light');
    if (btn) {
      btn.addEventListener('click', () => {
        const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
        sync(next);
        try { localStorage.setItem('printora-theme', next); } catch (e) {}
      });
    }
    window.addEventListener('storage', (e) => {
      if (e.key === 'printora-theme' && (e.newValue === 'light' || e.newValue === 'dark')) sync(e.newValue);
    });
  }

  /* -------------------- Scroll reveal -------------------- */
  function initReveal() {
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    qsa('.section-head, .category-card, .product-card, .value-card, .insta-tile, .custom-banner-card').forEach(el => {
      el.setAttribute('data-reveal', '');
    });
    document.documentElement.classList.add('js-reveal');
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    qsa('[data-reveal]').forEach(el => observer.observe(el));
  }

  /* -------------------- Giant brand sign (hover-tilted 3D sign) -------------------- */
  function initBrandSign() {
    const slab = qs('#brandSignSlab');
    const text = qs('#brandSignText');
    const sign = qs('.brand-sign');
    if (!slab || !text || !sign) return;
    const stage = slab.parentElement;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const cur = { ry: 0, rz: 0, sx: 0 };
    const target = { ry: 0, rz: 0, sx: 0 };
    let raf = 0;

    function fit() {
      const style = getComputedStyle(stage);
      const pad = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
      const available = stage.clientWidth - pad;
      if (available <= 0) return;
      const base = 100;
      slab.style.fontSize = base + 'px';
      const w1 = text.offsetWidth;
      if (!w1) return;
      let size = base * (available * 0.88) / w1;
      slab.style.fontSize = size.toFixed(2) + 'px';
      const w2 = text.offsetWidth;
      if (w2) slab.style.fontSize = (size * (available * 0.88) / w2).toFixed(2) + 'px';
    }

    function apply() {
      slab.style.transform = 'rotateY(' + cur.ry.toFixed(3) + 'deg) rotateZ(' + cur.rz.toFixed(3) + 'deg) skewX(' + cur.sx.toFixed(3) + 'deg)';
    }

    function tick() {
      let moving = false;
      for (const k in cur) {
        const diff = target[k] - cur[k];
        if (Math.abs(diff) > 0.02) { cur[k] += diff * 0.14; moving = true; }
        else cur[k] = target[k];
      }
      apply();
      if (moving) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
        if (!target.ry && !target.rz && !target.sx) slab.style.transform = '';
      }
    }

    function animate() {
      if (!raf && !reduceMotion.matches) raf = requestAnimationFrame(tick);
    }

    function reset() {
      target.ry = target.rz = target.sx = 0;
      animate();
    }

    function onMove(e) {
      if (reduceMotion.matches || e.pointerType === 'touch') return;
      const r = sign.getBoundingClientRect();
      const nx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      const ny = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      sign.style.setProperty('--mx', (((nx + 1) / 2) * 100).toFixed(1) + '%');
      sign.style.setProperty('--my', (((ny + 1) / 2) * 100).toFixed(1) + '%');
      target.ry = nx * 12;
      target.rz = ny * 2;
      target.sx = (nx * 0.7 - ny * 0.3) * 5;
      animate();
    }

    fit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    window.addEventListener('resize', fit);
    window.addEventListener('load', fit);

    sign.addEventListener('pointermove', onMove);
    sign.addEventListener('pointerleave', reset);
    sign.addEventListener('pointercancel', reset);

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        if (!entries[0].isIntersecting) reset();
      }, { threshold: 0.01 }).observe(sign);
    }

    if (reduceMotion.addEventListener) {
      reduceMotion.addEventListener('change', () => {
        if (reduceMotion.matches) {
          if (raf) { cancelAnimationFrame(raf); raf = 0; }
          cur.ry = cur.rz = cur.sx = 0;
          target.ry = target.rz = target.sx = 0;
          slab.style.transform = '';
        }
      });
    }
  }

  /* -------------------- Init -------------------- */
  ﻿  /* -------------------- Hydrate config-driven content -------------------- */
  function hydrateConfig() {
    // WhatsApp float
    const wa = qs('#waFloat');
    if (wa) wa.href = waLink('Hi Printora! I have a question.');
    // Footer contact
    const waText = qs('#footerWhatsAppText');
    if (waText) { waText.textContent = CONFIG.phoneDisplay || waText.textContent; waText.href = waLink('Hi Printora!'); }
    const waFooter = qs('#footerWhatsApp');
    if (waFooter) waFooter.href = waLink('Hi Printora!');
    const emailA = qs('#footerEmailText');
    if (emailA && CONFIG.email) { emailA.textContent = CONFIG.email; emailA.href = 'mailto:' + CONFIG.email; }
    const emailIcon = qs('#footerEmail');
    if (emailIcon && CONFIG.email) emailIcon.href = 'mailto:' + CONFIG.email;
    const loc = qs('#footerLocation');
    if (loc && CONFIG.city) loc.textContent = CONFIG.city;
    // Any element with data-config
    qsa('[data-config="email"]').forEach(el => { if (CONFIG.email) { el.textContent = CONFIG.email; if (el.tagName==='A') el.href = 'mailto:'+CONFIG.email; } });
    qsa('[data-config="phone"]').forEach(el => { el.textContent = CONFIG.phoneDisplay || ''; if (el.tagName==='A') el.href = waLink('Hi Printora!'); });
    qsa('[data-config="instagram"]').forEach(el => { if (el.tagName==='A') { el.href = CONFIG.instagramUrl; el.textContent = CONFIG.instagramHandle || el.textContent; } });
    qsa('[data-config="city"]').forEach(el => { if (CONFIG.city) el.textContent = CONFIG.city; });
  }

  async function init() {
    initThemeToggle();
    buildCartDrawer();
    updateCartCount();
    initMobileNav();
    hydrateConfig();
    initScrollProgress();
    initAccordions();
    initNewsletter();
    initContactForm();
    initAnchorOffset();
    initActiveNav();
    const customWa = qs('#customWaLink'); if (customWa) customWa.href = waLink('Hi Printora! I have a custom print idea.');
    const contactWa = qs('#contactWhatsApp'); if (contactWa) contactWa.href = waLink('Hi Printora! I have a question.');
    const contactWaBtn = qs('#contactWaBtn'); if (contactWaBtn) contactWaBtn.href = waLink('Hi Printora! I have a question.');


    await loadProducts();

    // Page-specific
    renderBestSellers();
    renderCategoryTiles();
    renderNewLaunches();
    initShopPage();
    initProductPage();
    initCustomForm();
    initHeroPrint();
    initReveal();
    initBrandSign();

    // Re-bind wishlist buttons that may exist outside product cards
    qsa('[data-wish]').forEach(btn => {
      if (btn._wishBound) return;
      btn._wishBound = true;
      btn.addEventListener('click', (e) => { e.preventDefault(); toggleWishlist(btn.dataset.wish); });
    });

    // cart button
    const cartBtn = qs('#cartBtn');
    if (cartBtn) cartBtn.addEventListener('click', openCart);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Expose for inline hooks if needed
  window.Printora = { addToCart, openCart, toggleWishlist, waLink, money, getProductById, loadProducts };
})();

