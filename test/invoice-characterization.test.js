var test = require('node:test');
var assert = require('node:assert/strict');

var pricing = require('../lib/pricing');
var invoice = require('../lib/invoice');

function riceOrder(price, coupon) {
  var items = [{
    id: 1,
    sku: 'RICE-1',
    name: 'Rice',
    hsn: '1006',
    price: price,
    qty: 1
  }];
  var totals = pricing.computeTotals(items, coupon || '');

  return {
    id: 1,
    customer: 'In-memory customer',
    items: items,
    coupon: coupon || '',
    subtotal: totals.subtotal,
    discount: totals.discount,
    tax: totals.tax,
    total: totals.total
  };
}

test('invoice uses the HSN GST slab used for the billed total', function () {
  var order = riceOrder(1000, '');
  var billed = pricing.computeTotals(order.items, order.coupon);
  var printed = invoice.computeInvoiceFigures(order);

  assert.equal(billed.tax, 50);
  assert.equal(billed.total, 1050);
  assert.equal(printed.rows[0].gstPercent, 5);
  assert.equal(printed.tax, 50);
  assert.equal(printed.cgst, 25);
  assert.equal(printed.sgst, 25);
  assert.equal(printed.total, 1050);
});

test('invoice percentage discount and post-discount GST match the billed values', function () {
  var order = riceOrder(1000, 'SAVE10');
  var billed = pricing.computeTotals(order.items, order.coupon);
  var printed = invoice.computeInvoiceFigures(order);

  assert.equal(billed.discount, 100);
  assert.equal(billed.tax, 45);
  assert.equal(billed.total, 945);
  assert.equal(printed.discount, 100);
  assert.equal(printed.tax, 45);
  assert.equal(printed.total, 945);
});

test('invoice percentage coupon calculation applies the configured maximum discount', function () {
  var order = riceOrder(2000, 'SAVE10');
  var billed = pricing.computeTotals(order.items, order.coupon);
  var printed = invoice.computeInvoiceFigures(order);

  assert.equal(billed.discount, 150);
  assert.equal(printed.discount, 150);
});

test('invoice does not apply a flat coupon below its minimum order value', function () {
  var order = riceOrder(100, 'FLAT50');
  var printed = invoice.computeInvoiceFigures(order);

  assert.equal(pricing.computeTotals(order.items, order.coupon).discount, 0);
  assert.equal(printed.discount, 0);
  assert.equal(printed.total, 105);
});

test('invoice line rows retain gross and show GST after apportioned coupon discount', function () {
  var order = riceOrder(1000, 'SAVE10');
  var printed = invoice.computeInvoiceFigures(order);

  assert.deepEqual(printed.rows[0], {
    name: 'Rice',
    sku: 'RICE-1',
    hsn: '1006',
    qty: 1,
    price: 1000,
    gstPercent: 5,
    line: 1000,
    lineTax: 45
  });
});

test('invoice omits the reconciliation notice when it matches the billed total', function () {
  var order = riceOrder(1000, '');
  var html = invoice.render(order);

  assert.doesNotMatch(html, /Accountant Reconciliation Notice/);
});
