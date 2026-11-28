'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const inventory = require('../lib/inventory');
const orders = require('../lib/orders');

function makeProduct(overrides = {}) {
  return {
    id: 1,
    sku: 'TEST-001',
    name: 'Test product',
    hsn: '1006',
    price: 10,
    stock: 1,
    reserved: 0,
    ...overrides
  };
}

// Match the order line object assembled in routes/orders.js.
function routeOrderLine(product, qty) {
  return {
    id: product.id,
    sku: product.sku,
    name: product.name,
    hsn: product.hsn,
    price: product.price,
    qty
  };
}

test('inventory.check allows qty 1 when sellable stock is 1', () => {
  const product = makeProduct({ stock: 1, reserved: 0 });

  assert.deepEqual(inventory.check([product], [routeOrderLine(product, 1)]), { ok: true });
});

test('CURRENT BEHAVIOUR: inventory.check rejects qty 2 when sellable stock is 1', () => {
  const product = makeProduct({ stock: 1, reserved: 0 });

  assert.deepEqual(inventory.check([product], [routeOrderLine(product, 2)]), {
    ok: false,
    msg: 'Test product is out of stock (1 sellable available)'
  });
});

test('CURRENT BEHAVIOUR: inventory.check accepts qty 0 when sellable stock is 1', () => {
  const product = makeProduct({ stock: 1, reserved: 0 });

  assert.deepEqual(inventory.check([product], [routeOrderLine(product, 0)]), { ok: true });
});

test('inventory.check allows the one sellable unit when stock is 4 and reserved is 3', () => {
  const product = makeProduct({ stock: 4, reserved: 3 });

  assert.deepEqual(inventory.check([product], [routeOrderLine(product, 1)]), { ok: true });
});

test('cancelling a pending reserved order restores stock after reserve', () => {
  const product = makeProduct({ stock: 6, reserved: 2 });
  const items = [routeOrderLine(product, 2)];
  const db = {
    products: [product],
    orders: [{
      id: 1001,
      status: 'pending',
      paymentMode: 'cash',
      items
    }]
  };

  const beforeOrder = { stock: product.stock, reserved: product.reserved };
  inventory.reserve(db.products, items);
  const afterReserve = { stock: product.stock, reserved: product.reserved };

  const result = orders.cancel(db, 1001, 'Characterization test');
  const afterCancel = { stock: product.stock, reserved: product.reserved };

  assert.deepEqual(beforeOrder, { stock: 6, reserved: 2 });
  assert.deepEqual(afterReserve, { stock: 4, reserved: 2 });
  assert.equal(result.ok, true);
  assert.equal(result.order.status, 'cancelled');
  assert.deepEqual(afterCancel, { stock: 6, reserved: 2 });
});

test('CORRECT BEHAVIOUR: allow exactly sellable stock and restore cancelled order stock exactly once', () => {
  const product = makeProduct({ stock: 5, reserved: 2 });
  const items = [routeOrderLine(product, 3)];

  assert.deepEqual(inventory.check([product], items), { ok: true });
  assert.deepEqual(inventory.check([product], [routeOrderLine(product, 4)]), {
    ok: false,
    msg: 'Test product is out of stock (3 sellable available)'
  });
  assert.deepEqual(inventory.check([product], [
    routeOrderLine(product, 2),
    routeOrderLine(product, 2)
  ]), {
    ok: false,
    msg: 'Test product is out of stock (3 sellable available)'
  });

  const db = {
    products: [product],
    orders: [{
      id: 1002,
      status: 'pending',
      paymentMode: 'cash',
      items
    }]
  };

  inventory.reserve(db.products, items);
  assert.deepEqual({ stock: product.stock, reserved: product.reserved }, { stock: 2, reserved: 2 });

  const firstCancel = orders.cancel(db, 1002, 'Characterization test');
  assert.equal(firstCancel.ok, true);
  assert.deepEqual({ stock: product.stock, reserved: product.reserved }, { stock: 5, reserved: 2 });

  const secondCancel = orders.cancel(db, 1002, 'Duplicate cancellation');
  assert.equal(secondCancel.ok, false);
  assert.deepEqual({ stock: product.stock, reserved: product.reserved }, { stock: 5, reserved: 2 });
});
