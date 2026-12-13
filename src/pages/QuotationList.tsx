import { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useCompany } from '@/hooks/useCompany';
import { useQuotations, type Quotation } from '@/hooks/useQuotations';
import { isEditableTarget } from '@/hooks/useKeyboardShortcuts';
import { DashboardLayout } from '@/components/DashboardLayout';
import { QuotationCard } from '@/components/QuotationCard';
import { InvoicePreview } from '@/components/InvoicePreview';
import { SendEmailDialog } from '@/components/SendEmailDialog';
import { StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Search,
  ClipboardList,
  Download,
  Printer,
  CalendarIcon,
  X,
  Plus,
  ArrowRightLeft,
  Pencil,
  Mail,
} from 'lucide-react';
import { QUOTATION_STATUSES } from '@/lib/constants';
import { format, parseISO, isWithinInterval, startOfDay, endOfDay } from 'date-fns';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { downloadInvoicePdf } from '@/lib/generateInvoicePdf';
import { useInvoiceTemplate } from '@/hooks/useInvoiceTemplate';

export default function QuotationList() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { company, isLoading: companyLoading, isReady: companyReady } = useCompany();
  const {
    quotations,
    isLoading: quotationsLoading,
    deleteQuotation,
    getQuotationWithItems,
    updateQuotationStatus,
    convertToInvoice,
  } = useQuotations();
  const { templateId, colorThemeId } = useInvoiceTemplate();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState<Date | undefined>();
  const [dateTo, setDateTo] = useState<Date | undefined>();
  const [selectedQuotation, setSelectedQuotation] = useState<Quotation | null>(null);
  const [quotationToDelete, setQuotationToDelete] = useState<Quotation | null>(null);
  const [quotationToEmail, setQuotationToEmail] = useState<Quotation | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (viewDialogOpen && selectedQuotation && e.key.toLowerCase() === 'e' && !isEditableTarget(e.target)) {
        e.preventDefault();
        setViewDialogOpen(false);
        navigate(`/quotations/${selectedQuotation.id}/edit`);
        return;
      }
      if (e.key === '/' && !isEditableTarget(e.target)) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewDialogOpen, selectedQuotation, navigate]);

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

  const filteredQuotations = useMemo(() => {
    return (
      quotations?.filter((quotation) => {
        const matchesSearch =
          quotation.quotation_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
          quotation.client_name.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesStatus = statusFilter === 'all' || quotation.status === statusFilter;

        let matchesDate = true;
        if (dateFrom || dateTo) {
          const issueDate = parseISO(quotation.issue_date);
          if (dateFrom && dateTo) {
            matchesDate = isWithinInterval(issueDate, {
              start: startOfDay(dateFrom),
              end: endOfDay(dateTo),
            });
          } else if (dateFrom) {
            matchesDate = issueDate >= startOfDay(dateFrom);
          } else if (dateTo) {
            matchesDate = issueDate <= endOfDay(dateTo);
          }
        }

        return matchesSearch && matchesStatus && matchesDate;
      }) || []
    );
  }, [quotations, searchQuery, statusFilter, dateFrom, dateTo]);

  const handleView = async (quotation: Quotation) => {
    const fullQuotation = await getQuotationWithItems(quotation.id);
    if (fullQuotation) {
      setSelectedQuotation(fullQuotation);
      setViewDialogOpen(true);
    }
  };

  const handleDelete = async () => {
    if (quotationToDelete) {
      await deleteQuotation.mutateAsync(quotationToDelete.id);
      setQuotationToDelete(null);
    }
  };

  const handleDownload = async (quotation: Quotation) => {
    const fullQuotation = await getQuotationWithItems(quotation.id);
    if (!fullQuotation) return;

    try {
      await downloadInvoicePdf(
        {
          company,
          documentType: 'quotation',
          templateId,
          colorThemeId,
          invoiceNumber: fullQuotation.quotation_number,
          clientName: fullQuotation.client_name,
          clientEmail: fullQuotation.client_email || '',
          clientAddress: fullQuotation.client_address || '',
          clientPhone: fullQuotation.client_phone || '',
          issueDate: fullQuotation.issue_date,
          dueDate: fullQuotation.valid_until || '',
          items: fullQuotation.items || [],
          subtotal: Number(fullQuotation.subtotal),
          taxRate: Number(fullQuotation.tax_rate),
          taxAmount: Number(fullQuotation.tax_amount),
          discountPercent: Number(fullQuotation.discount_percent),
          discountAmount: Number(fullQuotation.discount_amount),
          total: Number(fullQuotation.total),
          currency: fullQuotation.currency,
          notes: fullQuotation.notes || '',
        },
        `${fullQuotation.quotation_number}.pdf`
      );
      toast.success('PDF downloaded!');
    } catch (error) {
      console.error('PDF Error:', error);
      toast.error('Failed to generate PDF');
    }
  };

  const handleConvert = async (quotation: Quotation) => {
    const invoice = await convertToInvoice.mutateAsync(quotation.id);
    if (invoice?.id) {
      setViewDialogOpen(false);
      navigate(`/invoices/${invoice.id}/edit`);
    }
  };

  const handleOpenEmail = async (quotation: Quotation) => {
    const fullQuotation = quotation.items
      ? quotation
      : await getQuotationWithItems(quotation.id);
    if (fullQuotation) {
      setQuotationToEmail(fullQuotation);
    }
  };

  if (authLoading || companyLoading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <Skeleton className="h-8 w-48" />
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-48" />
            ))}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-fade-in">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">All Quotations</h1>
            <p className="text-muted-foreground">
              Create estimates, send quotes, and convert accepted quotes into invoices.
            </p>
          </div>
          <Link to="/create-quotation">
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Create Quotation
            </Button>
          </Link>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              ref={searchInputRef}
              placeholder="Search by quotation number or client..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-10"
            />
            <kbd className="pointer-events-none hidden sm:inline-flex absolute right-2.5 top-1/2 -translate-y-1/2 h-5 w-5 items-center justify-center rounded border border-border bg-muted font-mono text-[10px] text-muted-foreground">
              /
            </kbd>
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {QUOTATION_STATUSES.map((status) => (
                <SelectItem key={status.value} value={status.value}>
                  {status.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Date From */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  'w-full sm:w-44 justify-start text-left font-normal',
                  !dateFrom && 'text-muted-foreground'
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {dateFrom ? format(dateFrom, 'MMM dd, yyyy') : 'From date'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={dateFrom}
                onSelect={setDateFrom}
                initialFocus
                className={cn('p-3 pointer-events-auto')}
              />
            </PopoverContent>
          </Popover>

          {/* Date To */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  'w-full sm:w-44 justify-start text-left font-normal',
                  !dateTo && 'text-muted-foreground'
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {dateTo ? format(dateTo, 'MMM dd, yyyy') : 'To date'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={dateTo}
                onSelect={setDateTo}
                initialFocus
                disabled={(date) => (dateFrom ? date < dateFrom : false)}
                className={cn('p-3 pointer-events-auto')}
              />
            </PopoverContent>
          </Popover>

          {(searchQuery || statusFilter !== 'all' || dateFrom || dateTo) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
                setDateFrom(undefined);
                setDateTo(undefined);
              }}
              className="shrink-0 text-muted-foreground"
            >
              <X className="mr-1.5 h-4 w-4" />
              Clear filters
            </Button>
          )}
        </div>

        {!quotationsLoading && quotations && quotations.length > 0 && (
          <div className="text-xs text-muted-foreground">
            Showing <span className="font-medium text-foreground">{filteredQuotations.length}</span> of{' '}
            <span className="font-medium text-foreground">{quotations.length}</span> quotations
          </div>
        )}

        {/* Quotation Grid */}
        {quotationsLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-48" />
            ))}
          </div>
        ) : filteredQuotations.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredQuotations.map((quotation) => (
              <QuotationCard
                key={quotation.id}
                quotation={quotation}
                onView={handleView}
                onDelete={(q) => setQuotationToDelete(q)}
                onDownload={handleDownload}
                onSendEmail={handleOpenEmail}
                onStatusChange={(q, status) =>
                  updateQuotationStatus.mutate({ id: q.id, status })
                }
                onConvertToInvoice={handleConvert}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <ClipboardList className="h-16 w-16 mx-auto text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-2">
              {searchQuery || statusFilter !== 'all'
                ? 'No quotations found'
                : 'No quotations yet'}
            </h3>
            <p className="text-muted-foreground mb-4">
              {searchQuery || statusFilter !== 'all'
                ? 'Try adjusting your search or filter criteria.'
                : 'Create your first quotation to get started.'}
            </p>
            {!searchQuery && statusFilter === 'all' && (
              <Link to="/create-quotation">
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Quotation
                </Button>
              </Link>
            )}
          </div>
        )}

        {/* View Dialog */}
        <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader className="no-print">
              <DialogTitle className="flex items-center gap-3">
                {selectedQuotation?.quotation_number}
                {selectedQuotation && <StatusBadge status={selectedQuotation.status} />}
              </DialogTitle>
            </DialogHeader>
            {selectedQuotation && (
              <>
                <div className="flex flex-wrap gap-2 mb-4 no-print">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setViewDialogOpen(false);
                      navigate(`/quotations/${selectedQuotation.id}/edit`);
                    }}
                  >
                    <Pencil className="mr-2 h-4 w-4" />
                    Edit
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => window.print()}>
                    <Printer className="mr-2 h-4 w-4" />
                    Print
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setViewDialogOpen(false);
                      handleDownload(selectedQuotation);
                    }}
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Download PDF
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenEmail(selectedQuotation)}
                  >
                    <Mail className="mr-2 h-4 w-4" />
                    Send Email
                  </Button>
                  {selectedQuotation.status !== 'converted' && (
                    <Button
                      size="sm"
                      onClick={() => handleConvert(selectedQuotation)}
                      disabled={convertToInvoice.isPending}
                    >
                      <ArrowRightLeft className="mr-2 h-4 w-4" />
                      Convert to Invoice
                    </Button>
                  )}
                </div>
                <InvoicePreview
                  company={company}
                  documentType="quotation"
                  templateId={templateId}
                  colorThemeId={colorThemeId}
                  invoiceNumber={selectedQuotation.quotation_number}
                  clientName={selectedQuotation.client_name}
                  clientEmail={selectedQuotation.client_email || ''}
                  clientAddress={selectedQuotation.client_address || ''}
                  clientPhone={selectedQuotation.client_phone || ''}
                  issueDate={selectedQuotation.issue_date}
                  dueDate={selectedQuotation.valid_until || ''}
                  status={selectedQuotation.status}
                  items={selectedQuotation.items || []}
                  subtotal={Number(selectedQuotation.subtotal)}
                  taxRate={Number(selectedQuotation.tax_rate)}
                  taxAmount={Number(selectedQuotation.tax_amount)}
                  discountPercent={Number(selectedQuotation.discount_percent)}
                  discountAmount={Number(selectedQuotation.discount_amount)}
                  total={Number(selectedQuotation.total)}
                  currency={selectedQuotation.currency}
                  notes={selectedQuotation.notes || ''}
                />
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation */}
        <AlertDialog
          open={!!quotationToDelete}
          onOpenChange={() => setQuotationToDelete(null)}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Quotation?</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete quotation{' '}
                {quotationToDelete?.quotation_number}? This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDelete}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {quotationToEmail && (
          <SendEmailDialog
            open={!!quotationToEmail}
            onOpenChange={(open) => {
              if (!open) setQuotationToEmail(null);
            }}
            company={company}
            documentType="quotation"
            templateId={templateId}
            colorThemeId={colorThemeId}
            documentNumber={quotationToEmail.quotation_number}
            clientName={quotationToEmail.client_name}
            clientEmail={quotationToEmail.client_email || ''}
            issueDate={quotationToEmail.issue_date}
            dueDate={quotationToEmail.valid_until || ''}
            items={quotationToEmail.items || []}
            subtotal={Number(quotationToEmail.subtotal)}
            taxRate={Number(quotationToEmail.tax_rate)}
            taxAmount={Number(quotationToEmail.tax_amount)}
            discountPercent={Number(quotationToEmail.discount_percent)}
            discountAmount={Number(quotationToEmail.discount_amount)}
            total={Number(quotationToEmail.total)}
            currency={quotationToEmail.currency}
            notes={quotationToEmail.notes || ''}
            onSentSuccess={async () => {
              if (quotationToEmail.status === 'draft') {
                await updateQuotationStatus.mutateAsync({
                  id: quotationToEmail.id,
                  status: 'sent',
                });
              }
            }}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
