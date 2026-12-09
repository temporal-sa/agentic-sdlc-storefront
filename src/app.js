// DOM wiring for the storefront. Business rules live in cart.js.
import {
  FREE_SHIPPING_THRESHOLD,
  addItem,
  createCart,
  formatMoney,
  freeShippingRemaining,
  itemCount,
  removeItem,
  totals,
} from "./cart.js";

let cart = createCart();
let products = [];

async function main() {
  const response = await fetch("./products.json");
  products = await response.json();
  renderProducts();
  renderCart();
}

function renderProducts() {
  const grid = document.querySelector("#products");
  grid.innerHTML = "";
  for (const product of products) {
    const card = document.createElement("article");
    card.className = "product";
    card.innerHTML = `
      <div class="product-emoji" aria-hidden="true">${product.emoji}</div>
      <h3>${product.name}</h3>
      <p class="price">${formatMoney(product.price)}</p>
      <button type="button">Add to cart</button>`;
    card.querySelector("button").addEventListener("click", () => {
      cart = addItem(cart, product);
      renderCart();
    });
    grid.appendChild(card);
  }
}

function renderCart() {
  const list = document.querySelector("#cart-items");
  list.innerHTML = "";
  for (const item of cart.items) {
    const row = document.createElement("li");
    row.innerHTML = `<span>${item.name} × ${item.quantity}</span>
      <span>${formatMoney(item.price * item.quantity)}</span>
      <button type="button" class="link" aria-label="Remove ${item.name}">Remove</button>`;
    row.querySelector("button").addEventListener("click", () => {
      cart = removeItem(cart, item.id);
      renderCart();
    });
    list.appendChild(row);
  }
  const { subtotal, shipping, tax, total } = totals(cart);
  document.querySelector("#cart-count").textContent = String(itemCount(cart));
  document.querySelector("#subtotal").textContent = formatMoney(subtotal);
  document.querySelector("#shipping").textContent = shipping === 0 ? "Free" : formatMoney(shipping);
  document.querySelector("#tax").textContent = formatMoney(tax);
  document.querySelector("#total").textContent = formatMoney(total);
  document.querySelector("#empty").hidden = cart.items.length > 0;

  const progressBlock = document.querySelector("#shipping-progress");
  progressBlock.hidden = cart.items.length === 0;
  const progressBar = progressBlock.querySelector('[role="progressbar"]');
  const progressFill = progressBlock.querySelector(".progress-fill");
  const pct = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);
  progressFill.style.width = `${pct}%`;
  progressBar.setAttribute("aria-valuemax", String(FREE_SHIPPING_THRESHOLD));
  progressBar.setAttribute("aria-valuenow", String(subtotal));

  const remaining = freeShippingRemaining(cart);
  document.querySelector("#shipping-message").textContent =
    remaining > 0
      ? `You're ${formatMoney(remaining)} away from free shipping`
      : "You've unlocked free shipping";
}

main();
