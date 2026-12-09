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

test("totals add 8% tax on subtotal only and $6 shipping below threshold", () => {
  const cart = addItem(createCart(), mug);
  assert.deepEqual(totals(cart), { subtotal: 16, shipping: 6, tax: 1.28, total: 23.28 });
});

test("shipping constants have expected values", () => {
  assert.equal(SHIPPING_FEE, 6);
  assert.equal(FREE_SHIPPING_THRESHOLD, 79);
});

test("totals for an empty cart have zero shipping, tax, and total", () => {
  assert.deepEqual(totals(createCart()), { subtotal: 0, shipping: 0, tax: 0, total: 0 });
});

test("totals charge shipping at $78.99 and tax excludes shipping", () => {
  const cart = addItem(createCart(), { id: "item", name: "Item", price: 78.99 });
  assert.deepEqual(totals(cart), { subtotal: 78.99, shipping: 6, tax: 6.32, total: 91.31 });
});

test("totals waive shipping at exactly $79", () => {
  const cart = addItem(createCart(), { id: "item", name: "Item", price: 79 });
  assert.deepEqual(totals(cart), { subtotal: 79, shipping: 0, tax: 6.32, total: 85.32 });
});

test("totals waive shipping above $79", () => {
  const cart = addItem(createCart(), { id: "item", name: "Item", price: 100 });
  assert.deepEqual(totals(cart), { subtotal: 100, shipping: 0, tax: 8, total: 108 });
});

test("freeShippingProgress for empty cart", () => {
  assert.deepEqual(freeShippingProgress(createCart()), {
    threshold: 79,
    remaining: 79,
    fraction: 0,
    unlocked: false,
  });
});

test("freeShippingProgress just below threshold ($78.99)", () => {
  const cart = addItem(createCart(), { id: "item", name: "Item", price: 78.99 });
  assert.deepEqual(freeShippingProgress(cart), {
    threshold: 79,
    remaining: 0.01,
    fraction: 78.99 / 79,
    unlocked: false,
  });
});

test("freeShippingProgress at exact threshold ($79)", () => {
  const cart = addItem(createCart(), { id: "item", name: "Item", price: 79 });
  assert.deepEqual(freeShippingProgress(cart), {
    threshold: 79,
    remaining: 0,
    fraction: 1,
    unlocked: true,
  });
});

test("freeShippingProgress above threshold", () => {
  const cart = addItem(createCart(), { id: "item", name: "Item", price: 100 });
  assert.deepEqual(freeShippingProgress(cart), {
    threshold: 79,
    remaining: 0,
    fraction: 1,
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
