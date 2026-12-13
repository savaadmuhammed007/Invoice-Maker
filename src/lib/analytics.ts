import {
  format,
  subMonths,
  startOfMonth,
  endOfMonth,
  startOfYear,
  isWithinInterval,
  parseISO,
  isValid,
} from 'date-fns';
import type { Invoice } from '@/hooks/useInvoices';
import type { Quotation } from '@/hooks/useQuotations';

export type AnalyticsTimeframe = '3m' | '6m' | '12m' | 'ytd' | 'all' | 'custom';

export interface CustomDateRange {
  from?: string;
  to?: string;
}

export const TIMEFRAME_OPTIONS: Array<{ value: AnalyticsTimeframe; label: string }> = [
  { value: '3m', label: 'Last 3 Months' },
  { value: '6m', label: 'Last 6 Months' },
  { value: '12m', label: 'Last 12 Months' },
  { value: 'ytd', label: 'Year to Date' },
  { value: 'all', label: 'All Time' },
  { value: 'custom', label: 'Custom Range' },
];

function safeParseDate(dateStr: string): Date | null {
  if (!dateStr) return null;
  const parsed = parseISO(dateStr);
  if (!isValid(parsed)) {
    const fallback = new Date(dateStr);
    if (!isValid(fallback)) return null;
    const year = fallback.getFullYear();
    return year >= 1970 && year <= 2100 ? fallback : null;
  }
  const year = parsed.getFullYear();
  return year >= 1970 && year <= 2100 ? parsed : null;
}

export function getTimeframeRange(
  timeframe: AnalyticsTimeframe,
  now: Date = new Date(),
  customRange?: CustomDateRange
): { start: Date | null; end: Date | null } {
  const end = endOfMonth(now);
  switch (timeframe) {
    case '3m':
      return { start: startOfMonth(subMonths(now, 2)), end };
    case '6m':
      return { start: startOfMonth(subMonths(now, 5)), end };
    case '12m':
      return { start: startOfMonth(subMonths(now, 11)), end };
    case 'ytd':
      return { start: startOfYear(now), end };
    case 'custom': {
      const fromDate = customRange?.from ? safeParseDate(customRange.from) : null;
      const toDate = customRange?.to ? safeParseDate(customRange.to) : null;
      const start = fromDate ? new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate(), 0, 0, 0, 0) : null;
      const customEnd = toDate ? new Date(toDate.getFullYear(), toDate.getMonth(), toDate.getDate(), 23, 59, 59, 999) : null;
      if (start && customEnd && start > customEnd) {
        return {
          start: new Date(customEnd.getFullYear(), customEnd.getMonth(), customEnd.getDate(), 0, 0, 0, 0),
          end: new Date(start.getFullYear(), start.getMonth(), start.getDate(), 23, 59, 59, 999),
        };
      }
      return { start, end: customEnd };
    }
    case 'all':
    default:
      return { start: null, end: null };
  }
}

export function filterByTimeframe<T extends { issue_date: string }>(
  items: T[],
  timeframe: AnalyticsTimeframe,
  now: Date = new Date(),
  customRange?: CustomDateRange
): T[] {
  const { start, end } = getTimeframeRange(timeframe, now, customRange);
  if (!start && !end) return items;

  return items.filter((item) => {
    const date = safeParseDate(item.issue_date);
    if (!date) return false;
    if (start && end) return isWithinInterval(date, { start, end });
    if (start) return date >= start;
    if (end) return date <= end;
    return true;
  });
}

export function getAvailableCurrencies(
  invoices: Invoice[],
  quotations: Quotation[],
  defaultCurrency: string
): string[] {
  const set = new Set<string>();
  if (defaultCurrency) set.add(defaultCurrency);
  invoices.forEach((inv) => {
    if (inv.currency) set.add(inv.currency);
  });
  quotations.forEach((q) => {
    if (q.currency) set.add(q.currency);
  });
  return Array.from(set).sort();
}

export interface InvoiceSummaryStats {
  totalCount: number;
  paidCount: number;
  unpaidCount: number;
  overdueCount: number;
  draftCount: number;
  totalBilled: number;
  totalRevenue: number;
  totalOutstanding: number;
  totalOverdue: number;
  avgInvoiceValue: number;
  paymentRate: number;
  collectionEfficiency: number;
}

export function computeInvoiceStats(invoices: Invoice[]): InvoiceSummaryStats {
  const totalCount = invoices.length;
  const paid = invoices.filter((i) => i.status === 'paid');
  const overdue = invoices.filter((i) => i.status === 'overdue');
  const unpaid = invoices.filter(
    (i) => i.status === 'unpaid' || i.status === 'sent' || i.status === 'overdue'
  );
  const draft = invoices.filter((i) => i.status === 'draft');

  const totalRevenue = paid.reduce((sum, i) => sum + Number(i.total), 0);
  const totalOutstanding = unpaid.reduce((sum, i) => sum + Number(i.total), 0);
  const totalOverdue = overdue.reduce((sum, i) => sum + Number(i.total), 0);
  const nonDraftInvoices = invoices.filter((i) => i.status !== 'draft');
  const totalBilled = nonDraftInvoices.reduce((sum, i) => sum + Number(i.total), 0);

  const avgInvoiceValue = totalCount > 0
    ? invoices.reduce((sum, i) => sum + Number(i.total), 0) / totalCount
    : 0;

  const paymentRate = nonDraftInvoices.length > 0
    ? (paid.length / nonDraftInvoices.length) * 100
    : 0;

  const collectionEfficiency = totalBilled > 0
    ? (totalRevenue / totalBilled) * 100
    : 0;

  return {
    totalCount,
    paidCount: paid.length,
    unpaidCount: unpaid.length,
    overdueCount: overdue.length,
    draftCount: draft.length,
    totalBilled,
    totalRevenue,
    totalOutstanding,
    totalOverdue,
    avgInvoiceValue,
    paymentRate,
    collectionEfficiency,
  };
}

export interface QuotationSummaryStats {
  totalCount: number;
  openCount: number;
  acceptedOrConvertedCount: number;
  declinedOrExpiredCount: number;
  totalQuotedValue: number;
  wonValue: number;
  conversionRate: number;
}

export function computeQuotationStats(quotations: Quotation[]): QuotationSummaryStats {
  const totalCount = quotations.length;
  const open = quotations.filter((q) => q.status === 'draft' || q.status === 'sent');
  const won = quotations.filter((q) => q.status === 'accepted' || q.status === 'converted');
  const lost = quotations.filter((q) => q.status === 'declined' || q.status === 'expired');

  const totalQuotedValue = quotations.reduce((sum, q) => sum + Number(q.total), 0);
  const wonValue = won.reduce((sum, q) => sum + Number(q.total), 0);
  const decidedCount = won.length + lost.length;
  const conversionRate = decidedCount > 0
    ? (won.length / decidedCount) * 100
    : totalCount > 0
      ? (won.length / totalCount) * 100
      : 0;

  return {
    totalCount,
    openCount: open.length,
    acceptedOrConvertedCount: won.length,
    declinedOrExpiredCount: lost.length,
    totalQuotedValue,
    wonValue,
    conversionRate,
  };
}

export interface MonthlyTrendPoint {
  name: string;
  revenue: number;
  outstanding: number;
  quoted: number;
  invoices: number;
  quotations: number;
}

export function computeMonthlyTrend(
  invoices: Invoice[],
  quotations: Quotation[],
  timeframe: AnalyticsTimeframe,
  now: Date = new Date(),
  customRange?: CustomDateRange
): MonthlyTrendPoint[] {
  const monthCount =
    timeframe === '3m' ? 3 :
    timeframe === '12m' ? 12 :
    timeframe === 'ytd' ? now.getMonth() + 1 :
    6;

  const months: Date[] = [];
  if (timeframe === 'custom') {
    const { start, end } = getTimeframeRange('custom', now, customRange);
    const allDates = [
      ...invoices.map((i) => safeParseDate(i.issue_date)),
      ...quotations.map((q) => safeParseDate(q.issue_date)),
    ].filter((d): d is Date => d !== null);

    const earliestSource =
      start ??
      (allDates.length > 0
        ? allDates.reduce((min, d) => (d < min ? d : min), allDates[0])
        : startOfMonth(subMonths(now, 5)));
    const latestSource =
      end ??
      (allDates.length > 0
        ? allDates.reduce((max, d) => (d > max ? d : max), allDates[0])
        : now);

    const earliest = startOfMonth(earliestSource);
    const latest = startOfMonth(latestSource);

    let cursor = earliest;
    let guard = 0;
    while (cursor <= latest && guard < 36) {
      months.push(cursor);
      cursor = startOfMonth(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1));
      guard++;
    }
    if (months.length === 0) months.push(latest);
  } else if (timeframe === 'all') {
    const allDates = [
      ...invoices.map((i) => safeParseDate(i.issue_date)),
      ...quotations.map((q) => safeParseDate(q.issue_date)),
    ].filter((d): d is Date => d !== null);

    if (allDates.length === 0) {
      for (let i = 5; i >= 0; i--) months.push(startOfMonth(subMonths(now, i)));
    } else {
      const earliest = startOfMonth(
        allDates.reduce((min, d) => (d < min ? d : min), allDates[0])
      );
      const latest = startOfMonth(now);
      let cursor = earliest;
      let guard = 0;
      while (cursor <= latest && guard < 36) {
        months.push(cursor);
        cursor = startOfMonth(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1));
        guard++;
      }
      if (months.length === 0) months.push(latest);
    }
  } else {
    for (let i = monthCount - 1; i >= 0; i--) {
      months.push(startOfMonth(subMonths(now, i)));
    }
  }

  return months.map((monthStart) => {
    const start = startOfMonth(monthStart);
    const end = endOfMonth(monthStart);

    const monthInvoices = invoices.filter((inv) => {
      const d = safeParseDate(inv.issue_date);
      return d ? isWithinInterval(d, { start, end }) : false;
    });

    const monthQuotations = quotations.filter((q) => {
      const d = safeParseDate(q.issue_date);
      return d ? isWithinInterval(d, { start, end }) : false;
    });

    const revenue = monthInvoices
      .filter((inv) => inv.status === 'paid')
      .reduce((sum, inv) => sum + Number(inv.total), 0);

    const outstanding = monthInvoices
      .filter((inv) => inv.status !== 'paid' && inv.status !== 'draft')
      .reduce((sum, inv) => sum + Number(inv.total), 0);

    const quoted = monthQuotations.reduce((sum, q) => sum + Number(q.total), 0);

    return {
      name: format(monthStart, 'MMM yyyy'),
      revenue,
      outstanding,
      quoted,
      invoices: monthInvoices.length,
      quotations: monthQuotations.length,
    };
  });
}

export interface TopClientEntry {
  clientName: string;
  paidRevenue: number;
  outstandingAmount: number;
  totalBilled: number;
  invoiceCount: number;
  sharePercent: number;
}

export function computeTopClients(invoices: Invoice[], limit = 5): TopClientEntry[] {
  const clientMap = new Map<
    string,
    { clientName: string; paidRevenue: number; outstandingAmount: number; totalBilled: number; invoiceCount: number }
  >();

  let grandTotal = 0;

  invoices.forEach((inv) => {
    const key = inv.client_name.trim().toLowerCase() || 'unknown';
    const existing = clientMap.get(key) || {
      clientName: inv.client_name.trim() || 'Unknown Client',
      paidRevenue: 0,
      outstandingAmount: 0,
      totalBilled: 0,
      invoiceCount: 0,
    };

    const total = Number(inv.total);
    existing.invoiceCount += 1;
    if (inv.status === 'paid') {
      existing.paidRevenue += total;
    } else if (inv.status !== 'draft') {
      existing.outstandingAmount += total;
    }
    if (inv.status !== 'draft') {
      existing.totalBilled += total;
      grandTotal += total;
    }

    clientMap.set(key, existing);
  });

  return Array.from(clientMap.values())
    .sort((a, b) => b.paidRevenue - a.paidRevenue || b.totalBilled - a.totalBilled)
    .slice(0, limit)
    .map((entry) => ({
      ...entry,
      sharePercent: grandTotal > 0 ? (entry.totalBilled / grandTotal) * 100 : 0,
    }));
}
