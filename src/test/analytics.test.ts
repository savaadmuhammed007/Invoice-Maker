import { describe, it, expect } from 'vitest';
import {
  computeInvoiceStats,
  computeMonthlyTrend,
  computeQuotationStats,
  computeTopClients,
  filterByTimeframe,
  getAvailableCurrencies,
} from '@/lib/analytics';
import type { Invoice } from '@/hooks/useInvoices';
import type { Quotation } from '@/hooks/useQuotations';

const makeInvoice = (overrides: Partial<Invoice>): Invoice => ({
  id: 'inv-1',
  company_id: 'comp-1',
  invoice_number: 'INV-0001',
  client_name: 'Client A',
  client_email: null,
  client_address: null,
  client_phone: null,
  issue_date: '2026-05-10',
  due_date: null,
  status: 'paid',
  subtotal: 100,
  tax_rate: 0,
  tax_amount: 0,
  discount_percent: 0,
  discount_amount: 0,
  total: 100,
  currency: 'USD',
  notes: null,
  created_at: '2026-05-10T00:00:00Z',
  updated_at: '2026-05-10T00:00:00Z',
  ...overrides,
});

const makeQuotation = (overrides: Partial<Quotation>): Quotation => ({
  id: 'quo-1',
  company_id: 'comp-1',
  quotation_number: 'QUO-0001',
  client_name: 'Client A',
  client_email: null,
  client_address: null,
  client_phone: null,
  issue_date: '2026-05-10',
  valid_until: null,
  status: 'sent',
  subtotal: 200,
  tax_rate: 0,
  tax_amount: 0,
  discount_percent: 0,
  discount_amount: 0,
  total: 200,
  currency: 'USD',
  notes: null,
  converted_invoice_id: null,
  created_at: '2026-05-10T00:00:00Z',
  updated_at: '2026-05-10T00:00:00Z',
  ...overrides,
});

describe('analytics helpers', () => {
  it('computes invoice revenue, outstanding, overdue, and collection efficiency', () => {
    const invoices = [
      makeInvoice({ id: '1', status: 'paid', total: 600 }),
      makeInvoice({ id: '2', status: 'overdue', total: 250 }),
      makeInvoice({ id: '3', status: 'sent', total: 150 }),
      makeInvoice({ id: '4', status: 'draft', total: 500 }),
    ];

    const stats = computeInvoiceStats(invoices);

    expect(stats.totalCount).toBe(4);
    expect(stats.paidCount).toBe(1);
    expect(stats.overdueCount).toBe(1);
    expect(stats.totalRevenue).toBe(600);
    expect(stats.totalOutstanding).toBe(400);
    expect(stats.totalOverdue).toBe(250);
    expect(stats.totalBilled).toBe(1000);
    expect(stats.collectionEfficiency).toBeCloseTo(60);
    expect(stats.paymentRate).toBeCloseTo((1 / 3) * 100);
  });

  it('computes quotation pipeline and conversion rate', () => {
    const quotations = [
      makeQuotation({ id: '1', status: 'accepted', total: 300 }),
      makeQuotation({ id: '2', status: 'converted', total: 700 }),
      makeQuotation({ id: '3', status: 'declined', total: 500 }),
      makeQuotation({ id: '4', status: 'sent', total: 200 }),
    ];

    const stats = computeQuotationStats(quotations);

    expect(stats.totalCount).toBe(4);
    expect(stats.openCount).toBe(1);
    expect(stats.acceptedOrConvertedCount).toBe(2);
    expect(stats.declinedOrExpiredCount).toBe(1);
    expect(stats.totalQuotedValue).toBe(1700);
    expect(stats.wonValue).toBe(1000);
    expect(stats.conversionRate).toBeCloseTo((2 / 3) * 100);
  });

  it('filters records by timeframe and aggregates monthly trends', () => {
    const now = new Date('2026-06-15T12:00:00Z');
    const invoices = [
      makeInvoice({ id: '1', issue_date: '2026-06-05', status: 'paid', total: 400 }),
      makeInvoice({ id: '2', issue_date: '2026-04-12', status: 'unpaid', total: 150 }),
      makeInvoice({ id: '3', issue_date: '2025-11-01', status: 'paid', total: 900 }),
    ];
    const quotations = [
      makeQuotation({ id: 'q1', issue_date: '2026-06-02', total: 300 }),
    ];

    const filtered = filterByTimeframe(invoices, '3m', now);
    expect(filtered.map((i) => i.id)).toEqual(['1', '2']);

    const trend = computeMonthlyTrend(filtered, quotations, '3m', now);
    expect(trend).toHaveLength(3);
    expect(trend[0].name).toBe('Apr 2026');
    expect(trend[0].outstanding).toBe(150);
    expect(trend[2].name).toBe('Jun 2026');
    expect(trend[2].revenue).toBe(400);
    expect(trend[2].quoted).toBe(300);
    expect(trend[2].quotations).toBe(1);
  });

  it('ranks top clients and lists unique currencies', () => {
    const invoices = [
      makeInvoice({ id: '1', client_name: 'Beta Corp', status: 'paid', total: 200, currency: 'EUR' }),
      makeInvoice({ id: '2', client_name: 'Alpha LLC', status: 'paid', total: 500, currency: 'USD' }),
      makeInvoice({ id: '3', client_name: 'Alpha LLC', status: 'sent', total: 100, currency: 'USD' }),
    ];
    const quotations = [makeQuotation({ currency: 'INR' })];

    const top = computeTopClients(invoices, 5);
    expect(top[0].clientName).toBe('Alpha LLC');
    expect(top[0].paidRevenue).toBe(500);
    expect(top[0].outstandingAmount).toBe(100);
    expect(top[1].clientName).toBe('Beta Corp');

    expect(getAvailableCurrencies(invoices, quotations, 'USD')).toEqual(['EUR', 'INR', 'USD']);
  });

  it('filters records and builds monthly buckets for custom date ranges', () => {
    const now = new Date('2026-06-15T12:00:00Z');
    const invoices = [
      makeInvoice({ id: '1', issue_date: '2026-02-10', status: 'paid', total: 100 }),
      makeInvoice({ id: '2', issue_date: '2026-03-15', status: 'paid', total: 250 }),
      makeInvoice({ id: '3', issue_date: '2026-04-20', status: 'paid', total: 400 }),
      makeInvoice({ id: '4', issue_date: '2026-05-05', status: 'paid', total: 900 }),
    ];

    const range = { from: '2026-03-01', to: '2026-04-30' };
    const filtered = filterByTimeframe(invoices, 'custom', now, range);
    expect(filtered.map((i) => i.id)).toEqual(['2', '3']);

    const trend = computeMonthlyTrend(filtered, [], 'custom', now, range);
    expect(trend.map((p) => p.name)).toEqual(['Mar 2026', 'Apr 2026']);
    expect(trend[0].revenue).toBe(250);
    expect(trend[1].revenue).toBe(400);
  });
});
