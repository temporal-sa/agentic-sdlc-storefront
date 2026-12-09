// Pure cart logic. Everything here is covered by tests/cart.test.js and has no DOM access,
// so it runs the same in the browser and under `node --test`. Money helpers come from the
// orbit-money package (package.json for Node, the import map in index.html for the browser).

import { formatMoney, roundCents } from "orbit-money";

export { formatMoney };

export const TAX_RATE = 0.08;
export const SHIPPING_FEE = 6;
export const FREE_SHIPPING_THRESHOLD = 79;

export function createCart() {
  return { items: [] };
}

export function addItem(cart, product, quantity = 1) {
  if (quantity <= 0) throw new Error("quantity must be positive");
  const existing = cart.items.find((item) => item.id === product.id);
  if (existing) {
    return {
      ...cart,
      items: cart.items.map((item) =>
        item.id === product.id ? { ...item, quantity: item.quantity + quantity } : item,
      ),
    };
  }
  return { ...cart, items: [...cart.items, { id: product.id, name: product.name, price: product.price, quantity }] };
}

export function removeItem(cart, productId) {
  return { ...cart, items: cart.items.filter((item) => item.id !== productId) };
}

export function itemCount(cart) {
  return cart.items.reduce((sum, item) => sum + item.quantity, 0);
}

export function subtotal(cart) {
  return roundCents(cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0));
}

export function totals(cart) {
  const sub = subtotal(cart);
  const shipping = roundCents(sub === 0 || sub >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE);
  const tax = roundCents(sub * TAX_RATE);
  return { subtotal: sub, shipping, tax, total: roundCents(sub + shipping + tax) };
}

export function freeShippingProgress(cart) {
  const sub = subtotal(cart);
  const threshold = roundCents(FREE_SHIPPING_THRESHOLD);
  const unlocked = sub >= threshold;
  const remaining = roundCents(Math.max(0, threshold - sub));
  const fraction = Math.min(1, Math.max(0, sub / threshold));
  return { threshold, remaining, fraction, unlocked };
}

