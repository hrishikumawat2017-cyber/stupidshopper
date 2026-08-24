/**
 * js/render.js
 * Veshaa – UI Rendering: Product Cards, Modals, About, Footer
 */

/* ─── Star Rating Helper ──────────────────────────────────── */
function renderStars(rating) {
  const full   = Math.floor(rating);
  const half   = rating % 1 >= 0.5 ? 1 : 0;
  const empty  = 5 - full - half;
  let html = '';
  for (let i = 0; i < full;  i++) html += '<span class="star">★</span>';
  if (half)                        html += '<span class="star" style="opacity:.5">★</span>';
  for (let i = 0; i < empty; i++) html += '<span class="star" style="opacity:.2">★</span>';
  return html;
}

/* ─── Availability Classes ───────────────────────────────── */
function availClass(avail) {
  return avail === 'In Stock' ? 'in-stock' : 'limited';
}

/* ─── Format INR price ───────────────────────────────────── */
function fmtPrice(val) {
  return '₹' + Number(val).toLocaleString('en-IN');
}

/* ─── Single Product Card ────────────────────────────────── */
export function renderProductCard(product) {
  const card = document.createElement('article');
  card.className = 'product-card animate-fade-up';
  card.setAttribute('data-id', product.id);
  card.setAttribute('role', 'button');
  card.setAttribute('tabindex', '0');
  card.setAttribute('aria-label', `Quick view ${product.name}`);

  const sizesHTML = product.sizes
    .map(s => `<span class="size-chip">${s}</span>`)
    .join('');

  card.innerHTML = `
    <div class="product-card-image-wrap">
      <img
        src="${product.image}"
        alt="${product.name}"
        loading="lazy"
        onerror="this.src='https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&auto=format&fit=crop'"
      />
      <span class="product-badge">${product.offerTag}</span>
      <span class="product-availability ${availClass(product.availability)}">${product.availability}</span>
      <span class="product-quick-view">Quick View</span>
    </div>
    <div class="product-card-body">
      <p class="product-code">${product.productCode}</p>
      <h3 class="product-name">${product.name}</h3>
      <p class="product-fabric">${product.fabricType}</p>
      <div class="product-rating">
        <div class="stars">${renderStars(product.rating)}</div>
        <span class="rating-value">${product.rating}</span>
        <span class="rating-count">(${product.reviewsCount})</span>
      </div>
      <div class="product-sizes">${sizesHTML}</div>
      <div class="product-pricing">
        <span class="price-current">${fmtPrice(product.price)}</span>
        <span class="price-original">${fmtPrice(product.originalPrice)}</span>
        <span class="price-currency">INR</span>
      </div>
    </div>
  `;

  return card;
}

/* ─── Skeleton Loader Grid ───────────────────────────────── */
export function renderSkeletons(grid, count = 8) {
  grid.innerHTML = '';
  for (let i = 0; i < count; i++) {
    grid.innerHTML += `
      <div class="skeleton-card">
        <div class="skeleton skeleton-img"></div>
        <div class="skeleton-body">
          <div class="skeleton skeleton-line-sm"></div>
          <div class="skeleton skeleton-line-md"></div>
          <div class="skeleton skeleton-line-lg"></div>
          <div class="skeleton skeleton-line-xl"></div>
        </div>
      </div>`;
  }
}

/* ─── Product Grid ───────────────────────────────────────── */
export function renderProductGrid(products, grid) {
  grid.innerHTML = '';

  if (!products.length) {
    grid.innerHTML = `
      <div class="no-results">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
        </svg>
        <p>No products found</p>
        <span>Try adjusting your search or filters.</span>
      </div>`;
    return;
  }

  products.forEach((p, idx) => {
    const card = renderProductCard(p);
    card.style.animationDelay = `${idx * 0.06}s`;
    grid.appendChild(card);
  });
}

/* ─── Quick View Modal Content ───────────────────────────── */
export function renderModalContent(product, modalEl) {
  const availCls  = availClass(product.availability);
  const sizesHTML = product.sizes
    .map(s => `<button class="modal-size-chip" aria-label="Size ${s}">${s}</button>`)
    .join('');

  modalEl.querySelector('.modal-grid').innerHTML = `
    <div class="modal-image-wrap">
      <img
        src="${product.image}"
        alt="${product.name}"
        onerror="this.src='https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600&auto=format&fit=crop'"
      />
    </div>
    <div class="modal-details">
      <p class="modal-code">${product.productCode}</p>
      <h2 class="modal-name">${product.name}</h2>

      <span class="modal-availability-badge ${availCls}">
        <span class="dot"></span>
        ${product.availability}
      </span>

      <div class="modal-rating">
        <div class="stars">${renderStars(product.rating)}</div>
        <span class="rating-value">${product.rating}</span>
        <span class="rating-count">(${product.reviewsCount} reviews)</span>
      </div>

      <div class="modal-pricing">
        <span class="modal-price-current">${fmtPrice(product.price)}</span>
        <span class="modal-price-original">${fmtPrice(product.originalPrice)}</span>
        <span class="modal-offer-tag">${product.offerTag}</span>
      </div>

      <div>
        <span class="modal-section-label">Available Sizes</span>
        <div class="modal-sizes">${sizesHTML}</div>
      </div>

      <div>
        <span class="modal-section-label">Fabric</span>
        <span class="modal-fabric-tag">✦ ${product.fabricType}</span>
      </div>

      <p class="modal-description">${product.shortDescription}</p>

      <div class="modal-cta">
        <button class="btn-modal-wishlist" id="btn-wishlist-${product.id}">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
          </svg>
          Add to Wishlist
        </button>
      </div>
    </div>
  `;
}

/* ─── About Section ──────────────────────────────────────── */
export function renderAbout(company) {
  const valuesHTML = company.values
    .map(v => `<div class="about-value-item">${v}</div>`)
    .join('');

  const statsHTML = company.stats
    .map(s => `
      <div class="stat-item">
        <span class="stat-num">${s.value}</span>
        <span class="stat-lbl">${s.label}</span>
      </div>`)
    .join('');

  document.getElementById('about-story').textContent    = company.story;
  document.getElementById('about-mission').textContent  = `"${company.mission}"`;
  document.getElementById('about-values').innerHTML     = valuesHTML;
  document.getElementById('about-stats').innerHTML      = statsHTML;
}

/* ─── Footer Contact ─────────────────────────────────────── */
export function renderFooter(company) {
  const { contact, social, businessHours } = company;

  document.getElementById('footer-email').textContent   = contact.email;
  document.getElementById('footer-email').href          = `mailto:${contact.email}`;
  document.getElementById('footer-phone').textContent   = contact.phone;
  document.getElementById('footer-phone').href          = `tel:${contact.phone.replace(/\s+/g, '')}`;
  document.getElementById('footer-address').textContent =
    `${contact.address.street}, ${contact.address.city}, ${contact.address.state} – ${contact.address.pincode}`;
  document.getElementById('footer-hours').innerHTML =
    `${businessHours.weekdays}<br>${businessHours.weekends}`;

  // Social links
  const socialMap = {
    'footer-ig': social.instagram,
    'footer-fb': social.facebook,
    'footer-pt': social.pinterest,
    'footer-yt': social.youtube,
  };
  Object.entries(socialMap).forEach(([id, url]) => {
    const el = document.getElementById(id);
    if (el) el.href = url;
  });

  document.getElementById('footer-year').textContent = new Date().getFullYear();
}
