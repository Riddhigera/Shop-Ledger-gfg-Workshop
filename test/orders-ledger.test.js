'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var orders = require('../lib/orders');
var dates = require('../lib/dates');
var ledger = require('../lib/ledger');

function orderDb() {
  return {
    orders: [
      { id: 1008, date: '15/03/2022' },
      { id: 1004, date: '30/01/2022' },
      { id: 1001, date: '28/12/2021' }
    ]
  };
}

function customerDb() {
  return {
    customers: [{
      id: 1,
      name: 'Meera Joshi',
      openingBalance: 450,
      totalBilled: 1982.01,
      totalSettled: 1200,
      balance: 1232.01
    }],
    settlements: [],
    nextSettlementId: 501
  };
}

test('Order history sorts DD/MM/YYYY values by calendar date', function () {
  var result = orders.list(orderDb());
  assert.deepEqual(result.map(function (order) { return order.date; }), [
    '15/03/2022', '30/01/2022', '28/12/2021'
  ]);
});

test('Date picker range includes matching DD/MM/YYYY orders', function () {
  var result = orders.list(orderDb(), { from: '2022-01-30', to: '2022-03-15' });
  assert.deepEqual(result.map(function (order) { return order.date; }), ['15/03/2022', '30/01/2022']);
});

test('normalizeDateKey returns chronological keys for ISO and stored dates', function () {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '2022-03-15');
  assert.equal(dates.normalizeDateKey('30/01/2022'), '2022-01-30');
});

test('CURRENT BEHAVIOUR: numeric settlement subtracts 500 from Meera balance', function () {
  var db = customerDb();
  var result = ledger.recordSettlement(db, 1, 500);
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('String settlement amount is converted before updating totalSettled', function () {
  var db = customerDb();
  var result = ledger.recordSettlement(db, 1, '500');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: zero and negative settlements are rejected without changes', function () {
  [0, -1].forEach(function (amount) {
    var db = customerDb();
    var result = ledger.recordSettlement(db, 1, amount);
    assert.equal(result.ok, false);
    assert.equal(db.customers[0].totalSettled, 1200);
    assert.equal(db.settlements.length, 0);
  });
});

test('Non-numeric settlement amount is rejected without mutation', function () {
  var db = customerDb();
  var result = ledger.recordSettlement(db, 1, 'not-a-number');
  assert.equal(result.ok, false);
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.customers[0].balance, 1232.01);
  assert.equal(db.settlements.length, 0);
});

test('Orders sort newest first and YYYY-MM-DD filters include matching DD/MM/YYYY orders', function () {
  var db = orderDb();
  assert.deepEqual(orders.list(db).map(function (order) { return order.date; }), [
    '15/03/2022', '30/01/2022', '28/12/2021'
  ]);
  assert.deepEqual(orders.list(db, { from: '2022-01-30', to: '2022-03-15' }).map(function (order) {
    return order.date;
  }), ['15/03/2022', '30/01/2022']);
});

test('normalizeDateKey returns a chronological key for picker and stored dates', function () {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '2022-03-15');
  assert.equal(dates.normalizeDateKey('15/03/2022'), '2022-03-15');
});

test('string settlement is converted to a number and produces Meera balance ₹732.01', function () {
  var db = customerDb();
  var result = ledger.recordSettlement(db, 1, '500');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('zero, negative, and non-numeric settlements are rejected without mutation', function () {
  [0, -1, 'not-a-number', '', true].forEach(function (amount) {
    var db = customerDb();
    var result = ledger.recordSettlement(db, 1, amount);
    assert.equal(result.ok, false);
    assert.equal(db.customers[0].totalSettled, 1200);
    assert.equal(db.customers[0].balance, 1232.01);
    assert.equal(db.settlements.length, 0);
  });
});
