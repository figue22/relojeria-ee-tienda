import test from "node:test";
import assert from "node:assert/strict";
import { parseStoredCart, serializeCart } from "../lib/cart-storage.ts";
import {
  addCartItem,
  calculateCartTotal,
  calculateLineSubtotal,
  countCartUnits,
  reconcileCartItems,
  removeCartItem,
  updateCartItemQuantity,
} from "../lib/cart.ts";

test("countCartUnits sums quantities of all lines", () => {
  assert.equal(countCartUnits([]), 0);
  assert.equal(
    countCartUnits([
      { colorId: "c1", quantity: 2 },
      { colorId: "c2", quantity: 3 },
    ]),
    5
  );
});

test("addCartItem creates a new line at the end when color is not in cart", () => {
  const result = addCartItem([], { colorId: "c1", quantity: 2, availableStock: 5 });
  assert.deepEqual(result.items, [{ colorId: "c1", quantity: 2 }]);
  assert.equal(result.addedQuantity, 2);
  assert.equal(result.limited, false);
});

test("addCartItem sums quantity for same color and keeps order of incorporation", () => {
  const initial = [
    { colorId: "c1", quantity: 1 },
    { colorId: "c2", quantity: 1 },
  ];
  const result = addCartItem(initial, { colorId: "c1", quantity: 2, availableStock: 10 });
  assert.deepEqual(result.items, [
    { colorId: "c1", quantity: 3 },
    { colorId: "c2", quantity: 1 },
  ]);
  assert.equal(result.addedQuantity, 2);
  assert.equal(result.limited, false);
});

test("addCartItem creates a different line for a different color of same context", () => {
  const initial = [{ colorId: "c1", quantity: 1 }];
  const result = addCartItem(initial, { colorId: "c2", quantity: 1, availableStock: 4 });
  assert.deepEqual(result.items, [
    { colorId: "c1", quantity: 1 },
    { colorId: "c2", quantity: 1 },
  ]);
  assert.equal(result.limited, false);
});

test("addCartItem limits quantity to available stock and reports limitation", () => {
  const initial = [{ colorId: "c1", quantity: 3 }];
  const result = addCartItem(initial, { colorId: "c1", quantity: 4, availableStock: 5 });
  assert.deepEqual(result.items, [{ colorId: "c1", quantity: 5 }]);
  assert.equal(result.addedQuantity, 2);
  assert.equal(result.limited, true);
});

test("addCartItem does not exceed stock when already at limit", () => {
  const initial = [{ colorId: "c1", quantity: 5 }];
  const result = addCartItem(initial, { colorId: "c1", quantity: 1, availableStock: 5 });
  assert.deepEqual(result.items, [{ colorId: "c1", quantity: 5 }]);
  assert.equal(result.addedQuantity, 0);
  assert.equal(result.limited, true);
});

test("addCartItem limits new line quantity to available stock", () => {
  const result = addCartItem([], { colorId: "c1", quantity: 8, availableStock: 3 });
  assert.deepEqual(result.items, [{ colorId: "c1", quantity: 3 }]);
  assert.equal(result.addedQuantity, 3);
  assert.equal(result.limited, true);
});

test("updateCartItemQuantity clamps quantity between 1 and available stock", () => {
  const initial = [
    { colorId: "c1", quantity: 2 },
    { colorId: "c2", quantity: 1 },
  ];
  assert.deepEqual(updateCartItemQuantity(initial, "c1", 5, 4), [
    { colorId: "c1", quantity: 4 },
    { colorId: "c2", quantity: 1 },
  ]);
  assert.deepEqual(updateCartItemQuantity(initial, "c1", 0, 4), [
    { colorId: "c1", quantity: 1 },
    { colorId: "c2", quantity: 1 },
  ]);
  assert.deepEqual(updateCartItemQuantity(initial, "c1", 3, 4), [
    { colorId: "c1", quantity: 3 },
    { colorId: "c2", quantity: 1 },
  ]);
});

test("removeCartItem removes the line by colorId", () => {
  const initial = [
    { colorId: "c1", quantity: 2 },
    { colorId: "c2", quantity: 1 },
  ];
  assert.deepEqual(removeCartItem(initial, "c1"), [{ colorId: "c2", quantity: 1 }]);
  assert.deepEqual(removeCartItem(initial, "missing"), initial);
});

test("calculateLineSubtotal and calculateCartTotal compute totals in COP", () => {
  assert.equal(calculateLineSubtotal(150000, 2), 300000);
  assert.equal(calculateLineSubtotal(99000, 1), 99000);
  assert.equal(
    calculateCartTotal([
      { unitPrice: 150000, quantity: 2 },
      { unitPrice: 99000, quantity: 1 },
    ]),
    399000
  );
  assert.equal(calculateCartTotal([]), 0);
});

test("addCartItem removes an existing line when available stock is zero", () => {
  const result = addCartItem([{ colorId: "c1", quantity: 2 }], {
    colorId: "c1",
    quantity: 1,
    availableStock: 0,
  });
  assert.deepEqual(result.items, []);
  assert.equal(result.addedQuantity, 0);
  assert.equal(result.limited, true);
});

test("reconcileCartItems clamps hydrated items to current stock and removes unavailable colors", () => {
  const now = 1_700_000_000_000;
  const raw = serializeCart(
    [
      { colorId: "c1", quantity: 5 },
      { colorId: "c2", quantity: 2 },
      { colorId: "c3", quantity: 1 },
    ],
    now
  );
  const parsed = parseStoredCart(raw, now);
  assert.equal(parsed.status, "ok");
  if (parsed.status !== "ok") return;

  assert.deepEqual(
    reconcileCartItems(parsed.items, { c1: 3, c2: 0 }),
    [{ colorId: "c1", quantity: 3 }]
  );
});
