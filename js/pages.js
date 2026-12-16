/**
 * js/pages.js
 * Hydrates each page based on <body data-page="...">
 */

import {
  loadSiteData,
  saveSubscriber,
  getSubscribers,
  clearSubscribers,
  exportSubscribersCSV,
  addToCart,
} from './data-loader.js';
import {
  renderShell,
  showToast,
  copyText,
  formatINR,
  escapeHTML,
  getWeaponSVG,
} from './ui-shell.js';
import { initLusionFX } from './lusion-fx.js';
import { initC4BombWidget } from './c4-bomb.js';

async function bootstrap() {
  const page = document.body.dataset.page || 'home';
  try {
    const data = await loadSiteData();
    renderShell(data, page);

    if (page === 'home') initHome(data);
    if (page === 'skins') initSkins(data);
    if (page === 'achievements') initAchievements(data);
    if (page === 'gear') initGear(data);
    if (page === 'store') initStore(data);
    if (page === 'subscribe') initSubscribePage(data);

    // Home also embeds the subscribe form
    if (page === 'home') wireSubscribeForm(data);

    // Activate Lusion-style WebGL fluid, reticle cursor, 3D tilt & kinetic reveals
    initLusionFX();
  } catch (err) {
    console.error('Site initialization error:', err);
  }
}

/* ════════════════════════════════════════════════════════════════
   1. HOME PAGE
   ════════════════════════════════════════════════════════════════ */
function initHome(data) {
  const ch = data.channel;
  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  setTxt('hero-stream-status', ch.streamStatus);
  setTxt('hero-bio', ch.bio);
  setTxt('hero-steam-id', ch.steam.steamId);
  setTxt('hud-ign', ch.gameName);
  setTxt('hud-handle', `YouTube ${ch.youtubeHandle} • ${ch.primaryGame}`);

  const ytBtn = document.getElementById('hero-yt-btn');
  if (ytBtn) ytBtn.href = ch.youtubeUrl;

  const dcBtn = document.getElementById('hero-discord-btn');
  if (dcBtn) dcBtn.href = ch.discord.inviteUrl;

  document.getElementById('copy-steam-btn')?.addEventListener('click', () => {
    copyText(ch.steam.steamId, 'Steam ID copied');
  });

  document.getElementById('copy-crosshair-btn')?.addEventListener('click', () => {
    copyText(data.gear.cs2Settings.crosshairCode, 'Crosshair code copied');
  });

  const hudStats = document.getElementById('hud-stats');
  if (hudStats) {
    const top4 = data.achievements.careerStats.slice(0, 4);
    hudStats.innerHTML = top4
      .map(
        (s) => `
      <div class="hud-stat">
        <div class="hud-stat-label">${escapeHTML(s.label)}</div>
        <div class="hud-stat-val">${escapeHTML(s.value)}</div>
      </div>`
      )
      .join('');
  }

  const vidsGrid = document.getElementById('featured-videos-grid');
  if (vidsGrid) {
    vidsGrid.innerHTML = ch.featuredVideos
      .map(
        (v) => `
      <article class="panel" style="display:flex; flex-direction:column; gap:0.75rem;">
        <div style="height:145px; border-radius:8px; background:linear-gradient(135deg, rgba(245,166,35,0.16), rgba(56,189,248,0.12)); border:1px solid var(--border-subtle); display:flex; flex-direction:column; justify-content:space-between; padding:0.9rem;">
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span class="badge badge-avail">${escapeHTML(v.map)}</span>
            <span class="mono" style="font-size:0.75rem; background:rgba(0,0,0,0.65); padding:0.2rem 0.5rem; border-radius:4px;">${escapeHTML(v.duration)}</span>
          </div>
          <div style="font-family:var(--font-display); font-size:1.2rem; color:var(--cs-amber); font-weight:700;">&#9654; ${escapeHTML(v.category)}</div>
        </div>
        <h3 style="font-family:var(--font-display); font-size:1.25rem; line-height:1.2;">${escapeHTML(v.title)}</h3>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:auto;">
          <span class="mono" style="font-size:0.76rem; color:var(--text-muted);">${escapeHTML(v.views)}</span>
          <a href="${escapeHTML(v.youtubeUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-ghost btn-sm">Watch &rarr;</a>
        </div>
      </article>`
      )
      .join('');
  }

  // Interactive C4 Bomb Gesture Widget + CT/T Side Picker
  initC4BombWidget('c4-bomb-host', showToast);

  const ctCard = document.getElementById('card-faction-ct');
  const tCard = document.getElementById('card-faction-t');
  document.getElementById('pick-ct-btn')?.addEventListener('click', () => {
    ctCard?.classList.add('selected');
    tCard?.classList.remove('selected');
    window.dispatchEvent(new CustomEvent('zk-bomb-event', { detail: { type: 'defuse' } }));
    showToast('Joined TEAM CT! Hold site & defuse the C4!');
  });
  document.getElementById('pick-t-btn')?.addEventListener('click', () => {
    tCard?.classList.add('selected');
    ctCard?.classList.remove('selected');
    window.dispatchEvent(new CustomEvent('zk-bomb-event', { detail: { type: 'plant' } }));
    showToast('Joined TEAM T! Rush B & plant 7355608!');
  });

  // Featured Gun Skins Showcase on Home
  const homeSkinsGrid = document.getElementById('home-skins-showcase');
  if (homeSkinsGrid) {
    homeSkinsGrid.innerHTML = data.skins
      .slice(0, 4)
      .map((s) => renderSkinCardHTML(s, 'INR', true))
      .join('');
  }
}

function renderSkinCardHTML(s, currency = 'INR', linkToSkins = false) {
  const floatPct = Math.min(98, Math.max(2, parseFloat(s.float) * 100));
  const price = currency === 'INR' ? formatINR(s.priceINR) : `$${s.priceUSD.toLocaleString('en-US')}`;
  const altPrice = currency === 'INR' ? `~$${s.priceUSD} USD` : `~${formatINR(s.priceINR)}`;
  const isAvail = s.status.toLowerCase().includes('available');
  const visual = s.image
    ? `<img src="${escapeHTML(s.image)}" alt="${escapeHTML(s.weapon)} ${escapeHTML(s.skinName)}" class="skin-art" loading="lazy" />`
    : getWeaponSVG(s.svgType, s.accent);

  const actionBtn = linkToSkins
    ? `<a href="skins.html" class="btn btn-amber btn-sm">Inspect</a>`
    : `<button type="button" class="btn btn-amber btn-sm" data-skin-id="${escapeHTML(s.id)}">Buy / Offer</button>`;

  return `
    <article class="skin-card">
      <div class="skin-rarity-bar" style="background:${escapeHTML(s.rarityColor)};"></div>
      <div class="skin-visual">
        <div class="skin-badges">
          <div>${s.statTrak ? '<span class="badge badge-stattrak">StatTrak&trade;</span>' : `<span class="badge" style="background:rgba(7,9,14,0.8); color:var(--text-primary);">${escapeHTML(s.rarity)}</span>`}</div>
          <span class="badge ${isAvail ? 'badge-avail' : 'badge-hold'}">${escapeHTML(s.status)}</span>
        </div>
        ${visual}
      </div>
      <div class="skin-body">
        <div>
          <div class="skin-weapon">${escapeHTML(s.weapon)} • ${escapeHTML(s.pattern)}</div>
          <h3 class="skin-name">${escapeHTML(s.skinName)}</h3>
        </div>
        <div class="float-meter">
          <div class="float-meta">
            <span>${escapeHTML(s.wear)}</span>
            <span class="text-cyan">Float: ${escapeHTML(s.float)}</span>
          </div>
          <div class="float-bar">
            <div class="float-marker" style="left:${floatPct}%;"></div>
          </div>
        </div>
        <div class="skin-stickers">
          ${s.stickers.map((st) => `<span class="sticker-tag">${escapeHTML(st)}</span>`).join('')}
        </div>
        <div class="skin-footer">
          <div class="price-block">
            <strong>${price}</strong>
            <span>${altPrice}</span>
          </div>
          ${actionBtn}
        </div>
      </div>
    </article>`;
}

/* ════════════════════════════════════════════════════════════════
   2. SKINS MARKETPLACE PAGE
   ════════════════════════════════════════════════════════════════ */
function initSkins(data) {
  const grid = document.getElementById('skins-grid');
  const catPills = document.getElementById('skins-category-pills');
  const wearFilter = document.getElementById('skins-wear-filter');
  const currencySel = document.getElementById('skins-currency');
  const searchInput = document.getElementById('skins-search');

  let activeCat = 'All';
  let currency = 'INR';

  const render = () => {
    const wear = wearFilter.value;
    const q = searchInput.value.trim().toLowerCase();

    const filtered = data.skins.filter((s) => {
      const catOk = activeCat === 'All' || s.category === activeCat;
      const wearOk = wear === 'All' || s.wear === wear;
      const qOk =
        !q ||
        s.weapon.toLowerCase().includes(q) ||
        s.skinName.toLowerCase().includes(q) ||
        s.wear.toLowerCase().includes(q);
      return catOk && wearOk && qOk;
    });

    if (!filtered.length) {
      grid.innerHTML = `<div class="panel" style="grid-column:1/-1; text-align:center;">No skins match those filters.</div>`;
      return;
    }

    grid.innerHTML = filtered.map((s) => renderSkinCardHTML(s, currency, false)).join('');

    grid.querySelectorAll('[data-skin-id]').forEach((btn) => {
      btn.addEventListener('click', () => openSkinModal(data, btn.dataset.skinId));
    });
  };

  catPills?.querySelectorAll('.pill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      catPills.querySelectorAll('.pill-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeCat = btn.dataset.cat;
      render();
    });
  });

  wearFilter?.addEventListener('change', render);
  currencySel?.addEventListener('change', () => {
    currency = currencySel.value;
    render();
  });
  searchInput?.addEventListener('input', render);

  render();
  wireSkinModal(data);
}

function openSkinModal(data, skinId) {
  const skin = data.skins.find((s) => s.id === skinId);
  if (!skin) return;
  const modal = document.getElementById('skin-modal');
  document.getElementById('skin-modal-weapon').textContent = `${skin.weapon} • ${skin.wear} • Float ${skin.float}`;
  document.getElementById('skin-modal-title').textContent = `${skin.statTrak ? 'StatTrak™ ' : ''}${skin.skinName}`;
  document.getElementById('skin-modal-details').innerHTML = `
    <div class="panel" style="background:var(--bg-void);">
      ${skin.image ? `<img src="${escapeHTML(skin.image)}" alt="${escapeHTML(skin.skinName)}" style="width:100%; height:190px; object-fit:cover; border-radius:10px; border:2px solid #07090e; margin-bottom:0.85rem;" />` : ''}
      <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.5rem;">
        <strong class="text-amber" style="font-size:1.3rem;">${formatINR(skin.priceINR)} ($${skin.priceUSD})</strong>
        <span class="mono" style="font-size:0.8rem; color:var(--text-secondary);">${escapeHTML(skin.pattern)} • ${escapeHTML(skin.status)}</span>
      </div>
      <p style="font-size:0.88rem; color:var(--text-secondary); margin-bottom:0.65rem;">${escapeHTML(skin.notes)}</p>
      <div class="mono" style="font-size:0.76rem; color:var(--cs-cyan); word-break:break-all;">
        Seller Steam ID: ${escapeHTML(data.channel.steam.steamId)}<br/>
        Trade Link: ${escapeHTML(data.channel.steam.tradeUrl)}
      </div>
    </div>
  `;
  document.getElementById('skin-offer-status').className = 'form-status';
  modal.dataset.selectedSkin = `${skin.weapon} | ${skin.skinName}`;
  modal.classList.add('open');
}

function wireSkinModal(data) {
  const modal = document.getElementById('skin-modal');
  const close = () => modal?.classList.remove('open');
  document.getElementById('skin-modal-close')?.addEventListener('click', close);
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });

  document.getElementById('skin-offer-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const buyer = document.getElementById('offer-buyer').value.trim();
    const contact = document.getElementById('offer-contact').value.trim();
    const tradeUrl = document.getElementById('offer-trade-url').value.trim();
    const status = document.getElementById('skin-offer-status');
    if (!buyer || !contact || !tradeUrl) {
      status.className = 'form-status error';
      status.textContent = 'Please fill out all fields.';
      return;
    }
    status.className = 'form-status success';
    status.textContent = `Trade inquiry for ${modal.dataset.selectedSkin} logged! ${data.channel.gameName} will contact you on ${contact}.`;
    e.target.reset();
    showToast('Skin trade offer submitted!');
  });
}

/* ════════════════════════════════════════════════════════════════
   3. ACHIEVEMENTS PAGE
   ════════════════════════════════════════════════════════════════ */
function initAchievements(data) {
  const statsGrid = document.getElementById('career-stats-grid');
  const trophiesGrid = document.getElementById('trophies-grid');
  const mapGrid = document.getElementById('map-pool-grid');

  if (statsGrid) {
    statsGrid.innerHTML = data.achievements.careerStats
      .map(
        (s) => `
      <div class="stat-tile">
        <div class="mono" style="font-size:0.75rem; color:var(--text-muted); text-transform:uppercase;">${escapeHTML(s.label)}</div>
        <div class="stat-tile-value text-${escapeHTML(s.accent)}">${escapeHTML(s.value)}</div>
        <div style="font-size:0.84rem; color:var(--text-secondary);">${escapeHTML(s.sub)}</div>
      </div>`
      )
      .join('');
  }

  if (trophiesGrid) {
    trophiesGrid.innerHTML = data.achievements.trophies
      .map(
        (t) => `
      <article class="panel" style="display:flex; flex-direction:column; gap:0.6rem;">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span class="badge badge-avail">${escapeHTML(t.tier)}</span>
          <span class="mono" style="font-size:0.75rem; color:var(--text-muted);">${escapeHTML(t.year)}</span>
        </div>
        <h3 style="font-family:var(--font-display); font-size:1.35rem;">${escapeHTML(t.title)}</h3>
        <p style="font-size:0.9rem; color:var(--text-secondary); flex:1;">${escapeHTML(t.description)}</p>
        <div class="mono text-amber" style="font-size:0.82rem; padding-top:0.5rem; border-top:1px solid var(--border-subtle);">
          Milestone: ${escapeHTML(t.metric)}
        </div>
      </article>`
      )
      .join('');
  }

  if (mapGrid) {
    mapGrid.innerHTML = data.achievements.mapPool
      .map(
        (m) => `
      <article class="panel">
        <div style="display:flex; justify-content:space-between; align-items:baseline;">
          <h3 style="font-family:var(--font-display); font-size:1.35rem;">${escapeHTML(m.map)}</h3>
          <span class="mono text-amber" style="font-weight:700;">${m.winRate}% Win</span>
        </div>
        <div class="mono" style="font-size:0.76rem; color:var(--text-secondary); margin-top:0.25rem;">
          ${escapeHTML(m.role)} • ${escapeHTML(m.matches)}
        </div>
        <div class="map-bar-wrap">
          <div class="map-bar-fill" style="width:${m.winRate}%;"></div>
        </div>
      </article>`
      )
      .join('');
  }
}

/* ════════════════════════════════════════════════════════════════
   4. GEAR, ACCESSORIES & SOCIAL IDS PAGE
   ════════════════════════════════════════════════════════════════ */
function initGear(data) {
  const ch = data.channel;
  const socialsGrid = document.getElementById('socials-ids-grid');
  const accGrid = document.getElementById('accessories-grid');
  const pcList = document.getElementById('pc-specs-list');
  const cs2Box = document.getElementById('cs2-settings-box');

  if (socialsGrid) {
    socialsGrid.innerHTML = `
      <div class="panel">
        <span class="badge badge-avail" style="margin-bottom:0.65rem;">YouTube Channel</span>
        <h3 style="font-family:var(--font-display); font-size:1.45rem;">${escapeHTML(ch.youtubeHandle)}</h3>
        <p style="font-size:0.88rem; color:var(--text-secondary); margin:0.45rem 0 1rem;">Main CS2 livestreams, highlight clutches, and inventory showcases.</p>
        <a href="${escapeHTML(ch.youtubeUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-youtube btn-sm">Open YouTube Channel</a>
      </div>

      <div class="panel">
        <span class="badge badge-hold" style="margin-bottom:0.65rem;">Discord Community</span>
        <h3 style="font-family:var(--font-display); font-size:1.45rem;">${escapeHTML(ch.discord.label)}</h3>
        <p class="mono" style="font-size:0.8rem; color:var(--cs-cyan); margin:0.45rem 0 1rem; word-break:break-all;">${escapeHTML(ch.discord.handle)}</p>
        <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
          <a href="${escapeHTML(ch.discord.inviteUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-discord btn-sm">Join Discord</a>
          <button type="button" class="btn btn-ghost btn-sm" id="gear-copy-discord">Copy Link</button>
        </div>
      </div>

      <div class="panel">
        <span class="badge badge-stattrak" style="margin-bottom:0.65rem;">Steam ID &amp; Trade</span>
        <h3 style="font-family:var(--font-display); font-size:1.45rem;">IGN: ${escapeHTML(ch.gameName)}</h3>
        <p class="mono" style="font-size:0.78rem; color:var(--text-secondary); margin:0.45rem 0 1rem; word-break:break-all;">
          ${escapeHTML(ch.steam.steamId)}<br/>Steam64: ${escapeHTML(ch.steam.steam64)}
        </p>
        <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
          <a href="${escapeHTML(ch.steam.profileUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-cyan btn-sm">Steam Profile</a>
          <button type="button" class="btn btn-ghost btn-sm" id="gear-copy-steam">Copy Steam ID</button>
        </div>
      </div>
    `;

    document.getElementById('gear-copy-discord')?.addEventListener('click', () => copyText(ch.discord.inviteUrl, 'Discord invite copied'));
    document.getElementById('gear-copy-steam')?.addEventListener('click', () => copyText(ch.steam.steamId, 'Steam ID copied'));
  }

  if (accGrid) {
    accGrid.innerHTML = data.gear.accessories
      .map(
        (a) => `
      <article class="panel" style="display:flex; flex-direction:column; gap:0.5rem;">
        <span class="mono text-amber" style="font-size:0.75rem; text-transform:uppercase;">${escapeHTML(a.slot)}</span>
        <h3 style="font-family:var(--font-display); font-size:1.25rem; line-height:1.15;">${escapeHTML(a.model)}</h3>
        <p style="font-size:0.86rem; color:var(--text-secondary); flex:1;">${escapeHTML(a.spec)}</p>
        <a href="${escapeHTML(a.buyUrl)}" class="portal-link" style="margin-top:0.35rem;">Gear Link [Placeholder] &rarr;</a>
      </article>`
      )
      .join('');
  }

  if (pcList) {
    pcList.innerHTML = data.gear.pcSpecs
      .map(
        (p) => `
      <div style="display:flex; justify-content:space-between; gap:1rem; padding-bottom:0.6rem; border-bottom:1px solid var(--border-subtle);">
        <span class="mono" style="font-size:0.8rem; color:var(--text-muted);">${escapeHTML(p.part)}</span>
        <strong style="font-size:0.92rem; text-align:right;">${escapeHTML(p.value)}</strong>
      </div>`
      )
      .join('');
  }

  if (cs2Box) {
    const cfg = data.gear.cs2Settings;
    cs2Box.innerHTML = `
      <div class="hud-stats" style="margin-bottom:0.25rem;">
        <div class="hud-stat"><div class="hud-stat-label">DPI / Sens</div><div class="hud-stat-val">${escapeHTML(cfg.dpi)} / ${escapeHTML(cfg.sensitivity)}</div></div>
        <div class="hud-stat"><div class="hud-stat-label">eDPI</div><div class="hud-stat-val text-amber">${escapeHTML(cfg.edpi)}</div></div>
        <div class="hud-stat"><div class="hud-stat-label">Resolution</div><div class="hud-stat-val" style="font-size:1.08rem;">${escapeHTML(cfg.resolution)}</div></div>
        <div class="hud-stat"><div class="hud-stat-label">Refresh Rate</div><div class="hud-stat-val text-cyan">${escapeHTML(cfg.refreshRate)}</div></div>
      </div>
      <div class="panel" style="background:var(--bg-void); padding:0.85rem;">
        <div class="mono" style="font-size:0.74rem; color:var(--text-muted);">CROSSHAIR CODE</div>
        <div class="mono" style="font-size:0.82rem; margin:0.35rem 0; word-break:break-all;">${escapeHTML(cfg.crosshairCode)}</div>
        <button type="button" id="gear-copy-crosshair" class="btn btn-amber btn-sm">Copy Crosshair</button>
      </div>
      <div class="panel" style="background:var(--bg-void); padding:0.85rem;">
        <div class="mono" style="font-size:0.74rem; color:var(--text-muted);">LAUNCH OPTIONS</div>
        <div class="mono" style="font-size:0.8rem; margin:0.35rem 0; word-break:break-all;">${escapeHTML(cfg.launchOptions)}</div>
        <button type="button" id="gear-copy-launch" class="btn btn-cyan btn-sm">Copy Launch Options</button>
      </div>
    `;
    document.getElementById('gear-copy-crosshair')?.addEventListener('click', () => copyText(cfg.crosshairCode, 'Crosshair copied'));
    document.getElementById('gear-copy-launch')?.addEventListener('click', () => copyText(cfg.launchOptions, 'Launch options copied'));
  }
}

/* ════════════════════════════════════════════════════════════════
   5. GAMING ITEMS STORE PAGE
   ════════════════════════════════════════════════════════════════ */
function initStore(data) {
  const grid = document.getElementById('store-grid');
  const pills = document.getElementById('store-category-pills');
  const search = document.getElementById('store-search');
  let activeCat = 'All';

  const render = () => {
    const q = search.value.trim().toLowerCase();
    const items = data.storeItems.filter((item) => {
      const catOk = activeCat === 'All' || item.category === activeCat;
      const qOk = !q || item.name.toLowerCase().includes(q) || item.specs.toLowerCase().includes(q);
      return catOk && qOk;
    });

    if (!items.length) {
      grid.innerHTML = `<div class="panel" style="grid-column:1/-1; text-align:center;">No gaming items found.</div>`;
      return;
    }

    grid.innerHTML = items
      .map(
        (item) => `
      <article class="store-card">
        <div class="store-visual">
          <span class="badge badge-avail" style="position:absolute; top:0.65rem; left:0.65rem;">${escapeHTML(item.badge)}</span>
          <span class="mono" style="position:absolute; bottom:0.65rem; right:0.65rem; font-size:0.7rem; color:var(--text-secondary);">${escapeHTML(item.stock)}</span>
          <div style="font-family:var(--font-display); font-size:1.5rem; font-weight:700; color:${escapeHTML(item.accent)}; letter-spacing:0.06em;">
            ${escapeHTML(item.category.toUpperCase())}
          </div>
        </div>
        <div>
          <h3 style="font-family:var(--font-display); font-size:1.3rem; line-height:1.15;">${escapeHTML(item.name)}</h3>
          <p class="mono" style="font-size:0.74rem; color:var(--text-muted); margin-top:0.35rem;">${escapeHTML(item.specs)}</p>
        </div>
        <p style="font-size:0.88rem; color:var(--text-secondary); flex:1;">${escapeHTML(item.description)}</p>
        <div class="skin-footer">
          <div class="price-block">
            <strong>${formatINR(item.priceINR)}</strong>
            <span>Gaming Gear</span>
          </div>
          <button type="button" class="btn btn-cyan btn-sm" data-add-item="${escapeHTML(item.id)}">Add to Cart</button>
        </div>
      </article>`
      )
      .join('');

    grid.querySelectorAll('[data-add-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = data.storeItems.find((i) => i.id === btn.dataset.addItem);
        if (found) {
          addToCart(found);
          showToast(`Added "${found.name}" to cart`);
        }
      });
    });
  };

  pills?.querySelectorAll('.pill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      pills.querySelectorAll('.pill-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeCat = btn.dataset.cat;
      render();
    });
  });

  search?.addEventListener('input', render);
  render();
}

/* ════════════════════════════════════════════════════════════════
   6. SUBSCRIBE FORM & CREATOR SUBSCRIBER EXPORT
   ════════════════════════════════════════════════════════════════ */
function wireSubscribeForm(data, onSaved) {
  const form = document.getElementById('subscribe-form');
  const status = document.getElementById('subscribe-status');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('sub-name').value.trim();
    const phone = document.getElementById('sub-phone').value.trim();
    const gamingId = document.getElementById('sub-gaming-id').value.trim();
    const platform = document.getElementById('sub-platform').value;
    const email = document.getElementById('sub-email').value.trim();
    const interests = [...form.querySelectorAll('input[name="interests"]:checked')].map((c) => c.value);

    if (!name || !phone || !gamingId) {
      status.className = 'form-status error';
      status.textContent = 'Please enter your Name/Gamertag, Phone Number, and Steam/Discord Gaming ID.';
      return;
    }

    const { remoteSent } = await saveSubscriber(
      { name, phone, gamingId, platform, email, interests },
      data.channel.subscriberConfig.webhookUrl
    );

    status.className = 'form-status success';
    status.textContent = remoteSent
      ? `Subscribed! Your ${platform} (${gamingId}) and phone (${phone}) were sent to @kambakht1.`
      : `Welcome to Zero kills' squad, ${name}! Your ${platform} (${gamingId}) & phone (${phone}) are saved.`;

    form.reset();
    showToast('Subscriber details saved!');
    if (onSaved) onSaved();
  });
}

function initSubscribePage(data) {
  const renderTable = () => {
    const wrap = document.getElementById('subscribers-table-wrap');
    if (!wrap) return;
    const rows = getSubscribers();
    if (!rows.length) {
      wrap.innerHTML = `<p style="color:var(--text-muted); padding:0.75rem 0;">No subscribers recorded in this browser yet. Submit the form above to test.</p>`;
      return;
    }
    wrap.innerHTML = `
      <table style="width:100%; border-collapse:collapse; font-size:0.88rem;">
        <thead>
          <tr style="border-bottom:1px solid var(--border-subtle); text-align:left; color:var(--cs-amber);">
            <th style="padding:0.6rem;">Gamertag</th>
            <th style="padding:0.6rem;">Phone Number</th>
            <th style="padding:0.6rem;">Gaming ID</th>
            <th style="padding:0.6rem;">Platform</th>
            <th style="padding:0.6rem;">Alerts</th>
          </tr>
        </thead>
        <tbody>
          ${rows
            .map(
              (r) => `
            <tr style="border-bottom:1px solid var(--border-subtle);">
              <td style="padding:0.6rem; font-weight:600;">${escapeHTML(r.name)}</td>
              <td class="mono" style="padding:0.6rem; color:var(--cs-cyan);">${escapeHTML(r.phone)}</td>
              <td class="mono" style="padding:0.6rem;">${escapeHTML(r.gamingId)}</td>
              <td style="padding:0.6rem;">${escapeHTML(r.platform)}</td>
              <td style="padding:0.6rem; color:var(--text-secondary);">${escapeHTML((r.interests || []).join(', '))}</td>
            </tr>`
            )
            .join('')}
        </tbody>
      </table>
    `;
  };

  wireSubscribeForm(data, renderTable);
  renderTable();

  document.getElementById('export-subs-csv')?.addEventListener('click', () => {
    const csv = exportSubscribersCSV();
    if (!csv) {
      showToast('No subscriber entries to export yet.');
      return;
    }
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kambakht1-subscribers.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported subscriber CSV!');
  });

  document.getElementById('clear-subs-btn')?.addEventListener('click', () => {
    clearSubscribers();
    renderTable();
    showToast('Cleared local subscriber list.');
  });
}

document.addEventListener('DOMContentLoaded', bootstrap);
