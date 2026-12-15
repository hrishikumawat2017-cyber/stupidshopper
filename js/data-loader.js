/**
 * js/data-loader.js
 * Loads centralized site-data.json and manages subscribers & cart state.
 */

const SUBSCRIBERS_KEY = 'zk_kambakht1_subscribers_v1';
const CART_KEY = 'zk_kambakht1_cart_v1';

let _cachedData = null;

export async function loadSiteData() {
  if (_cachedData) return _cachedData;
  const res = await fetch('./data/site-data.json');
  if (!res.ok) throw new Error(`Failed to load site-data.json (${res.status})`);
  _cachedData = await res.json();
  return _cachedData;
}

/* ─── Subscribers Storage & Optional Webhook ─────────────────── */
export function getSubscribers() {
  try {
    return JSON.parse(localStorage.getItem(SUBSCRIBERS_KEY) || '[]');
  } catch {
    return [];
  }
}

export async function saveSubscriber(entry, webhookUrl = '') {
  const list = getSubscribers();
  const record = {
    id: `sub-${Date.now()}`,
    createdAt: new Date().toISOString(),
    ...entry,
  };
  list.unshift(record);
  localStorage.setItem(SUBSCRIBERS_KEY, JSON.stringify(list));

  let remoteSent = false;
  if (webhookUrl && webhookUrl.trim()) {
    try {
      const resp = await fetch(webhookUrl.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(record),
      });
      remoteSent = resp.ok;
    } catch {
      remoteSent = false;
    }
  }

  return { record, remoteSent };
}

export function clearSubscribers() {
  localStorage.removeItem(SUBSCRIBERS_KEY);
}

export function exportSubscribersCSV() {
  const rows = getSubscribers();
  if (!rows.length) return null;
  const headers = ['Timestamp', 'Name', 'Phone', 'Gaming ID', 'Platform', 'Email', 'Interests'];
  const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [
    headers.join(','),
    ...rows.map((r) =>
      [
        r.createdAt,
        r.name,
        r.phone,
        r.gamingId,
        r.platform,
        r.email || '',
        Array.isArray(r.interests) ? r.interests.join(' | ') : '',
      ]
        .map(escape)
        .join(',')
    ),
  ];
  return lines.join('\n');
}

/* ─── Cart Storage ───────────────────────────────────────────── */
export function getCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY) || '[]');
  } catch {
    return [];
  }
}

export function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  window.dispatchEvent(new CustomEvent('zk-cart-updated'));
}

export function addToCart(item) {
  const cart = getCart();
  const existing = cart.find((c) => c.id === item.id);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ id: item.id, name: item.name, priceINR: item.priceINR, category: item.category, qty: 1 });
  }
  saveCart(cart);
}

export function updateCartQty(id, delta) {
  const cart = getCart()
    .map((c) => (c.id === id ? { ...c, qty: c.qty + delta } : c))
    .filter((c) => c.qty > 0);
  saveCart(cart);
}

export function clearCart() {
  saveCart([]);
}
