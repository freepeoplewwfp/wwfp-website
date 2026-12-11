// WWFP shop cart — localStorage, zero dependencies.
// Item shape: {product_id, title, price_cents, image, shop_slug, qty}
const KEY = 'wwfp_cart';
const API = 'https://api.wwfp.global';

export function imgSrc(path) {
  if (!path) return '';
  if (/^https?:\/\//.test(path)) return path;
  return API + (path.startsWith('/') ? path : '/' + path);
}

export function fmtPrice(cents, currency = 'EUR') {
  const v = Number(cents || 0) / 100;
  const s = v % 1 === 0 ? String(v) : v.toFixed(2).replace('.', ',');
  return currency === 'EUR' ? s + ' €' : s + ' ' + currency;
}

export function getCart() {
  try {
    const c = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(c) ? c : [];
  } catch {
    return [];
  }
}

function save(items) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {}
  window.dispatchEvent(new CustomEvent('wwfp-cart-change', { detail: { items } }));
}

// product: {product_id, title, price_cents, image, shop_slug}
export function addToCart(product, qty = 1) {
  const items = getCart();
  const n = Math.max(1, Math.floor(Number(qty) || 1));
  const hit = items.find(i => i.product_id === product.product_id);
  if (hit) {
    hit.qty = (hit.qty || 1) + n;
  } else {
    items.push({
      product_id: product.product_id,
      title: product.title,
      price_cents: product.price_cents,
      image: product.image || '',
      shop_slug: product.shop_slug || '',
      qty: n,
    });
  }
  save(items);
}

export function setQty(productId, qty) {
  let items = getCart();
  const n = Math.floor(Number(qty) || 0);
  if (n <= 0) items = items.filter(i => i.product_id !== productId);
  else {
    const hit = items.find(i => i.product_id === productId);
    if (hit) hit.qty = n;
  }
  save(items);
}

export function removeFromCart(productId) {
  save(getCart().filter(i => i.product_id !== productId));
}

export function clearCart() {
  save([]);
}

export function cartCount() {
  return getCart().reduce((s, i) => s + (Number(i.qty) || 0), 0);
}

export function cartSubtotal() {
  return getCart().reduce((s, i) => s + (Number(i.price_cents) || 0) * (Number(i.qty) || 0), 0);
}
