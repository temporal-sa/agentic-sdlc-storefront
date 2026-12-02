import { test } from "node:test";
import assert from "node:assert/strict";
import { addItem, createCart, filterProducts, formatMoney, itemCount, removeItem, subtotal, totals } from "../src/cart.js";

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
  assert.deepEqual(totals(cart), { subtotal: 16, tax: 1.28, total: 17.28 });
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

const catalog = [tee, mug, { id: "bottle", name: "Steel Bottle", price: 20 }];

test("filterProducts matches case-insensitively", () => {
  assert.deepEqual(filterProducts(catalog, "MUG").map((p) => p.id), ["mug"]);
});

test("filterProducts matches in the middle of a name", () => {
  assert.deepEqual(filterProducts(catalog, "eel bot").map((p) => p.id), ["bottle"]);
});

test("filterProducts returns an empty array when nothing matches", () => {
  assert.deepEqual(filterProducts(catalog, "zzz"), []);
});

test("filterProducts returns all products for blank queries", () => {
  assert.deepEqual(filterProducts(catalog, ""), catalog);
  assert.deepEqual(filterProducts(catalog, "   "), catalog);
});

test("filterProducts does not change its input", () => {
  const copy = structuredClone(catalog);
  const result = filterProducts(catalog, "");
  assert.notEqual(result, catalog);
  filterProducts(catalog, "mug");
  assert.deepEqual(catalog, copy);
});
