// DOM wiring for the storefront. Business rules live in cart.js.
import { addItem, applyDiscountCode, createCart, formatMoney, itemCount, removeItem, totals } from "./cart.js";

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
  const { subtotal, discount, tax, total } = totals(cart);
  const hasDiscount = discount > 0;
  document.querySelector("#discount-label").hidden = !hasDiscount;
  document.querySelector("#discount").hidden = !hasDiscount;
  document.querySelector("#discount").textContent = hasDiscount ? "−" + formatMoney(discount) : "";
  document.querySelector("#cart-count").textContent = String(itemCount(cart));
  document.querySelector("#subtotal").textContent = formatMoney(subtotal);
  document.querySelector("#tax").textContent = formatMoney(tax);
  document.querySelector("#total").textContent = formatMoney(total);
  document.querySelector("#empty").hidden = cart.items.length > 0;
}

document.querySelector("#discount-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const errorEl = document.querySelector("#discount-error");
  const result = applyDiscountCode(cart, document.querySelector("#discount-code").value);
  if (result.error) {
    errorEl.textContent = result.error;
    errorEl.hidden = false;
    return;
  }
  errorEl.hidden = true;
  errorEl.textContent = "";
  cart = result.cart;
  renderCart();
});

main();
