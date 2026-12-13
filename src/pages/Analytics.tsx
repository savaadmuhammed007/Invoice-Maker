import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useCompany } from '@/hooks/useCompany';
import { useInvoices } from '@/hooks/useInvoices';
import { useQuotations } from '@/hooks/useQuotations';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getCurrencySymbol } from '@/lib/constants';
import {
  TIMEFRAME_OPTIONS,
  computeInvoiceStats,
  computeMonthlyTrend,
  computeQuotationStats,
  computeTopClients,
  filterByTimeframe,
  getAvailableCurrencies,
  type AnalyticsTimeframe,
  type CustomDateRange,
} from '@/lib/analytics';
import { format, subMonths } from 'date-fns';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Coins,
  FileText,
  Plus,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

const INVOICE_STATUS_COLORS: Record<string, string> = {
  paid: 'hsl(142, 76%, 36%)',
  unpaid: 'hsl(38, 92%, 50%)',
  overdue: 'hsl(0, 84%, 60%)',
  sent: 'hsl(221, 83%, 53%)',
  draft: 'hsl(215, 16%, 47%)',
};

const QUOTATION_STATUS_META: Array<{
  key: string;
  label: string;
  colorClass: string;
}> = [
  { key: 'converted', label: 'Converted', colorClass: 'bg-violet-500' },
  { key: 'accepted', label: 'Accepted', colorClass: 'bg-emerald-500' },
  { key: 'sent', label: 'Sent', colorClass: 'bg-blue-500' },
  { key: 'draft', label: 'Draft', colorClass: 'bg-slate-400' },
  { key: 'expired', label: 'Expired', colorClass: 'bg-amber-500' },
  { key: 'declined', label: 'Declined', colorClass: 'bg-rose-500' },
];

function formatCompactMoney(symbol: string, value: number): string {
  if (Math.abs(value) >= 1_000_000) return `${symbol}${(value / 1_000_000).toFixed(1)}M`;
  if (Math.abs(value) >= 1_000) return `${symbol}${(value / 1_000).toFixed(1)}k`;
  return `${symbol}${value.toFixed(0)}`;
}

export default function Analytics() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { company, isLoading: companyLoading, isReady: companyReady } = useCompany();
  const { invoices, isLoading: invoicesLoading } = useInvoices();
  const { quotations, isLoading: quotationsLoading } = useQuotations();

  const [timeframe, setTimeframe] = useState<AnalyticsTimeframe>('6m');
  const [customFrom, setCustomFrom] = useState<string>(() =>
    format(subMonths(new Date(), 1), 'yyyy-MM-dd')
  );
  const [customTo, setCustomTo] = useState<string>(() =>
    format(new Date(), 'yyyy-MM-dd')
  );
  const [currencyFilter, setCurrencyFilter] = useState<string>('all');

  const customRange = useMemo<CustomDateRange | undefined>(
    () => (timeframe === 'custom' ? { from: customFrom, to: customTo } : undefined),
    [timeframe, customFrom, customTo]
  );

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (companyReady && !company) {
      navigate('/settings');
    }
  }, [company, companyReady, navigate]);

  const defaultCurrency = company?.default_currency || 'USD';

  const availableCurrencies = useMemo(
    () => getAvailableCurrencies(invoices || [], quotations || [], defaultCurrency),
    [invoices, quotations, defaultCurrency]
  );

  const activeCurrency = currencyFilter === 'all' ? defaultCurrency : currencyFilter;
  const currencySymbol = getCurrencySymbol(activeCurrency);

  const hasMultipleCurrencies = useMemo(() => {
    const used = new Set<string>();
    (invoices || []).forEach((i) => i.currency && used.add(i.currency));
    (quotations || []).forEach((q) => q.currency && used.add(q.currency));
    return used.size > 1;
  }, [invoices, quotations]);

  const scopedInvoices = useMemo(() => {
    const byCurrency =
      currencyFilter === 'all'
        ? invoices || []
        : (invoices || []).filter((i) => (i.currency || defaultCurrency) === currencyFilter);
    return filterByTimeframe(byCurrency, timeframe, new Date(), customRange);
  }, [invoices, currencyFilter, defaultCurrency, timeframe, customRange]);

  const scopedQuotations = useMemo(() => {
    const byCurrency =
      currencyFilter === 'all'
        ? quotations || []
        : (quotations || []).filter((q) => (q.currency || defaultCurrency) === currencyFilter);
    return filterByTimeframe(byCurrency, timeframe, new Date(), customRange);
  }, [quotations, currencyFilter, defaultCurrency, timeframe, customRange]);

  const invoiceStats = useMemo(() => computeInvoiceStats(scopedInvoices), [scopedInvoices]);
  const quotationStats = useMemo(() => computeQuotationStats(scopedQuotations), [scopedQuotations]);
  const monthlyData = useMemo(
    () => computeMonthlyTrend(scopedInvoices, scopedQuotations, timeframe, new Date(), customRange),
    [scopedInvoices, scopedQuotations, timeframe, customRange]
  );
  const topClients = useMemo(() => computeTopClients(scopedInvoices, 5), [scopedInvoices]);

  const invoiceStatusData = useMemo(() => {
    const counts: Record<string, { count: number; amount: number }> = {
      paid: { count: 0, amount: 0 },
      unpaid: { count: 0, amount: 0 },
      overdue: { count: 0, amount: 0 },
      sent: { count: 0, amount: 0 },
      draft: { count: 0, amount: 0 },
    };

    scopedInvoices.forEach((inv) => {
      if (counts[inv.status]) {
        counts[inv.status].count += 1;
        counts[inv.status].amount += Number(inv.total);
      }
    });

    return Object.entries(counts)
      .filter(([, entry]) => entry.count > 0)
      .map(([status, entry]) => ({
        key: status,
        name: status.charAt(0).toUpperCase() + status.slice(1),
        value: entry.count,
        amount: entry.amount,
        color: INVOICE_STATUS_COLORS[status],
      }));
  }, [scopedInvoices]);

  const quotationStatusRows = useMemo(() => {
    const map: Record<string, { count: number; amount: number }> = {};
    scopedQuotations.forEach((q) => {
      if (!map[q.status]) map[q.status] = { count: 0, amount: 0 };
      map[q.status].count += 1;
      map[q.status].amount += Number(q.total);
    });

    const maxAmount = Math.max(
      ...Object.values(map).map((v) => v.amount),
      1
    );

    return QUOTATION_STATUS_META.map((meta) => {
      const stats = map[meta.key] || { count: 0, amount: 0 };
      return {
        ...meta,
        count: stats.count,
        amount: stats.amount,
        widthPercent: (stats.amount / maxAmount) * 100,
      };
    });
  }, [scopedQuotations]);

  if (authLoading || companyLoading || invoicesLoading || quotationsLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <Skeleton className="h-8 w-48" />
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            <Skeleton className="h-80 md:col-span-2" />
            <Skeleton className="h-80" />
            <Skeleton className="h-80" />
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const tooltipStyle = {
    backgroundColor: 'hsl(var(--card))',
    border: '1px solid hsl(var(--border))',
    borderRadius: '8px',
    color: 'hsl(var(--foreground))',
  };

  const hasAnyData = (invoices?.length || 0) > 0 || (quotations?.length || 0) > 0;

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Header & Filters */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Analytics</h1>
            <p className="text-muted-foreground">
              Revenue performance, collection health, quotation conversion, and top clients.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end flex-wrap gap-3">
            <Select
              value={timeframe}
              onValueChange={(v) => setTimeframe(v as AnalyticsTimeframe)}
            >
              <SelectTrigger aria-label="Timeframe" className="w-full sm:w-[175px]">
                <Calendar className="mr-2 h-4 w-4 text-muted-foreground" />
                <SelectValue placeholder="Timeframe" />
              </SelectTrigger>
              <SelectContent>
                {TIMEFRAME_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {timeframe === 'custom' && (
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <Label htmlFor="analytics-date-from" className="text-xs text-muted-foreground whitespace-nowrap">
                    From
                  </Label>
                  <Input
                    id="analytics-date-from"
                    type="date"
                    value={customFrom}
                    max={customTo || undefined}
                    onChange={(e) => setCustomFrom(e.target.value)}
                    className="w-[148px]"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <Label htmlFor="analytics-date-to" className="text-xs text-muted-foreground whitespace-nowrap">
                    To
                  </Label>
                  <Input
                    id="analytics-date-to"
                    type="date"
                    value={customTo}
                    min={customFrom || undefined}
                    onChange={(e) => setCustomTo(e.target.value)}
                    className="w-[148px]"
                  />
                </div>
              </div>
            )}

            <Select value={currencyFilter} onValueChange={setCurrencyFilter}>
              <SelectTrigger className="w-full sm:w-[175px]">
                <Coins className="mr-2 h-4 w-4 text-muted-foreground" />
                <SelectValue placeholder="Currency" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  All Currencies ({defaultCurrency})
                </SelectItem>
                {availableCurrencies.map((code) => (
                  <SelectItem key={code} value={code}>
                    {getCurrencySymbol(code)} · {code}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {hasMultipleCurrencies && currencyFilter === 'all' && (
          <div className="rounded-lg border border-border bg-muted/40 px-4 py-2.5 text-xs text-muted-foreground">
            Totals combine invoices/quotations across multiple currencies using {defaultCurrency} formatting. Select a specific currency above for exact per-currency totals.
          </div>
        )}

        {!hasAnyData ? (
          <Card>
            <CardContent className="py-16 text-center space-y-4">
              <TrendingUp className="h-14 w-14 mx-auto text-muted-foreground/40" />
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-foreground">No financial data yet</h2>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  Create your first invoice or quotation to unlock revenue trends, collection metrics, and client insights.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <Link to="/create-quotation">
                  <Button variant="outline">
                    <Plus className="mr-2 h-4 w-4" />
                    Create Quotation
                  </Button>
                </Link>
                <Link to="/create-invoice">
                  <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    Create Invoice
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Summary KPIs */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="animate-card-enter transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
                <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Paid Revenue
                  </CardTitle>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-status-paid">
                    <CheckCircle2 className="h-4 w-4" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-status-paid tabular-nums">
                    {currencySymbol}{invoiceStats.totalRevenue.toFixed(2)}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {invoiceStats.paidCount} paid · {invoiceStats.collectionEfficiency.toFixed(0)}% of billed collected
                  </p>
                </CardContent>
              </Card>

              <Card className="animate-card-enter transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md" style={{ animationDelay: '50ms' }}>
                <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Outstanding
                  </CardTitle>
                  {invoiceStats.overdueCount > 0 ? (
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500/10 text-status-overdue">
                      <AlertTriangle className="h-4 w-4" />
                    </div>
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10 text-status-unpaid">
                      <Clock className="h-4 w-4" />
                    </div>
                  )}
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-status-unpaid tabular-nums">
                    {currencySymbol}{invoiceStats.totalOutstanding.toFixed(2)}
                  </div>
                  <p className="text-xs mt-1">
                    {invoiceStats.overdueCount > 0 ? (
                      <span className="text-status-overdue font-medium">
                        {invoiceStats.overdueCount} overdue ({currencySymbol}{invoiceStats.totalOverdue.toFixed(2)})
                      </span>
                    ) : (
                      <span className="text-muted-foreground">
                        {invoiceStats.unpaidCount} awaiting payment
                      </span>
                    )}
                  </p>
                </CardContent>
              </Card>

              <Card className="animate-card-enter transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md" style={{ animationDelay: '100ms' }}>
                <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Avg. Invoice &amp; Rate
                  </CardTitle>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <FileText className="h-4 w-4" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold tabular-nums">
                    {currencySymbol}{invoiceStats.avgInvoiceValue.toFixed(2)}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {invoiceStats.paymentRate.toFixed(1)}% payment rate ({invoiceStats.totalCount} invoices)
                  </p>
                </CardContent>
              </Card>

              <Card className="animate-card-enter transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md" style={{ animationDelay: '150ms' }}>
                <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    Quotation Pipeline
                  </CardTitle>
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-400">
                    <ClipboardList className="h-4 w-4" />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold tabular-nums">
                    {currencySymbol}{quotationStats.totalQuotedValue.toFixed(2)}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {quotationStats.totalCount} quotes · {quotationStats.conversionRate.toFixed(0)}% win rate
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Charts Grid */}
            <div className="grid gap-6 md:grid-cols-2">
              {/* Revenue, Outstanding & Quoted Trend */}
              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle>Revenue &amp; Pipeline Trend</CardTitle>
                  <CardDescription>
                    Monthly paid revenue, outstanding receivables, and quoted value.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={monthlyData}>
                        <defs>
                          <linearGradient id="paidGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="hsl(142, 76%, 36%)" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="hsl(142, 76%, 36%)" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="outstandingGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="hsl(38, 92%, 50%)" stopOpacity={0.25} />
                            <stop offset="95%" stopColor="hsl(38, 92%, 50%)" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="quotedGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="hsl(221, 83%, 53%)" stopOpacity={0.2} />
                            <stop offset="95%" stopColor="hsl(221, 83%, 53%)" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                        <XAxis
                          dataKey="name"
                          tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                        />
                        <YAxis
                          tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                          tickFormatter={(value) => formatCompactMoney(currencySymbol, Number(value))}
                        />
                        <Tooltip
                          contentStyle={tooltipStyle}
                          formatter={(value: number, name: string) => [
                            `${currencySymbol}${Number(value).toFixed(2)}`,
                            name,
                          ]}
                        />
                        <Legend />
                        <Area
                          type="monotone"
                          dataKey="revenue"
                          name="Paid Revenue"
                          stroke="hsl(142, 76%, 36%)"
                          strokeWidth={2}
                          fill="url(#paidGrad)"
                        />
                        <Area
                          type="monotone"
                          dataKey="outstanding"
                          name="Outstanding"
                          stroke="hsl(38, 92%, 50%)"
                          strokeWidth={2}
                          fill="url(#outstandingGrad)"
                        />
                        <Area
                          type="monotone"
                          dataKey="quoted"
                          name="Quoted Value"
                          stroke="hsl(221, 83%, 53%)"
                          strokeWidth={2}
                          strokeDasharray="4 4"
                          fill="url(#quotedGrad)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Invoice Status Breakdown */}
              <Card>
                <CardHeader>
                  <CardTitle>Invoice Status Breakdown</CardTitle>
                  <CardDescription>
                    Distribution by count and total value.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {invoiceStatusData.length > 0 ? (
                    <div className="space-y-4">
                      <div className="h-52">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={invoiceStatusData}
                              cx="50%"
                              cy="50%"
                              innerRadius={52}
                              outerRadius={82}
                              paddingAngle={3}
                              dataKey="value"
                            >
                              {invoiceStatusData.map((entry) => (
                                <Cell key={entry.key} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip
                              contentStyle={tooltipStyle}
                              formatter={(value: number, _name, props) => [
                                `${value} (${currencySymbol}${Number(props.payload.amount).toFixed(2)})`,
                                props.payload.name,
                              ]}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="space-y-2">
                        {invoiceStatusData.map((entry) => (
                          <div
                            key={entry.key}
                            className="flex items-center justify-between text-sm"
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className="h-2.5 w-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: entry.color }}
                              />
                              <span className="text-foreground font-medium">{entry.name}</span>
                              <span className="text-xs text-muted-foreground">({entry.count})</span>
                            </div>
                            <span className="font-medium text-foreground">
                              {currencySymbol}{entry.amount.toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">
                      No invoices in the selected period.
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Quotation Pipeline Breakdown */}
              <Card>
                <CardHeader>
                  <CardTitle>Quotation Conversion Funnel</CardTitle>
                  <CardDescription>
                    {quotationStats.acceptedOrConvertedCount} accepted/converted ·{' '}
                    {currencySymbol}{quotationStats.wonValue.toFixed(2)} won value
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {quotationStats.totalCount > 0 ? (
                    <div className="space-y-3.5 pt-1">
                      {quotationStatusRows.map((row) => (
                        <div key={row.key} className="space-y-1.5">
                          <div className="flex items-center justify-between text-sm">
                            <div className="flex items-center gap-2">
                              <span className={`h-2.5 w-2.5 rounded-full ${row.colorClass}`} />
                              <span className="font-medium text-foreground">{row.label}</span>
                              <span className="text-xs text-muted-foreground">({row.count})</span>
                            </div>
                            <span className="font-medium text-foreground">
                              {currencySymbol}{row.amount.toFixed(2)}
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${row.colorClass}`}
                              style={{ width: `${row.count > 0 ? Math.max(row.widthPercent, 4) : 0}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="h-64 flex flex-col items-center justify-center gap-3 text-center">
                      <p className="text-sm text-muted-foreground">
                        No quotations in the selected period.
                      </p>
                      <Link to="/create-quotation">
                        <Button variant="outline" size="sm">
                          <Plus className="mr-2 h-4 w-4" />
                          Create Quotation
                        </Button>
                      </Link>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Top Clients by Revenue */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    Top Clients
                  </CardTitle>
                  <CardDescription>
                    Highest revenue clients in the selected period.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {topClients.length > 0 ? (
                    <div className="space-y-4">
                      {topClients.map((client, idx) => (
                        <div key={client.clientName} className="space-y-1.5">
                          <div className="flex items-center justify-between text-sm gap-2">
                            <div className="min-w-0 flex items-center gap-2">
                              <span className="text-xs font-semibold text-muted-foreground w-4">
                                #{idx + 1}
                              </span>
                              <span className="font-medium text-foreground truncate">
                                {client.clientName}
                              </span>
                              <span className="text-xs text-muted-foreground shrink-0">
                                ({client.invoiceCount} inv)
                              </span>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="font-semibold text-foreground">
                                {currencySymbol}{client.paidRevenue.toFixed(2)}
                              </span>
                              {client.outstandingAmount > 0 && (
                                <span className="block text-[11px] text-status-unpaid">
                                  +{currencySymbol}{client.outstandingAmount.toFixed(2)} due
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full rounded-full bg-primary transition-all"
                              style={{ width: `${Math.max(client.sharePercent, 4)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="h-56 flex items-center justify-center text-sm text-muted-foreground">
                      No client billing data available.
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Monthly Document Volume */}
              <Card>
                <CardHeader>
                  <CardTitle>Monthly Activity Volume</CardTitle>
                  <CardDescription>
                    Invoices vs quotations created per month.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthlyData}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                        <XAxis
                          dataKey="name"
                          tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                        />
                        <Tooltip contentStyle={tooltipStyle} />
                        <Legend />
                        <Bar
                          dataKey="invoices"
                          name="Invoices"
                          fill="hsl(221, 83%, 53%)"
                          radius={[4, 4, 0, 0]}
                        />
                        <Bar
                          dataKey="quotations"
                          name="Quotations"
                          fill="hsl(262, 83%, 58%)"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
