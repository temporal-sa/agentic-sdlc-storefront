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
  shipping,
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

test("totals add 8% tax rounded to cents", () => {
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

test("shipping is 0 for an empty cart", () => {
  const cart = createCart();
  assert.equal(shipping(cart), 0);
  assert.deepEqual(totals(cart), { subtotal: 0, shipping: 0, tax: 0, total: 0 });
});

test("shipping is $6 when subtotal is just under $75", () => {
  const cart = addItem(createCart(), { id: "almost", name: "Almost", price: 74.99 });
  assert.equal(shipping(cart), SHIPPING_FEE);
});

test("shipping is $0 when subtotal is exactly $75", () => {
  const cart = addItem(createCart(), { id: "exact", name: "Exact", price: 75 });
  assert.equal(shipping(cart), 0);
});

test("shipping is $0 when subtotal is over $75", () => {
  const cart = addItem(createCart(), tee, 3);
  assert.equal(subtotal(cart), 84);
  assert.equal(shipping(cart), 0);
});

test("tax is calculated on subtotal excluding shipping", () => {
  const cart = addItem(createCart(), { id: "fifty", name: "Fifty", price: 50 });
  const result = totals(cart);
  assert.equal(result.shipping, 6);
  assert.equal(result.tax, 4);
  assert.equal(result.total, 60);
});

test("freeShippingProgress tracks threshold, remaining, progress, and unlocked", () => {
  assert.deepEqual(freeShippingProgress(createCart()), {
    threshold: FREE_SHIPPING_THRESHOLD,
    remaining: 75,
    progress: 0,
    unlocked: false,
  });

  const halfCart = addItem(createCart(), { id: "half", name: "Half", price: 37.5 });
  assert.deepEqual(freeShippingProgress(halfCart), {
    threshold: 75,
    remaining: 37.5,
    progress: 0.5,
    unlocked: false,
  });

  const justUnderCart = addItem(createCart(), { id: "almost", name: "Almost", price: 74.99 });
  assert.deepEqual(freeShippingProgress(justUnderCart), {
    threshold: 75,
    remaining: 0.01,
    progress: 74.99 / 75,
    unlocked: false,
  });

  const exactCart = addItem(createCart(), { id: "exact", name: "Exact", price: 75 });
  assert.deepEqual(freeShippingProgress(exactCart), {
    threshold: 75,
    remaining: 0,
    progress: 1,
    unlocked: true,
  });

  const overCart = addItem(createCart(), tee, 3);
  assert.deepEqual(freeShippingProgress(overCart), {
    threshold: 75,
    remaining: 0,
    progress: 1,
    unlocked: true,
  });
});
