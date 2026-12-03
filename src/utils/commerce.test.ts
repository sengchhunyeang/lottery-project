import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregatePeriodSeries,
  buildOrdersCsv,
  calculateCartTotals,
  computeTopProducts,
  formatMoney,
  generateOrderCode,
  getOrderStepIndex,
  getStockHealth,
  summarizeFinancials,
  validateCheckoutForm,
  validateProductForm,
} from './commerce';
import type { Expense, Order, Product } from '../types';

const sampleProducts: Product[] = [
  {
    id: 'p1',
    sku: 'CH-ANG-01',
    name: 'ចាបអាំងទឹកឃ្មុំគល់ស្លឹកគ្រៃ',
    categoryId: 'cat-ang',
    priceKhr: 18000,
    costKhr: 10000,
    stock: 20,
    lowStockThreshold: 5,
    unit: '១ ក្បាល',
    description: '',
    spiceOptions: ['ធម្មតា'],
    imageUrl: '',
    featured: true,
    active: true,
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
  },
  {
    id: 'p2',
    sku: 'CH-CHN-01',
    name: 'ចាបចៀនស្រួយស្លឹកក្រូចសើច',
    categoryId: 'cat-chien',
    priceKhr: 20000,
    costKhr: 11000,
    stock: 3,
    lowStockThreshold: 5,
    unit: '១ ក្បាល',
    description: '',
    spiceOptions: ['ធម្មតា'],
    imageUrl: '',
    featured: true,
    active: true,
    createdAt: '2026-11-01T00:00:00Z',
    updatedAt: '2026-11-01T00:00:00Z',
  },
];

test('formatMoney formats KHR and USD accurately', () => {
  assert.equal(formatMoney(18000, 'KHR', 4100), '18,000 ៛');
  assert.equal(formatMoney(41000, 'USD', 4100), '$10.00');
});

test('getStockHealth classifies stock accurately', () => {
  assert.equal(getStockHealth({ stock: 0, lowStockThreshold: 5 }), 'out_of_stock');
  assert.equal(getStockHealth({ stock: 4, lowStockThreshold: 5 }), 'low_stock');
  assert.equal(getStockHealth({ stock: 12, lowStockThreshold: 5 }), 'in_stock');
});

test('calculateCartTotals applies delivery fee below threshold and waives it at/above threshold', () => {
  const settings = { deliveryFeeKhr: 6000, freeDeliveryThresholdKhr: 60000 };

  const below = calculateCartTotals(
    [{ productId: 'p1', quantity: 2, spiceOption: 'ធម្មតា' }],
    sampleProducts,
    settings
  );
  assert.equal(below.subtotalKhr, 36000);
  assert.equal(below.deliveryFeeKhr, 6000);
  assert.equal(below.totalKhr, 42000);
  assert.equal(below.freeDeliveryRemainingKhr, 24000);
  assert.equal(below.qualifiesForFreeDelivery, false);

  const above = calculateCartTotals(
    [
      { productId: 'p1', quantity: 2, spiceOption: 'ធម្មតា' },
      { productId: 'p2', quantity: 2, spiceOption: 'ធម្មតា' },
    ],
    sampleProducts,
    settings
  );
  assert.equal(above.subtotalKhr, 76000);
  assert.equal(above.deliveryFeeKhr, 0);
  assert.equal(above.totalKhr, 76000);
  assert.equal(above.qualifiesForFreeDelivery, true);
});

test('generateOrderCode increments highest existing order number', () => {
  const next = generateOrderCode([{ code: 'CH-2026-1001' }, { code: 'CH-2026-1007' }], 2026);
  assert.equal(next, 'CH-2026-1008');
});

test('validateCheckoutForm rejects empty/invalid inputs and accepts valid Cambodian contact data', () => {
  const bad = validateCheckoutForm({ customerName: '', customerPhone: '123', deliveryAddress: 'PP' });
  assert.ok(bad.customerName);
  assert.ok(bad.customerPhone);
  assert.ok(bad.deliveryAddress);

  const good = validateCheckoutForm({
    customerName: 'សុខ ដារ៉ា',
    customerPhone: '012 889 900',
    deliveryAddress: 'ផ្ទះលេខ ២៥ ផ្លូវ ២៧១ ភ្នំពេញ',
  });
  assert.deepEqual(good, {});
});

test('validateProductForm enforces valid SKU, name, and positive price', () => {
  const bad = validateProductForm({
    name: 'A',
    sku: 'invalid sku!',
    categoryId: '',
    priceKhr: 0,
    costKhr: -10,
    stock: -1,
  });
  assert.ok(bad.name);
  assert.ok(bad.sku);
  assert.ok(bad.categoryId);
  assert.ok(bad.priceKhr);
  assert.ok(bad.costKhr);
  assert.ok(bad.stock);
});

test('summarizeFinancials, aggregatePeriodSeries, computeTopProducts, and CSV exclude cancelled orders', () => {
  const orders: Order[] = [
    {
      id: 'o1',
      code: 'CH-2026-1001',
      customerId: 'c1',
      customerName: 'ដារ៉ា',
      customerPhone: '012345678',
      deliveryAddress: 'ភ្នំពេញ',
      note: '',
      paymentMethod: 'cod',
      status: 'completed',
      items: [
        {
          productId: 'p1',
          productName: 'ចាបអាំង',
          sku: 'CH-ANG-01',
          unitPriceKhr: 18000,
          unitCostKhr: 10000,
          quantity: 3,
          spiceOption: 'ធម្មតា',
          imageUrl: '',
        },
      ],
      subtotalKhr: 54000,
      deliveryFeeKhr: 6000,
      totalKhr: 60000,
      createdAt: '2026-12-02T09:00:00Z',
      updatedAt: '2026-12-02T10:00:00Z',
    },
    {
      id: 'o2',
      code: 'CH-2026-1002',
      customerId: 'c1',
      customerName: 'ដារ៉ា',
      customerPhone: '012345678',
      deliveryAddress: 'ភ្នំពេញ',
      note: '',
      paymentMethod: 'aba_khqr',
      status: 'cancelled',
      items: [
        {
          productId: 'p2',
          productName: 'ចាបចៀន',
          sku: 'CH-CHN-01',
          unitPriceKhr: 20000,
          unitCostKhr: 11000,
          quantity: 2,
          spiceOption: 'ធម្មតា',
          imageUrl: '',
        },
      ],
      subtotalKhr: 40000,
      deliveryFeeKhr: 6000,
      totalKhr: 46000,
      createdAt: '2026-12-02T11:00:00Z',
      updatedAt: '2026-12-02T11:30:00Z',
    },
  ];
  const expenses: Expense[] = [
    {
      id: 'e1',
      title: 'ធ្យូងអាំង',
      category: 'charcoal_gas',
      amountKhr: 15000,
      date: '2026-12-02',
      note: '',
      createdBy: 'Admin',
    },
  ];

  const summary = summarizeFinancials(orders, expenses);
  assert.equal(summary.revenueKhr, 60000);
  assert.equal(summary.cogsKhr, 30000);
  assert.equal(summary.expensesKhr, 15000);
  assert.equal(summary.netProfitKhr, 15000);
  assert.equal(summary.orderCount, 1);

  const daily = aggregatePeriodSeries(orders, expenses, 'daily', '2026-12-02');
  assert.equal(daily.length, 7);
  assert.equal(daily[6].revenueKhr, 60000);
  assert.equal(daily[6].expensesKhr, 15000);

  const top = computeTopProducts(orders);
  assert.equal(top.length, 1);
  assert.equal(top[0].unitsSold, 3);

  assert.equal(getOrderStepIndex('delivering'), 2);
  assert.equal(getOrderStepIndex('cancelled'), -1);

  const csv = buildOrdersCsv(orders);
  assert.ok(csv.includes('CH-2026-1001'));
});
