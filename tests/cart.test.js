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

test("shipping constants match spec", () => {
  assert.equal(FREE_SHIPPING_THRESHOLD, 75);
  assert.equal(SHIPPING_FEE, 6);
});

test("shippingFor returns 0 for empty cart, 6 below threshold, and 0 at or above threshold", () => {
  assert.equal(shippingFor(0), 0);
  assert.equal(shippingFor(16), 6);
  assert.equal(shippingFor(74.99), 6);
  assert.equal(shippingFor(75), 0);
  assert.equal(shippingFor(120), 0);
});

test("totals has no shipping on empty cart or at/above free shipping threshold", () => {
  assert.deepEqual(totals(createCart()), { subtotal: 0, shipping: 0, tax: 0, total: 0 });

  const freeCart = addItem(createCart(), { id: "jacket", name: "Jacket", price: 75 });
  assert.deepEqual(totals(freeCart), { subtotal: 75, shipping: 0, tax: 6, total: 81 });
});

test("freeShippingProgress for empty cart", () => {
  assert.deepEqual(freeShippingProgress(createCart()), {
    threshold: 75,
    remaining: 75,
    progress: 0,
    unlocked: false,
  });
});

test("freeShippingProgress below threshold rounds remaining to cents", () => {
  const cart = addItem(createCart(), { id: "sticker", name: "Sticker", price: 19.99 });
  const result = freeShippingProgress(cart);
  assert.equal(result.threshold, 75);
  assert.equal(result.remaining, 55.01);
  assert.equal(result.unlocked, false);
  assert.ok(Math.abs(result.progress - 19.99 / 75) < 1e-12);
});

test("freeShippingProgress at and above threshold clamps progress to 1", () => {
  const atThreshold = addItem(createCart(), { id: "pack", name: "Pack", price: 75 });
  assert.deepEqual(freeShippingProgress(atThreshold), {
    threshold: 75,
    remaining: 0,
    progress: 1,
    unlocked: true,
  });

  const aboveThreshold = addItem(createCart(), tee, 3); // 84
  assert.deepEqual(freeShippingProgress(aboveThreshold), {
    threshold: 75,
    remaining: 0,
    progress: 1,
    unlocked: true,
  });
});
