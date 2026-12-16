import { test } from "node:test";
import assert from "node:assert/strict";
import {
  FREE_SHIPPING_THRESHOLD,
  SHIPPING_FLAT,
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

test("totals add 8% tax on subtotal only and include shipping", () => {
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
  assert.equal(SHIPPING_FLAT, 6);
});

test("shippingFor returns 0 for empty/non-positive or >= threshold, and 6 otherwise", () => {
  assert.equal(shippingFor(0), 0);
  assert.equal(shippingFor(-5), 0);
  assert.equal(shippingFor(1), 6);
  assert.equal(shippingFor(74.99), 6);
  assert.equal(shippingFor(75), 0);
  assert.equal(shippingFor(120), 0);
});

test("freeShippingProgress tracks threshold, remaining, progress, and unlocked", () => {
  const empty = createCart();
  assert.deepEqual(freeShippingProgress(empty), {
    threshold: 75,
    remaining: 75,
    progress: 0,
    unlocked: false,
  });

  const half = addItem(createCart(), { id: "half", name: "Half", price: 37.5 });
  assert.deepEqual(freeShippingProgress(half), {
    threshold: 75,
    remaining: 37.5,
    progress: 0.5,
    unlocked: false,
  });

  const almost = addItem(createCart(), { id: "almost", name: "Almost", price: 74.99 });
  const almostProgress = freeShippingProgress(almost);
  assert.equal(almostProgress.threshold, 75);
  assert.equal(almostProgress.remaining, 0.01);
  assert.equal(almostProgress.unlocked, false);
  assert.ok(almostProgress.progress > 0.99 && almostProgress.progress < 1);

  const exact = addItem(createCart(), { id: "exact", name: "Exact", price: 75 });
  assert.deepEqual(freeShippingProgress(exact), {
    threshold: 75,
    remaining: 0,
    progress: 1,
    unlocked: true,
  });

  const over = addItem(createCart(), tee, 3);
  assert.deepEqual(freeShippingProgress(over), {
    threshold: 75,
    remaining: 0,
    progress: 1,
    unlocked: true,
  });
});

test("totals handles empty cart, at-threshold, and above-threshold carts", () => {
  assert.deepEqual(totals(createCart()), { subtotal: 0, shipping: 0, tax: 0, total: 0 });

  const atThreshold = addItem(createCart(), { id: "bundle", name: "Bundle", price: 75 });
  assert.deepEqual(totals(atThreshold), { subtotal: 75, shipping: 0, tax: 6, total: 81 });

  const aboveThreshold = addItem(createCart(), tee, 3);
  assert.deepEqual(totals(aboveThreshold), { subtotal: 84, shipping: 0, tax: 6.72, total: 90.72 });
});
