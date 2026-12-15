import { test } from "node:test";
import assert from "node:assert/strict";
import {
  FREE_SHIPPING_THRESHOLD,
  SHIPPING_FEE,
  addItem,
  createCart,
  formatMoney,
  freeShippingProgress,
  itemCount,
  removeItem,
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

test("totals add shipping and 8% tax on subtotal rounded to cents", () => {
  const cart = addItem(createCart(), mug);
  assert.deepEqual(totals(cart), { subtotal: 16, shipping: 6, tax: 1.28, total: 23.28 });
});

test("totals for empty cart have zero shipping, tax, and total", () => {
  assert.deepEqual(totals(createCart()), { subtotal: 0, shipping: 0, tax: 0, total: 0 });
});

test("totals waive shipping at or above the free shipping threshold", () => {
  const cart = addItem(createCart(), tee, 3); // subtotal: 84
  assert.deepEqual(totals(cart), { subtotal: 84, shipping: 0, tax: 6.72, total: 90.72 });
});

test("shippingFor returns 0 for empty or >= threshold, and SHIPPING_FEE otherwise", () => {
  assert.equal(SHIPPING_FEE, 6);
  assert.equal(FREE_SHIPPING_THRESHOLD, 75);
  assert.equal(shippingFor(0), 0);
  assert.equal(shippingFor(16), 6);
  assert.equal(shippingFor(74.99), 6);
  assert.equal(shippingFor(75), 0);
  assert.equal(shippingFor(120), 0);
});

test("freeShippingProgress tracks remaining amount, clamped progress, and unlocked state", () => {
  assert.deepEqual(freeShippingProgress(createCart()), {
    threshold: 75,
    remaining: 75,
    progress: 0,
    unlocked: false,
  });

  const partial = addItem(createCart(), { id: "pin", name: "Pin", price: 16.33 });
  assert.deepEqual(freeShippingProgress(partial), {
    threshold: 75,
    remaining: 58.67,
    progress: 16.33 / 75,
    unlocked: false,
  });

  const exact = addItem(createCart(), { id: "jacket", name: "Jacket", price: 75 });
  assert.deepEqual(freeShippingProgress(exact), {
    threshold: 75,
    remaining: 0,
    progress: 1,
    unlocked: true,
  });

  const over = addItem(createCart(), tee, 3); // 84
  assert.deepEqual(freeShippingProgress(over), {
    threshold: 75,
    remaining: 0,
    progress: 1,
    unlocked: true,
  });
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
