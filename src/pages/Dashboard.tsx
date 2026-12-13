import { useEffect, useState, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useCompany } from '@/hooks/useCompany';
import { useInvoices } from '@/hooks/useInvoices';
import { useQuotations } from '@/hooks/useQuotations';
import { DashboardLayout } from '@/components/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/StatusBadge';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  FilePlus2,
  FileBadge2,
  FileText, 
  CheckCircle2,
  Clock, 
  AlertTriangle,
  ArrowRight,
  Calendar,
  ClipboardList,
  Receipt
} from 'lucide-react';
import { format, startOfMonth, endOfMonth, isWithinInterval, parseISO } from 'date-fns';
import { getCurrencySymbol } from '@/lib/constants';

// Generate month options for the filter
const generateMonthOptions = () => {
  const options = [];
  const now = new Date();
  for (let i = 0; i < 12; i++) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    options.push({
      value: format(date, 'yyyy-MM'),
      label: format(date, 'MMMM yyyy'),
    });
  }
  return options;
};

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { company, isLoading: companyLoading, isReady: companyReady } = useCompany();
  const { invoices, isLoading: invoicesLoading } = useInvoices();
  const { quotations, isLoading: quotationsLoading } = useQuotations();
  
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const monthOptions = useMemo(() => generateMonthOptions(), []);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    // Only redirect to settings if we're sure the company data has been fetched and is null
    if (companyReady && !company) {
      navigate('/settings');
    }
  }, [company, companyReady, navigate]);

  // Filter invoices by selected month
  const filteredInvoices = useMemo(() => {
    if (!invoices) return [];
    if (selectedMonth === 'all') return invoices;
    
    const [year, month] = selectedMonth.split('-').map(Number);
    const monthStart = startOfMonth(new Date(year, month - 1));
    const monthEnd = endOfMonth(new Date(year, month - 1));
    
    return invoices.filter((invoice) => {
      const issueDate = parseISO(invoice.issue_date);
      return isWithinInterval(issueDate, { start: monthStart, end: monthEnd });
    });
  }, [invoices, selectedMonth]);

  if (authLoading || companyLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <Skeleton className="h-8 w-48" />
          <div className="grid gap-4 md:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  const totalInvoices = filteredInvoices.length;
  const paidInvoices = filteredInvoices.filter((i) => i.status === 'paid');
  const unpaidInvoices = filteredInvoices.filter((i) => i.status === 'unpaid' || i.status === 'sent');
  const overdueInvoices = filteredInvoices.filter((i) => i.status === 'overdue');
  
  const currency = company?.default_currency || 'USD';
  const currencySymbol = getCurrencySymbol(currency);
  
  const totalPaid = paidInvoices.reduce((sum, i) => sum + Number(i.total), 0);
  const totalUnpaid = unpaidInvoices.reduce((sum, i) => sum + Number(i.total), 0);
  const recentInvoices = filteredInvoices.slice(0, 5);
  const openQuotations = (quotations || []).filter((q) => q.status === 'draft' || q.status === 'sent');
  const recentQuotations = (quotations || []).slice(0, 4);

  return (
    <DashboardLayout>
      <div className="space-y-4 sm:space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex flex-col gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-foreground">
              Welcome back{company?.name ? `, ${company.name}` : ''}!
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              Here's an overview of your invoicing activity.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <Select value={selectedMonth} onValueChange={setSelectedMonth}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <Calendar className="mr-2 h-4 w-4" />
                <SelectValue placeholder="Select month" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Time</SelectItem>
                {monthOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Link to="/create-quotation" className="w-full sm:w-auto">
              <Button variant="outline" className="group w-full sm:w-auto transition-all active:scale-95">
                <FileBadge2 className="mr-2 h-4 w-4 transition-transform duration-200 group-hover:scale-110" />
                Create Quotation
              </Button>
            </Link>
            <Link to="/create-invoice" className="w-full sm:w-auto">
              <Button className="group w-full sm:w-auto transition-all active:scale-95">
                <FilePlus2 className="mr-2 h-4 w-4 transition-transform duration-200 group-hover:scale-110" />
                Create Invoice
              </Button>
            </Link>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <Card className="animate-card-enter transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">
                Total Invoices
              </CardTitle>
              <div className="hidden sm:flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <FileText className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="text-xl sm:text-2xl font-bold tabular-nums">{totalInvoices}</div>
              <p className="text-xs text-muted-foreground mt-1 hidden sm:block">
                All time invoices
              </p>
            </CardContent>
          </Card>

          <Card className="animate-card-enter transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md" style={{ animationDelay: '50ms' }}>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">
                Total Paid
              </CardTitle>
              <div className="hidden sm:flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-status-paid">
                <CheckCircle2 className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="text-xl sm:text-2xl font-bold text-status-paid truncate tabular-nums">
                {currencySymbol}{totalPaid.toFixed(2)}
              </div>
              <p className="text-xs text-muted-foreground mt-1 hidden sm:block">
                {paidInvoices.length} paid invoices
              </p>
            </CardContent>
          </Card>

          <Card className="animate-card-enter transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md" style={{ animationDelay: '100ms' }}>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">
                Outstanding
              </CardTitle>
              <div className="hidden sm:flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10 text-status-unpaid">
                <Clock className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="text-xl sm:text-2xl font-bold text-status-unpaid truncate tabular-nums">
                {currencySymbol}{totalUnpaid.toFixed(2)}
              </div>
              <p className="text-xs text-muted-foreground mt-1 hidden sm:block">
                {unpaidInvoices.length} unpaid invoices
              </p>
            </CardContent>
          </Card>

          <Card className="animate-card-enter transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md" style={{ animationDelay: '150ms' }}>
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">
                Overdue
              </CardTitle>
              <div className="hidden sm:flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500/10 text-status-overdue">
                <AlertTriangle className="h-4 w-4" />
              </div>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="text-xl sm:text-2xl font-bold text-status-overdue tabular-nums">
                {overdueInvoices.length}
              </div>
              <p className="text-xs text-muted-foreground mt-1 hidden sm:block">
                Requires attention
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity Grid */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Recent Invoices */}
          <Card className="lg:col-span-2">
            <CardHeader className="flex flex-row items-center justify-between py-4">
              <CardTitle className="text-base sm:text-lg">Recent Invoices</CardTitle>
              <Link to="/invoices">
                <Button variant="ghost" size="sm" className="h-8 px-2 sm:px-3">
                  <span className="hidden sm:inline">View All</span>
                  <span className="sm:hidden">All</span>
                  <ArrowRight className="ml-1 sm:ml-2 h-4 w-4" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="pt-0">
              {invoicesLoading ? (
                <div className="space-y-3 sm:space-y-4">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-14 sm:h-16" />
                  ))}
                </div>
              ) : recentInvoices.length > 0 ? (
                <div className="space-y-2 sm:space-y-3">
                  {recentInvoices.map((invoice) => (
                    <div
                      key={invoice.id}
                      onClick={() => navigate(`/invoices/${invoice.id}/edit`)}
                      className="group flex items-center justify-between p-3 sm:p-4 bg-muted/50 rounded-lg hover:bg-muted transition-all duration-200 cursor-pointer active:scale-[0.99] touch-manipulation"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-transform duration-200 group-hover:scale-105">
                          <Receipt className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-foreground text-sm sm:text-base truncate">
                            {invoice.invoice_number}
                          </p>
                          <p className="text-xs sm:text-sm text-muted-foreground truncate">
                            {invoice.client_name}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 sm:gap-4 flex-shrink-0">
                        <div className="text-right hidden sm:block">
                          <p className="font-medium text-foreground tabular-nums">
                            {currencySymbol}{Number(invoice.total).toFixed(2)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(invoice.issue_date), 'MMM dd, yyyy')}
                          </p>
                        </div>
                        <div className="text-right sm:hidden">
                          <p className="font-medium text-foreground text-sm tabular-nums">
                            {currencySymbol}{Number(invoice.total).toFixed(0)}
                          </p>
                        </div>
                        <StatusBadge status={invoice.status} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 sm:py-8">
                  <FileText className="h-10 w-10 sm:h-12 sm:w-12 mx-auto text-muted-foreground/50 mb-3 sm:mb-4" />
                  <p className="text-sm sm:text-base text-muted-foreground">No invoices yet</p>
                  <Link to="/create-invoice" className="mt-3 sm:mt-4 inline-block">
                    <Button variant="outline" size="sm">
                      Create your first invoice
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Quotations */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between py-4">
              <div>
                <CardTitle className="text-base sm:text-lg">Quotations</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {openQuotations.length} open
                </p>
              </div>
              <Link to="/quotations">
                <Button variant="ghost" size="sm" className="h-8 px-2 sm:px-3">
                  <span>All</span>
                  <ArrowRight className="ml-1 h-4 w-4" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="pt-0">
              {quotationsLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-14" />
                  ))}
                </div>
              ) : recentQuotations.length > 0 ? (
                <div className="space-y-2.5">
                  {recentQuotations.map((quotation) => (
                    <div
                      key={quotation.id}
                      onClick={() => navigate(`/quotations/${quotation.id}/edit`)}
                      className="group flex items-center justify-between p-3 bg-muted/50 rounded-lg hover:bg-muted transition-all duration-200 cursor-pointer active:scale-[0.99]"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 pr-2">
                        <div className="hidden sm:flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-400 transition-transform duration-200 group-hover:scale-105">
                          <ClipboardList className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-sm text-foreground truncate">
                            {quotation.quotation_number}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">
                            {quotation.client_name}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-sm font-medium tabular-nums text-foreground">
                          {getCurrencySymbol(quotation.currency)}{Number(quotation.total).toFixed(0)}
                        </span>
                        <StatusBadge status={quotation.status} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 sm:py-8">
                  <ClipboardList className="h-10 w-10 mx-auto text-muted-foreground/50 mb-3" />
                  <p className="text-sm text-muted-foreground">No quotations yet</p>
                  <Link to="/create-quotation" className="mt-3 inline-block">
                    <Button variant="outline" size="sm">
                      Create a quotation
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
