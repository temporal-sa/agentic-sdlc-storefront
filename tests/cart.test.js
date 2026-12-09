import { test } from "node:test";
import assert from "node:assert/strict";
import {
  FREE_SHIPPING_THRESHOLD,
  SHIPPING_FEE,
  addItem,
  createCart,
  formatMoney,
  freeShippingRemaining,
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
  assert.deepEqual(totals(cart), { subtotal: 16, shipping: SHIPPING_FEE, tax: 1.28, total: 23.28 });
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

test("shippingFor charges flat fee below threshold and is free at or above threshold or when empty", () => {
  assert.equal(shippingFor(0), 0);
  assert.equal(shippingFor(16), SHIPPING_FEE);
  assert.equal(shippingFor(FREE_SHIPPING_THRESHOLD - 0.01), SHIPPING_FEE);
  assert.equal(shippingFor(FREE_SHIPPING_THRESHOLD), 0);
  assert.equal(shippingFor(FREE_SHIPPING_THRESHOLD + 20), 0);
});

test("totals on an empty cart has zero shipping, tax, and total", () => {
  assert.deepEqual(totals(createCart()), { subtotal: 0, shipping: 0, tax: 0, total: 0 });
});

test("totals exclude shipping from tax and waive shipping at threshold", () => {
  const below = addItem(createCart(), tee, 2); // subtotal 56
  assert.deepEqual(totals(below), {
    subtotal: 56,
    shipping: SHIPPING_FEE,
    tax: 4.48,
    total: 66.48,
  });

  const atThreshold = addItem(createCart(), mug, 5); // subtotal 80
  assert.deepEqual(totals(atThreshold), {
    subtotal: FREE_SHIPPING_THRESHOLD,
    shipping: 0,
    tax: 6.4,
    total: 86.4,
  });
});

test("freeShippingRemaining returns amount needed for free shipping", () => {
  const empty = createCart();
  assert.equal(freeShippingRemaining(empty), FREE_SHIPPING_THRESHOLD);

  const partial = addItem(empty, tee, 2); // subtotal 56
  assert.equal(freeShippingRemaining(partial), FREE_SHIPPING_THRESHOLD - 56);

  const exact = addItem(empty, mug, 5); // subtotal 80
  assert.equal(freeShippingRemaining(exact), 0);

  const over = addItem(exact, mug); // subtotal 96
  assert.equal(freeShippingRemaining(over), 0);
});
