import { test } from "node:test";
import assert from "node:assert/strict";
import { INVALID_CODE_MESSAGE, applyDiscountCode, addItem, createCart, formatMoney, itemCount, removeItem, subtotal, totals } from "../src/cart.js";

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
  assert.deepEqual(totals(cart), { subtotal: 16, discount: 0, tax: 1.28, total: 17.28 });
});

test("discount code is case-insensitive and trimmed", () => {
  const { cart, error } = applyDiscountCode(createCart(), "  orbit10 ");
  assert.equal(error, null);
  assert.equal(cart.discountCode, "ORBIT10");
});

test("invalid code returns error and leaves cart unchanged", () => {
  const cart = createCart();
  const result = applyDiscountCode(cart, "nope");
  assert.equal(result.error, INVALID_CODE_MESSAGE);
  assert.equal(result.cart, cart);
});

test("invalid code does not replace an applied one", () => {
  const { cart } = applyDiscountCode(createCart(), "ORBIT10");
  const result = applyDiscountCode(cart, "bad");
  assert.equal(result.cart, cart);
  assert.equal(result.cart.discountCode, "ORBIT10");
});

test("ORBIT10 on $16 gives 1.6 discount, 1.15 tax, 15.55 total", () => {
  const { cart } = applyDiscountCode(addItem(createCart(), mug), "ORBIT10");
  assert.deepEqual(totals(cart), { subtotal: 16, discount: 1.6, tax: 1.15, total: 15.55 });
});

test("tax is calculated after the discount", () => {
  const { cart } = applyDiscountCode(addItem(createCart(), tee), "ORBIT10");
  const t = totals(cart);
  assert.equal(t.discount, 2.8);
  assert.equal(t.tax, 2.02);
});

test("discount carries through addItem and removeItem", () => {
  const { cart } = applyDiscountCode(createCart(), "ORBIT10");
  const added = addItem(cart, tee);
  assert.equal(added.discountCode, "ORBIT10");
  assert.equal(removeItem(added, "tee").discountCode, "ORBIT10");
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
