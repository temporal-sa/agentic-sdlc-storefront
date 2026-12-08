import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addItem,
  amountToFreeShipping,
  createCart,
  formatMoney,
  FREE_SHIPPING_THRESHOLD,
  itemCount,
  removeItem,
  SHIPPING_FEE,
  shippingFor,
  subtotal,
  totals,
} from "../src/cart.js";

const tee = { id: "tee", name: "Tee", price: 28 };
const mug = { id: "mug", name: "Mug", price: 16 };

test("adding the same product twice increases its quantity", () => {
  const cart = addItem(addItem(createCart(), tee), tee);
  assert.equal(cart.items.length, 1);
  assert.equal(itemCount(cart), 2);
});

test("subtotal sums price times quantity", () => {
  const cart = addItem(addItem(createCart(), tee, 2), mug);
  assert.equal(subtotal(cart), 72);
});

test("totals add 8% tax on subtotal and shipping", () => {
  const cart = addItem(createCart(), mug);
  assert.deepEqual(totals(cart), { subtotal: 16, shipping: 6, tax: 1.28, total: 23.28 });
});

test("removing a product drops it from the cart", () => {
  const cart = removeItem(addItem(addItem(createCart(), tee), mug), "tee");
  assert.deepEqual(cart.items.map((i) => i.id), ["mug"]);
});

test("quantity must be positive", () => {
  assert.throws(() => addItem(createCart(), tee, 0));
});

test("money is formatted with two decimals", () => {
  assert.equal(formatMoney(5), "$5.00");
});

test("shipping constants match business rules", () => {
  assert.equal(FREE_SHIPPING_THRESHOLD, 75);
  assert.equal(SHIPPING_FEE, 6);
});

test("shippingFor returns 0 for an empty cart", () => {
  assert.equal(shippingFor(createCart()), 0);
});

test("shippingFor charges $6 below $75 and $0 at or above $75", () => {
  const under = addItem(addItem(createCart(), tee, 2), mug); // 72
  assert.equal(shippingFor(under), 6);

  const exact = addItem(createCart(), { id: "jacket", name: "Jacket", price: 75 });
  assert.equal(shippingFor(exact), 0);

  const over = addItem(createCart(), tee, 3); // 84
  assert.equal(shippingFor(over), 0);
});

test("amountToFreeShipping returns remaining amount rounded to cents, clamped at 0", () => {
  assert.equal(amountToFreeShipping(createCart()), 75);

  const under = addItem(createCart(), { id: "cap", name: "Cap", price: 19.99 });
  assert.equal(amountToFreeShipping(under), 55.01);

  const exact = addItem(createCart(), { id: "jacket", name: "Jacket", price: 75 });
  assert.equal(amountToFreeShipping(exact), 0);

  const over = addItem(createCart(), tee, 3);
  assert.equal(amountToFreeShipping(over), 0);
});

test("totals gives free shipping at $75+ and taxes subtotal only", () => {
  assert.deepEqual(totals(createCart()), { subtotal: 0, shipping: 0, tax: 0, total: 0 });

  const over = addItem(createCart(), tee, 3); // 84
  assert.deepEqual(totals(over), { subtotal: 84, shipping: 0, tax: 6.72, total: 90.72 });
});
