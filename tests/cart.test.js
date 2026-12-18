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

test("totals add shipping and 8% tax on subtotal only", () => {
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

test("shippingFor returns 0 for empty cart, 6 below threshold, and 0 at or above threshold", () => {
  assert.equal(FREE_SHIPPING_THRESHOLD, 75);
  assert.equal(SHIPPING_FEE, 6);
  assert.equal(shippingFor(0), 0);
  assert.equal(shippingFor(74.99), 6);
  assert.equal(shippingFor(75), 0);
  assert.equal(shippingFor(100), 0);
});

test("totals for empty cart have zero shipping, tax, and total", () => {
  assert.deepEqual(totals(createCart()), { subtotal: 0, shipping: 0, tax: 0, total: 0 });
});

test("totals tax is computed on subtotal only, excluding shipping", () => {
  const item = { id: "item", name: "Item", price: 74.99 };
  const cart = addItem(createCart(), item);
  assert.deepEqual(totals(cart), { subtotal: 74.99, shipping: 6, tax: 6, total: 86.99 });
});

test("totals waive shipping at and above threshold", () => {
  const exact = addItem(createCart(), { id: "exact", name: "Exact", price: 75 });
  assert.deepEqual(totals(exact), { subtotal: 75, shipping: 0, tax: 6, total: 81 });

  const above = addItem(createCart(), { id: "above", name: "Above", price: 100 });
  assert.deepEqual(totals(above), { subtotal: 100, shipping: 0, tax: 8, total: 108 });
});

test("freeShippingProgress tracks remaining, percent, and unlocked", () => {
  assert.deepEqual(freeShippingProgress(createCart()), {
    remaining: 75,
    percent: 0,
    unlocked: false,
  });

  const half = addItem(createCart(), { id: "half", name: "Half", price: 37.5 });
  assert.deepEqual(freeShippingProgress(half), {
    remaining: 37.5,
    percent: 50,
    unlocked: false,
  });

  const almost = addItem(createCart(), { id: "almost", name: "Almost", price: 74.99 });
  const almostProgress = freeShippingProgress(almost);
  assert.equal(almostProgress.remaining, 0.01);
  assert.equal(almostProgress.unlocked, false);
  assert.ok(almostProgress.percent > 99 && almostProgress.percent < 100);

  const exact = addItem(createCart(), { id: "exact", name: "Exact", price: 75 });
  assert.deepEqual(freeShippingProgress(exact), {
    remaining: 0,
    percent: 100,
    unlocked: true,
  });

  const above = addItem(createCart(), { id: "above", name: "Above", price: 120 });
  assert.deepEqual(freeShippingProgress(above), {
    remaining: 0,
    percent: 100,
    unlocked: true,
  });
});
