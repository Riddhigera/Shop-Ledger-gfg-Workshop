'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var inventory = require('../lib/inventory');
var orders = require('../lib/orders');

function product(stock, reserved) {
  return { id: 7, sku: 'SKU-7', name: 'Test Item', hsn: '1006', price: 10, stock: stock, reserved: reserved };
}

function lineItem(qty) {
  // Match the order-line shape built by routes/orders.js.
  return { id: 7, sku: 'SKU-7', name: 'Test Item', hsn: '1006', price: 10, qty: qty };
}

test('Inventory check permits buying the last sellable unit', function () {
  var result = inventory.check([product(1, 0)], [lineItem(1)]);
  assert.deepEqual(result, { ok: true });
});

test('CURRENT BEHAVIOUR: inventory.check also rejects quantity above sellable stock', function () {
  var result = inventory.check([product(1, 0)], [lineItem(2)]);
  assert.deepEqual(result, { ok: false, msg: 'Test Item is out of stock (1 sellable available)' });
});

test('CURRENT BEHAVIOUR: inventory.check accepts quantity zero when stock is available', function () {
  var result = inventory.check([product(1, 0)], [lineItem(0)]);
  assert.deepEqual(result, { ok: true });
});

test('Inventory check permits the final unit after subtracting reserved stock', function () {
  var result = inventory.check([product(4, 3)], [lineItem(1)]);
  assert.deepEqual(result, { ok: true });
});

test('Cancelling a pending order restores its physical stock', function () {
  var p = product(5, 2);
  var db = {
    products: [p],
    orders: [{ id: 42, status: 'pending', paymentMode: 'cash', items: [lineItem(1)], total: 10 }]
  };
  var before = { stock: p.stock, reserved: p.reserved };
  inventory.reserve(db.products, db.orders[0].items);
  var afterReserve = { stock: p.stock, reserved: p.reserved };
  var result = orders.cancel(db, 42, 'test cancellation');
  var afterCancel = { stock: p.stock, reserved: p.reserved };

  assert.deepEqual(before, { stock: 5, reserved: 2 });
  assert.deepEqual(afterReserve, { stock: 4, reserved: 2 });
  assert.equal(result.ok, true);
  assert.deepEqual(afterCancel, { stock: 5, reserved: 2 });
});

test('Inventory check permits exactly the remaining sellable quantity and rejects more', function () {
  assert.equal(inventory.check([product(1, 0)], [lineItem(1)]).ok, true);
  assert.equal(inventory.check([product(1, 0)], [lineItem(2)]).ok, false);
  assert.equal(inventory.check([product(4, 3)], [lineItem(1)]).ok, true);
});

test('Cancelling an order restores stock exactly once and preserves reserved units', function () {
  var p = product(5, 2);
  var db = {
    products: [p],
    orders: [{ id: 42, status: 'pending', paymentMode: 'cash', items: [lineItem(1)], total: 10 }]
  };
  inventory.reserve(db.products, db.orders[0].items);
  assert.deepEqual({ stock: p.stock, reserved: p.reserved }, { stock: 4, reserved: 2 });

  var result = orders.cancel(db, 42, 'test cancellation');
  assert.equal(result.ok, true);
  assert.deepEqual({ stock: p.stock, reserved: p.reserved }, { stock: 5, reserved: 2 });

  var duplicate = orders.cancel(db, 42, 'duplicate cancellation');
  assert.equal(duplicate.ok, false);
  assert.deepEqual({ stock: p.stock, reserved: p.reserved }, { stock: 5, reserved: 2 });
});
