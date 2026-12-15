/**
 * js/ui-shell.js
 * Shared Navbar, Footer, Cart Drawer, Toast, Clipboard, and Weapon/Gear SVGs.
 */

import { getCart, updateCartQty, clearCart } from './data-loader.js';

export function showToast(message) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.remove('show'), 2600);
}

export async function copyText(text, label = 'Copied') {
  try {
    await navigator.clipboard.writeText(text);
    showToast(`${label}: ${text}`);
  } catch {
    showToast(`${label}: ${text}`);
  }
}

export function formatINR(amount) {
  return `₹${Number(amount).toLocaleString('en-IN')}`;
}

export function escapeHTML(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ─── Render Shared Navbar + Cart Drawer ─────────────────────── */
export function renderShell(data, activePage) {
  const ch = data.channel;
  const navEl = document.getElementById('site-nav');
  const footerEl = document.getElementById('site-footer');

  const navItems = [
    { href: 'index.html', key: 'home', label: 'Home' },
    { href: 'skins.html', key: 'skins', label: 'Skins' },
    { href: 'achievements.html', key: 'achievements', label: 'Achievements' },
    { href: 'gear.html', key: 'gear', label: 'Gear & IDs' },
    { href: 'store.html', key: 'store', label: 'Gaming Store' },
    { href: 'subscribe.html', key: 'subscribe', label: 'Subscribe' },
  ];

  if (navEl) {
    navEl.className = 'navbar';
    navEl.innerHTML = `
      <div class="navbar-inner">
        <a href="index.html" class="nav-brand">
          <img src="Images/zero-kills-avatar.jpg" alt="Zero kills logo" />
          <div class="nav-brand-text">
            <span class="nav-brand-ign">${escapeHTML(ch.gameName)}</span>
            <span class="nav-brand-handle">${escapeHTML(ch.youtubeHandle)} • CS2</span>
          </div>
        </a>

        <ul id="nav-links-list" class="nav-links">
          ${navItems
            .map(
              (item) => `
            <li>
              <a href="${item.href}" class="nav-link ${activePage === item.key ? 'active' : ''}">${item.label}</a>
            </li>`
            )
            .join('')}
        </ul>

        <div class="nav-actions">
          <button type="button" id="nav-cart-btn" class="cart-nav-btn" aria-label="Open gaming cart">
            <span>Cart</span>
            <span class="cart-count" id="nav-cart-count">0</span>
          </button>
          <a href="subscribe.html" class="nav-cta">Join Squad</a>
          <button type="button" id="nav-hamburger" class="nav-hamburger" aria-label="Toggle menu" aria-expanded="false">
            <span></span><span></span><span></span>
          </button>
        </div>
      </div>
    `;

    const burger = document.getElementById('nav-hamburger');
    const links = document.getElementById('nav-links-list');
    burger?.addEventListener('click', () => {
      const open = links.classList.toggle('open');
      burger.setAttribute('aria-expanded', String(open));
    });
  }

  if (footerEl) {
    footerEl.className = 'footer';
    footerEl.innerHTML = `
      <div class="container">
        <div class="footer-grid">
          <div>
            <div class="nav-brand" style="margin-bottom:0.85rem;">
              <img src="Images/zero-kills-avatar.jpg" alt="Zero kills emblem" />
              <div class="nav-brand-text">
                <span class="nav-brand-ign">${escapeHTML(ch.gameName)}</span>
                <span class="nav-brand-handle">${escapeHTML(ch.youtubeHandle)}</span>
              </div>
            </div>
            <p style="color:var(--text-secondary); font-size:0.9rem; max-width:34ch;">
              ${escapeHTML(ch.tagline)}
            </p>
          </div>

          <div>
            <h4>Pages</h4>
            <ul>
              <li><a href="index.html">Home Command</a></li>
              <li><a href="skins.html">CS2 Skins Market</a></li>
              <li><a href="achievements.html">CS2 Achievements</a></li>
              <li><a href="gear.html">Gaming Accessories</a></li>
              <li><a href="store.html">Gaming Items Store</a></li>
              <li><a href="subscribe.html">Subscribe &amp; Alerts</a></li>
            </ul>
          </div>

          <div>
            <h4>Socials &amp; IDs</h4>
            <ul>
              <li><a href="${escapeHTML(ch.youtubeUrl)}" target="_blank" rel="noopener noreferrer">YouTube: ${escapeHTML(ch.youtubeHandle)}</a></li>
              <li><a href="${escapeHTML(ch.discord.inviteUrl)}" target="_blank" rel="noopener noreferrer">Discord Server</a></li>
              <li><a href="${escapeHTML(ch.steam.profileUrl)}" target="_blank" rel="noopener noreferrer">Steam Profile</a></li>
              <li><a href="${escapeHTML(ch.socials.faceitUrl)}" target="_blank" rel="noopener noreferrer">FACEIT Profile</a></li>
            </ul>
          </div>

          <div>
            <h4>Quick IDs</h4>
            <ul>
              <li><span class="mono" style="font-size:0.78rem;">IGN: ${escapeHTML(ch.gameName)}</span></li>
              <li><span class="mono" style="font-size:0.78rem;">Steam: ${escapeHTML(ch.steam.steamId)}</span></li>
              <li><a href="subscribe.html" class="text-amber">Creator Subscriber Export &rarr;</a></li>
            </ul>
          </div>
        </div>

        <div class="footer-bottom">
          <span>&copy; ${new Date().getFullYear()} ${escapeHTML(ch.gameName)} (${escapeHTML(ch.youtubeHandle)}) — Counter-Strike 2 Hub</span>
          <span>Edit <code>data/site-data.json</code> to replace placeholder IDs, skins, and items.</span>
        </div>
      </div>
    `;
  }

  injectCartDrawer(data);
}

/* ─── Global Cart Drawer ─────────────────────────────────────── */
function injectCartDrawer(data) {
  if (document.getElementById('cart-drawer')) return;
  const drawer = document.createElement('div');
  drawer.id = 'cart-drawer';
  drawer.className = 'drawer-backdrop';
  drawer.innerHTML = `
    <div class="drawer-panel" role="dialog" aria-modal="true" aria-label="Gaming gear cart">
      <div class="modal-head" style="margin-bottom:0.25rem;">
        <div>
          <p class="page-eyebrow">Loadout Checkout</p>
          <h3 style="font-family:var(--font-display); font-size:1.6rem;">Your Gaming Cart</h3>
        </div>
        <button type="button" id="close-cart-btn" class="icon-close" aria-label="Close cart">&times;</button>
      </div>

      <div id="cart-items-list" style="display:flex; flex-direction:column; gap:0.75rem;"></div>

      <div style="margin-top:auto; border-top:1px solid var(--border-subtle); padding-top:1rem;">
        <div style="display:flex; justify-content:space-between; font-family:var(--font-display); font-size:1.3rem; margin-bottom:0.85rem;">
          <span>Total</span>
          <strong id="cart-total-val" class="text-amber">₹0</strong>
        </div>

        <form id="cart-checkout-form" style="display:flex; flex-direction:column; gap:0.6rem;">
          <input id="checkout-name" type="text" class="input-control" placeholder="Your Name / IGN *" required />
          <input id="checkout-phone" type="tel" class="input-control" placeholder="Phone / WhatsApp Number *" required />
          <input id="checkout-address" type="text" class="input-control" placeholder="City / Shipping Note *" required />
          <button type="submit" class="btn btn-amber" style="width:100%;">Place Order Request</button>
          <div id="cart-order-status" class="form-status"></div>
        </form>
      </div>
    </div>
  `;
  document.body.appendChild(drawer);

  const openDrawer = () => {
    renderCartItems();
    drawer.classList.add('open');
  };
  const closeDrawer = () => drawer.classList.remove('open');

  document.getElementById('nav-cart-btn')?.addEventListener('click', openDrawer);
  document.getElementById('open-cart-btn')?.addEventListener('click', openDrawer);
  document.getElementById('close-cart-btn')?.addEventListener('click', closeDrawer);
  drawer.addEventListener('click', (e) => {
    if (e.target === drawer) closeDrawer();
  });

  window.addEventListener('zk-cart-updated', renderCartItems);
  renderCartItems();

  document.getElementById('cart-checkout-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const cart = getCart();
    const status = document.getElementById('cart-order-status');
    if (!cart.length) {
      status.className = 'form-status error';
      status.textContent = 'Your cart is empty. Add gaming items first.';
      return;
    }
    const buyer = document.getElementById('checkout-name').value.trim();
    const phone = document.getElementById('checkout-phone').value.trim();
    const addr = document.getElementById('checkout-address').value.trim();
    if (!buyer || !phone || !addr) {
      status.className = 'form-status error';
      status.textContent = 'Please fill in your name, phone number, and city.';
      return;
    }
    clearCart();
    e.target.reset();
    status.className = 'form-status success';
    status.textContent = `Order request logged for ${buyer} (${phone}). ${data.channel.gameName} will confirm on WhatsApp/Discord!`;
    showToast('Order request submitted!');
  });
}

export function renderCartItems() {
  const cart = getCart();
  const countEl = document.getElementById('nav-cart-count');
  const listEl = document.getElementById('cart-items-list');
  const totalEl = document.getElementById('cart-total-val');

  const totalCount = cart.reduce((sum, i) => sum + i.qty, 0);
  const totalPrice = cart.reduce((sum, i) => sum + i.priceINR * i.qty, 0);

  if (countEl) countEl.textContent = String(totalCount);
  if (totalEl) totalEl.textContent = formatINR(totalPrice);

  if (!listEl) return;
  if (!cart.length) {
    listEl.innerHTML = `<p style="color:var(--text-muted); padding:1.25rem 0;">No items in cart yet. Visit <a href="store.html" class="text-cyan">Gaming Store</a> to add gear.</p>`;
    return;
  }

  listEl.innerHTML = cart
    .map(
      (item) => `
    <div style="background:var(--bg-panel); border:1px solid var(--border-subtle); border-radius:8px; padding:0.75rem; display:flex; justify-content:space-between; align-items:center; gap:0.65rem;">
      <div>
        <div style="font-weight:600; font-size:0.94rem;">${escapeHTML(item.name)}</div>
        <div class="mono" style="font-size:0.78rem; color:var(--cs-amber);">${formatINR(item.priceINR)} &times; ${item.qty}</div>
      </div>
      <div style="display:flex; align-items:center; gap:0.35rem;">
        <button type="button" class="pill-btn" data-qty-id="${escapeHTML(item.id)}" data-delta="-1">-</button>
        <span class="mono" style="min-width:20px; text-align:center;">${item.qty}</span>
        <button type="button" class="pill-btn" data-qty-id="${escapeHTML(item.id)}" data-delta="1">+</button>
      </div>
    </div>`
    )
    .join('');

  listEl.querySelectorAll('[data-qty-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      updateCartQty(btn.dataset.qtyId, Number(btn.dataset.delta));
    });
  });
}

/* ─── Crisp Custom Weapon Silhouettes for CS2 Skins ──────────── */
export function getWeaponSVG(type, accent = '#f5a623') {
  const silhouettes = {
    karambit: `<svg viewBox="0 0 240 120" fill="none">
      <path d="M185 32c16 0 28 12 28 28s-12 28-28 28c-12 0-22-7-26-18l-20 8c-28 11-62 28-108 18 32-12 58-34 86-56 14-10 34-8 44 2 4-6 13-10 24-10z" fill="${accent}" fill-opacity="0.28" stroke="${accent}" stroke-width="3"/>
      <circle cx="185" cy="60" r="13" fill="#07090e" stroke="${accent}" stroke-width="3"/>
    </svg>`,
    ak47: `<svg viewBox="0 0 260 110" fill="none">
      <path d="M22 68l38-12h42l18-16h44l10 12h46v8h-44l-14 8h-18l-14 24h-14l8-24H92l-8 18-14-4 8-14H52l-30 14V68z" fill="${accent}" fill-opacity="0.26" stroke="${accent}" stroke-width="2.5"/>
      <path d="M132 68c2 16 10 28 22 36l12-6c-10-8-16-18-18-30h-16z" fill="${accent}" fill-opacity="0.45" stroke="${accent}" stroke-width="2"/>
    </svg>`,
    awp: `<svg viewBox="0 0 280 110" fill="none">
      <path d="M14 68l42-14h54l16-12h46l8 10h86v7h-86l-10 11h-42l-10 14h-12l4-14H66l-52 14V68z" fill="${accent}" fill-opacity="0.28" stroke="${accent}" stroke-width="2.5"/>
      <rect x="108" y="24" width="66" height="12" rx="4" fill="#07090e" stroke="${accent}" stroke-width="2.5"/>
      <line x1="126" y1="36" x2="126" y2="44" stroke="${accent}" stroke-width="3"/>
      <line x1="158" y1="36" x2="158" y2="44" stroke="${accent}" stroke-width="3"/>
    </svg>`,
    m4a1s: `<svg viewBox="0 0 270 110" fill="none">
      <path d="M18 64h38l14-14h48l8-10h34l6 10h28v12h-28l-8 10h-22l-8 20h-12l6-20H94l-6 18H74l4-18H18v-8z" fill="${accent}" fill-opacity="0.25" stroke="${accent}" stroke-width="2.5"/>
      <rect x="194" y="48" width="56" height="16" rx="3" fill="${accent}" fill-opacity="0.4" stroke="${accent}" stroke-width="2.5"/>
    </svg>`,
    deagle: `<svg viewBox="0 0 220 120" fill="none">
      <path d="M36 40h132l12 10v16h-58l-16 38H74l14-38H36V40z" fill="${accent}" fill-opacity="0.28" stroke="${accent}" stroke-width="2.8"/>
      <rect x="46" y="46" width="110" height="8" rx="2" fill="${accent}" fill-opacity="0.5"/>
    </svg>`,
    usps: `<svg viewBox="0 0 240 120" fill="none">
      <path d="M26 44h110v22h-36l-14 36H58l12-36H26V44z" fill="${accent}" fill-opacity="0.25" stroke="${accent}" stroke-width="2.5"/>
      <rect x="136" y="45" width="76" height="18" rx="4" fill="${accent}" fill-opacity="0.38" stroke="${accent}" stroke-width="2.5"/>
    </svg>`,
    glock: `<svg viewBox="0 0 220 120" fill="none">
      <path d="M44 42h124v22h-44l-14 36H80l12-36H44V42z" fill="${accent}" fill-opacity="0.28" stroke="${accent}" stroke-width="2.8"/>
    </svg>`,
    gloves: `<svg viewBox="0 0 220 120" fill="none">
      <path d="M52 94V52c0-10 8-16 16-16s14 6 14 14v12h6V32c0-8 6-14 14-14s14 6 14 14v28h6V28c0-8 6-14 14-14s14 6 14 14v34h6V42c0-7 6-12 13-12s13 5 13 12v34c0 18-14 28-36 28H80c-18 0-28-4-28-10z" fill="${accent}" fill-opacity="0.28" stroke="${accent}" stroke-width="2.8"/>
    </svg>`,
  };
  return silhouettes[type] || silhouettes.ak47;
}
