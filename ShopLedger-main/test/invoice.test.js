'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

function order(id, items, coupon) {
  return { id: id, items: items, coupon: coupon || '' };
}

var order1001 = order(1001, [
  { id: 8, name: 'Assam CTC Masala Chai 250g', sku: 'BEV-001', price: 140, qty: 2, hsn: '0902', gstRate: 18 },
  { id: 2, name: 'Unpolished Toor Dal 1kg', sku: 'GRN-002', price: 165, qty: 2, hsn: '0713', gstRate: 5 }
]);

var order1002 = order(1002, [
  { id: 1, name: 'Indrayani Basmati Rice 5kg', sku: 'GRN-001', price: 640, qty: 1, hsn: '1006', gstRate: 5 },
  { id: 4, name: 'Cold-Pressed Sunflower Oil 1L', sku: 'OIL-001', price: 190, qty: 2, hsn: '1512', gstRate: 5 }
], 'SAVE10');

var order1004 = order(1004, [
  { id: 5, name: 'Cold-Pressed Groundnut Oil 5L', sku: 'OIL-002', price: 1120, qty: 2, hsn: '1508', gstRate: 5 }
], 'SAVE10');

var order1008 = order(1008, [
  { id: 8, name: 'Assam CTC Masala Chai 250g', sku: 'BEV-001', price: 140, qty: 1, hsn: '0902', gstRate: 18 },
  { id: 12, name: 'Kokum Sherbet Concentrate 750ml', sku: 'BEV-003', price: 180, qty: 2, hsn: '2106', gstRate: 18 }
]);

function assertCheckoutAndCurrentInvoice(currentOrder, expectedCheckout, expectedInvoice) {
  var checkout = pricing.computeTotals(currentOrder.items, currentOrder.coupon);
  var figures = invoice.computeInvoiceFigures(currentOrder);
  assert.equal(checkout.subtotal, expectedCheckout.subtotal);
  assert.equal(checkout.discount, expectedCheckout.discount);
  assert.equal(checkout.tax, expectedCheckout.tax);
  assert.equal(checkout.total, expectedCheckout.total);
  assert.deepEqual(
    { subtotal: figures.subtotal, discount: figures.discount, tax: figures.tax, cgst: figures.cgst, sgst: figures.sgst, total: figures.total },
    expectedInvoice
  );
}

test('CURRENT BEHAVIOUR: order #1001 mixed 18% and 5% slabs without coupon', function () {
  assertCheckoutAndCurrentInvoice(order1001,
    { subtotal: 610, discount: 0, tax: 66.9, total: 676.9 },
    { subtotal: 610, discount: 0, tax: 66.9, cgst: 33.45, sgst: 33.45, total: 676.9 }
  );
});

test('INVOICE FIX: order #1002 SAVE10 uses checkout discount before tax', function () {
  assertCheckoutAndCurrentInvoice(order1002,
    { subtotal: 1020, discount: 102, tax: 45.9, total: 963.9 },
    { subtotal: 1020, discount: 102, tax: 45.9, cgst: 22.95, sgst: 22.95, total: 963.9 }
  );
});

test('INVOICE FIX: order #1004 SAVE10 is capped at ₹150 before tax', function () {
  assertCheckoutAndCurrentInvoice(order1004,
    { subtotal: 2240, discount: 150, tax: 104.5, total: 2194.5 },
    { subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5 }
  );
});

test('CURRENT BEHAVIOUR: order #1008 all 18% slabs without coupon', function () {
  assertCheckoutAndCurrentInvoice(order1008,
    { subtotal: 500, discount: 0, tax: 90, total: 590 },
    { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590 }
  );
});

test('Invoice matches checkout subtotal, capped pre-tax discount, GST split, and line GST', function () {
  [order1001, order1002, order1004, order1008].forEach(function (currentOrder) {
    var checkout = pricing.computeTotals(currentOrder.items, currentOrder.coupon);
    var figures = invoice.computeInvoiceFigures(currentOrder);

    assert.deepEqual(
      { subtotal: figures.subtotal, discount: figures.discount, tax: figures.tax, cgst: figures.cgst, sgst: figures.sgst, total: figures.total },
      { subtotal: checkout.subtotal, discount: checkout.discount, tax: checkout.tax, cgst: checkout.cgst, sgst: checkout.sgst, total: checkout.total },
      'invoice totals should match checkout for order #' + currentOrder.id
    );
    assert.deepEqual(figures.rows.map(function (row) {
      return { hsn: row.hsn, gstPercent: row.gstPercent, lineTax: row.lineTax };
    }), checkout.lines.map(function (line) {
      return { hsn: line.hsn, gstPercent: line.gstPercent, lineTax: line.tax };
    }), 'invoice line GST should match checkout for order #' + currentOrder.id);
  });
});
