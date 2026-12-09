import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addItem,
  createCart,
  formatMoney,
  FREE_SHIPPING_THRESHOLD,
  freeShippingRemaining,
  itemCount,
  removeItem,
  shipping,
  SHIPPING_FEE,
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

test("totals add 8% tax rounded to cents and shipping", () => {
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

test("empty cart has zero shipping and zero totals", () => {
  const cart = createCart();
  assert.equal(shipping(cart), 0);
  assert.deepEqual(totals(cart), { subtotal: 0, shipping: 0, tax: 0, total: 0 });
});

test("shipping applies flat fee below threshold and is free at or above threshold", () => {
  assert.equal(FREE_SHIPPING_THRESHOLD, 75);
  assert.equal(SHIPPING_FEE, 6);

  const justBelow = addItem(createCart(), { id: "item", name: "Item", price: 74.99 });
  assert.equal(shipping(justBelow), 6);

  const atThreshold = addItem(createCart(), { id: "item", name: "Item", price: 75 });
  assert.equal(shipping(atThreshold), 0);

  const aboveThreshold = addItem(createCart(), { id: "item", name: "Item", price: 90 });
  assert.equal(shipping(aboveThreshold), 0);
});

test("totals compute tax on subtotal only, excluding shipping", () => {
  const underThreshold = addItem(createCart(), { id: "item", name: "Item", price: 50 });
  assert.deepEqual(totals(underThreshold), {
    subtotal: 50,
    shipping: 6,
    tax: 4,
    total: 60,
  });

  const atThreshold = addItem(createCart(), { id: "item", name: "Item", price: 75 });
  assert.deepEqual(totals(atThreshold), {
    subtotal: 75,
    shipping: 0,
    tax: 6,
    total: 81,
  });
});

test("freeShippingRemaining returns amount needed for free shipping", () => {
  assert.equal(freeShippingRemaining(createCart()), 75);

  const partial = addItem(createCart(), { id: "item", name: "Item", price: 16 });
  assert.equal(freeShippingRemaining(partial), 59);

  const justBelow = addItem(createCart(), { id: "item", name: "Item", price: 74.99 });
  assert.equal(freeShippingRemaining(justBelow), 0.01);

  const atThreshold = addItem(createCart(), { id: "item", name: "Item", price: 75 });
  assert.equal(freeShippingRemaining(atThreshold), 0);

  const aboveThreshold = addItem(createCart(), { id: "item", name: "Item", price: 100 });
  assert.equal(freeShippingRemaining(aboveThreshold), 0);
});
