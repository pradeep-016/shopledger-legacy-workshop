var test = require('node:test');
var assert = require('node:assert/strict');

var pricing = require('../lib/pricing');
var invoice = require('../lib/invoice');

test('invoice GST and totals match the values billed for the order', function () {
  var items = [{
    id: 2,
    sku: 'DAL-1',
    name: 'Toor Dal',
    hsn: '0713',
    price: 1000,
    qty: 1
  }];
  var billed = pricing.computeTotals(items, 'SAVE10');
  var order = {
    id: 1001,
    items: items,
    coupon: 'SAVE10',
    subtotal: billed.subtotal,
    discount: billed.discount,
    tax: billed.tax,
    total: billed.total
  };
  var printed = invoice.computeInvoiceFigures(order);

  assert.deepEqual({
    subtotal: printed.subtotal,
    discount: printed.discount,
    tax: printed.tax,
    cgst: printed.cgst,
    sgst: printed.sgst,
    total: printed.total
  }, {
    subtotal: billed.subtotal,
    discount: billed.discount,
    tax: billed.tax,
    cgst: billed.cgst,
    sgst: billed.sgst,
    total: billed.total
  });
});
