import { useState, useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { Company } from '@/hooks/useCompany';
import type { InvoiceItem } from '@/hooks/useInvoices';
import type { Customer } from '@/hooks/useCustomers';
import { InvoicePreview } from '@/components/InvoicePreview';
import { CustomerSelector } from '@/components/CustomerSelector';
import { CurrencySelector } from '@/components/CurrencySelector';
import { SendEmailDialog } from '@/components/SendEmailDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Plus, Trash2, Download, Printer, Save, Loader2, ArrowLeft, Mail } from 'lucide-react';
import {
  INVOICE_STATUSES,
  QUOTATION_STATUSES,
  getCurrencySymbol,
  type DocumentStatus,
  type DocumentType,
} from '@/lib/constants';
import { toast } from 'sonner';
import { downloadInvoicePdf } from '@/lib/generateInvoicePdf';
import { useInvoiceTemplate } from '@/hooks/useInvoiceTemplate';

export interface DocumentFormValues {
  documentNumber: string;
  clientName: string;
  clientEmail: string;
  clientAddress: string;
  clientPhone: string;
  issueDate: string;
  dueDate: string;
  status: DocumentStatus;
  currency: string;
  taxRate: number;
  discountPercent: number;
  discountAmount?: number;
  notes: string;
  items: InvoiceItem[];
}

export interface DocumentSubmitPayload extends DocumentFormValues {
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  total: number;
}

interface DocumentEditorProps {
  editorKey?: string;
  documentType: DocumentType;
  mode: 'create' | 'edit';
  title: string;
  subtitle: string;
  backUrl?: string;
  company: Company | null;
  initialValues: DocumentFormValues;
  onSave: (payload: DocumentSubmitPayload) => Promise<void>;
  extraHeaderActions?: ReactNode;
}

export function DocumentEditor({
  editorKey,
  documentType,
  mode,
  title,
  subtitle,
  backUrl,
  company,
  initialValues,
  onSave,
  extraHeaderActions,
}: DocumentEditorProps) {
  const previewRef = useRef<HTMLDivElement>(null);
  const { templateId, colorThemeId } = useInvoiceTemplate();
  const isQuotation = documentType === 'quotation';
  const statuses = isQuotation ? QUOTATION_STATUSES : INVOICE_STATUSES;

  const [documentNumber, setDocumentNumber] = useState(initialValues.documentNumber);
  const [clientName, setClientName] = useState(initialValues.clientName);
  const [clientEmail, setClientEmail] = useState(initialValues.clientEmail);
  const [clientAddress, setClientAddress] = useState(initialValues.clientAddress);
  const [clientPhone, setClientPhone] = useState(initialValues.clientPhone);
  const [issueDate, setIssueDate] = useState(initialValues.issueDate);
  const [dueDate, setDueDate] = useState(initialValues.dueDate);
  const [status, setStatus] = useState<DocumentStatus>(initialValues.status);
  const [currency, setCurrency] = useState(initialValues.currency);
  const [taxRate, setTaxRate] = useState(initialValues.taxRate);
  const [discountMode, setDiscountMode] = useState<'percent' | 'amount'>(() =>
    initialValues.discountPercent === 0 && (initialValues.discountAmount || 0) > 0
      ? 'amount'
      : 'percent'
  );
  const [discountPercent, setDiscountPercent] = useState(initialValues.discountPercent);
  const [fixedDiscountAmount, setFixedDiscountAmount] = useState(
    initialValues.discountAmount || 0
  );
  const [notes, setNotes] = useState(initialValues.notes);
  const [items, setItems] = useState<InvoiceItem[]>(initialValues.items);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const itemDescRefs = useRef<Array<HTMLInputElement | null>>([]);
  const pendingFocusIndexRef = useRef<number | null>(null);

  const lastSyncedKeyRef = useRef<string | undefined>(editorKey);

  // Only re-seed form state when switching to a different record (editorKey changes),
  // never on incidental parent re-renders that could wipe client selection or added items.
  useEffect(() => {
    if (editorKey === undefined || lastSyncedKeyRef.current === editorKey) return;
    lastSyncedKeyRef.current = editorKey;
    setDocumentNumber(initialValues.documentNumber);
    setClientName(initialValues.clientName);
    setClientEmail(initialValues.clientEmail);
    setClientAddress(initialValues.clientAddress);
    setClientPhone(initialValues.clientPhone);
    setIssueDate(initialValues.issueDate);
    setDueDate(initialValues.dueDate);
    setStatus(initialValues.status);
    setCurrency(initialValues.currency);
    setTaxRate(initialValues.taxRate);
    const useAmountMode =
      initialValues.discountPercent === 0 && (initialValues.discountAmount || 0) > 0;
    setDiscountMode(useAmountMode ? 'amount' : 'percent');
    setDiscountPercent(initialValues.discountPercent);
    setFixedDiscountAmount(initialValues.discountAmount || 0);
    setNotes(initialValues.notes);
    setItems(initialValues.items);
    setSelectedCustomerId(undefined);
  }, [editorKey, initialValues]);

  const handleCustomerSelect = (customer: Customer | null) => {
    if (customer) {
      setSelectedCustomerId(customer.id);
      setClientName(customer.name);
      setClientEmail(customer.email || '');
      setClientPhone(customer.phone || '');
      setClientAddress(customer.address || '');
    } else {
      setSelectedCustomerId(undefined);
    }
  };

  const subtotal = items.reduce((sum, item) => sum + Number(item.amount), 0);
  const effectiveDiscountPercent = discountMode === 'percent' ? discountPercent : 0;
  const discountAmount = Math.max(
    0,
    discountMode === 'percent' ? (subtotal * discountPercent) / 100 : fixedDiscountAmount
  );
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const taxAmount = (taxableAmount * taxRate) / 100;
  const total = taxableAmount + taxAmount;

  const handleDiscountModeChange = (nextMode: 'percent' | 'amount') => {
    if (nextMode === discountMode) return;
    if (nextMode === 'amount') {
      const converted = Number(((subtotal * discountPercent) / 100).toFixed(2));
      setFixedDiscountAmount(converted);
      setDiscountPercent(0);
    } else {
      const convertedPercent =
        subtotal > 0 ? Number(((fixedDiscountAmount / subtotal) * 100).toFixed(2)) : 0;
      setDiscountPercent(Math.min(100, Math.max(0, convertedPercent)));
      setFixedDiscountAmount(0);
    }
    setDiscountMode(nextMode);
  };

  const updateItem = (index: number, field: keyof InvoiceItem, value: string | number) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };

    if (field === 'quantity' || field === 'unit_price') {
      const qty = field === 'quantity' ? Number(value) : Number(newItems[index].quantity);
      const price = field === 'unit_price' ? Number(value) : Number(newItems[index].unit_price);
      newItems[index].amount = qty * price;
    }

    setItems(newItems);
  };

  const addItem = () => {
    const nextIndex = items.length;
    pendingFocusIndexRef.current = nextIndex;
    setItems([...items, { description: '', quantity: 1, unit_price: 0, amount: 0 }]);
  };

  useEffect(() => {
    if (pendingFocusIndexRef.current !== null) {
      const idx = pendingFocusIndexRef.current;
      pendingFocusIndexRef.current = null;
      itemDescRefs.current[idx]?.focus();
    }
  }, [items.length]);

  const removeItem = (index: number) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index));
    }
  };

  const handleSave = async () => {
    if (!clientName.trim()) {
      toast.error('Please enter a client name');
      return;
    }
    if (items.every((item) => !item.description.trim())) {
      toast.error('Please add at least one line item');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        documentNumber,
        clientName,
        clientEmail,
        clientAddress,
        clientPhone,
        issueDate,
        dueDate,
        status,
        currency,
        taxRate,
        discountPercent: effectiveDiscountPercent,
        notes,
        items: items.filter((item) => item.description.trim()),
        subtotal,
        taxAmount,
        discountAmount,
        total,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadPDF = async () => {
    try {
      await downloadInvoicePdf(
        {
          company,
          documentType,
          templateId,
          colorThemeId,
          invoiceNumber: documentNumber,
          clientName,
          clientEmail,
          clientAddress,
          clientPhone,
          issueDate,
          dueDate,
          items,
          subtotal,
          taxRate,
          taxAmount,
          discountPercent: effectiveDiscountPercent,
          discountAmount,
          total,
          currency,
          notes,
        },
        `${documentNumber}.pdf`
      );
      toast.success('PDF downloaded!');
    } catch (error) {
      console.error('PDF Error:', error);
      toast.error('Failed to generate PDF');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const currencySymbol = getCurrencySymbol(currency);

  const actionsRef = useRef({
    handleSave,
    addItem,
    handlePrint,
    handleDownloadPDF,
    saving,
  });
  actionsRef.current = {
    handleSave,
    addItem,
    handlePrint,
    handleDownloadPDF,
    saving,
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (!actionsRef.current.saving) {
          actionsRef.current.handleSave();
        }
        return;
      }
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const key = e.key.toLowerCase();
        if (key === 'i') {
          e.preventDefault();
          actionsRef.current.addItem();
        } else if (key === 'p') {
          e.preventDefault();
          actionsRef.current.handlePrint();
        } else if (key === 'd') {
          e.preventDefault();
          actionsRef.current.handleDownloadPDF();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const saveLabel =
    mode === 'edit'
      ? 'Save Changes'
      : isQuotation
        ? 'Save Quotation'
        : 'Save Invoice';

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 no-print">
        <div className="flex items-center gap-4">
          {backUrl && (
            <Link to={backUrl}>
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
          )}
          <div>
            <h1 className="text-2xl font-bold text-foreground">{title}</h1>
            <p className="text-muted-foreground">{subtitle}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 no-print">
          {extraHeaderActions}
          <Button variant="outline" onClick={handlePrint} title="Print (Alt+P)">
            <Printer className="mr-2 h-4 w-4" />
            Print
          </Button>
          <Button variant="outline" onClick={handleDownloadPDF} title="Download PDF (Alt+D)">
            <Download className="mr-2 h-4 w-4" />
            Download PDF
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setEmailDialogOpen(true)}
            title="Send by Email"
          >
            <Mail className="mr-2 h-4 w-4" />
            Send Email
          </Button>
          <Button onClick={handleSave} disabled={saving} title="Save (Ctrl+S)">
            {saving ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            {saveLabel}
            <kbd className="ml-2 hidden sm:inline-flex h-5 items-center rounded border border-primary-foreground/30 bg-primary-foreground/15 px-1.5 font-mono text-[10px]">
              Ctrl S
            </kbd>
          </Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Form */}
        <div className="space-y-6 no-print">
          {/* Document Details */}
          <Card>
            <CardHeader>
              <CardTitle>{isQuotation ? 'Quotation Details' : 'Invoice Details'}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="documentNumber">
                    {isQuotation ? 'Quotation Number' : 'Invoice Number'}
                  </Label>
                  <Input
                    id="documentNumber"
                    value={documentNumber}
                    onChange={(e) => setDocumentNumber(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <Select value={status} onValueChange={(v) => setStatus(v as DocumentStatus)}>
                    <SelectTrigger id="status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {statuses.map((s) => (
                        <SelectItem key={s.value} value={s.value}>
                          {s.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="issueDate">Issue Date</Label>
                  <Input
                    id="issueDate"
                    type="date"
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dueDate">{isQuotation ? 'Valid Until' : 'Due Date'}</Label>
                  <Input
                    id="dueDate"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="currency">Currency</Label>
                <CurrencySelector
                  id="currency"
                  value={currency}
                  onValueChange={setCurrency}
                />
              </div>
            </CardContent>
          </Card>

          {/* Client Details */}
          <Card>
            <CardHeader>
              <CardTitle>Client Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Saved Customers</Label>
                <CustomerSelector
                  onSelect={handleCustomerSelect}
                  selectedCustomerId={selectedCustomerId}
                  clientName={clientName}
                  clientEmail={clientEmail}
                  clientPhone={clientPhone}
                  clientAddress={clientAddress}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="clientName">Client Name *</Label>
                <Input
                  id="clientName"
                  placeholder="Enter client name"
                  value={clientName}
                  onChange={(e) => {
                    setClientName(e.target.value);
                    setSelectedCustomerId(undefined);
                  }}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="clientEmail">Email</Label>
                <Input
                  id="clientEmail"
                  type="email"
                  placeholder="client@example.com"
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="clientAddress">Address</Label>
                <Input
                  id="clientAddress"
                  placeholder="123 Main St, City, Country"
                  value={clientAddress}
                  onChange={(e) => setClientAddress(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="clientPhone">Phone</Label>
                <Input
                  id="clientPhone"
                  placeholder="+1 234 567 890"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          {/* Line Items */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
              <CardTitle>Line Items</CardTitle>
              <span className="text-xs text-muted-foreground">
                {items.length} {items.length === 1 ? 'item' : 'items'}
              </span>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="hidden sm:flex gap-2 items-center text-[11px] font-medium uppercase tracking-wider text-muted-foreground px-0.5">
                <span className="flex-1">Description</span>
                <span className="w-20">Qty</span>
                <span className="w-28">Unit Price</span>
                <span className="w-24 text-right">Amount</span>
                <span className="w-9" />
              </div>
              {items.map((item, index) => (
                <div key={index} className="flex flex-wrap sm:flex-nowrap gap-2 items-center">
                  <div className="flex-1 min-w-[180px]">
                    <Input
                      ref={(el) => {
                        itemDescRefs.current[index] = el;
                      }}
                      placeholder="Description"
                      value={item.description}
                      onChange={(e) => updateItem(index, 'description', e.target.value)}
                    />
                  </div>
                  <div className="w-20">
                    <Input
                      type="number"
                      placeholder="Qty"
                      min={1}
                      value={item.quantity}
                      onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                    />
                  </div>
                  <div className="w-28">
                    <Input
                      type="number"
                      placeholder="Price"
                      min={0}
                      step={0.01}
                      value={item.unit_price}
                      onChange={(e) => updateItem(index, 'unit_price', e.target.value)}
                    />
                  </div>
                  <div className="w-24 text-right text-sm font-medium tabular-nums text-foreground">
                    {currencySymbol}{Number(item.amount).toFixed(2)}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-destructive shrink-0"
                    onClick={() => removeItem(index)}
                    disabled={items.length === 1}
                    aria-label="Remove item"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addItem}
                  className="w-full sm:w-auto"
                  title="Add Item (Alt+I)"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Item
                  <kbd className="ml-2 hidden sm:inline-flex h-5 items-center rounded border border-border bg-muted px-1.5 font-mono text-[10px] text-muted-foreground">
                    Alt I
                  </kbd>
                </Button>
                <span className="text-sm text-muted-foreground ml-auto">
                  Subtotal:{' '}
                  <strong className="text-foreground tabular-nums">
                    {currencySymbol}{subtotal.toFixed(2)}
                  </strong>
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Tax & Discount */}
          <Card>
            <CardHeader>
              <CardTitle>Tax &amp; Discount</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="taxRate">Tax Rate (%)</Label>
                  <Input
                    id="taxRate"
                    type="number"
                    min={0}
                    max={100}
                    step={0.1}
                    value={taxRate}
                    onChange={(e) => setTaxRate(Number(e.target.value))}
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="discountValue">
                      {discountMode === 'percent'
                        ? 'Discount (%)'
                        : `Discount (${currencySymbol})`}
                    </Label>
                    <div
                      className="inline-flex rounded-md border border-border bg-muted/50 p-0.5"
                      role="group"
                      aria-label="Discount type"
                    >
                      <button
                        type="button"
                        onClick={() => handleDiscountModeChange('percent')}
                        className={`px-2 py-0.5 text-xs font-medium rounded-sm transition-colors ${
                          discountMode === 'percent'
                            ? 'bg-background text-foreground shadow-sm'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        %
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDiscountModeChange('amount')}
                        className={`px-2 py-0.5 text-xs font-medium rounded-sm transition-colors ${
                          discountMode === 'amount'
                            ? 'bg-background text-foreground shadow-sm'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {currencySymbol}
                      </button>
                    </div>
                  </div>
                  {discountMode === 'percent' ? (
                    <Input
                      id="discountValue"
                      type="number"
                      min={0}
                      max={100}
                      step={0.1}
                      value={discountPercent}
                      onChange={(e) => setDiscountPercent(Math.max(0, Number(e.target.value)))}
                    />
                  ) : (
                    <Input
                      id="discountValue"
                      type="number"
                      min={0}
                      step={0.01}
                      value={fixedDiscountAmount}
                      onChange={(e) => setFixedDiscountAmount(Math.max(0, Number(e.target.value)))}
                    />
                  )}
                </div>
              </div>
              <div className="rounded-lg bg-muted/50 border border-border px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-muted-foreground">
                  <span>Subtotal: {currencySymbol}{subtotal.toFixed(2)}</span>
                  {discountAmount > 0 && (
                    <span className="text-destructive">
                      Discount: -{currencySymbol}{discountAmount.toFixed(2)}
                    </span>
                  )}
                  {taxRate > 0 && (
                    <span>Tax: {currencySymbol}{taxAmount.toFixed(2)}</span>
                  )}
                </div>
                <div className="font-semibold text-base text-foreground tabular-nums">
                  Total: {currencySymbol}{total.toFixed(2)}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Notes */}
          <Card>
            <CardHeader>
              <CardTitle>Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                placeholder={
                  isQuotation
                    ? 'Add terms, validity conditions, or additional notes...'
                    : 'Add any additional notes or payment instructions...'
                }
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
              />
            </CardContent>
          </Card>
        </div>

        {/* Preview */}
        <div className="lg:sticky lg:top-20 h-fit">
          <InvoicePreview
            ref={previewRef}
            company={company}
            documentType={documentType}
            templateId={templateId}
            colorThemeId={colorThemeId}
            invoiceNumber={documentNumber}
            clientName={clientName}
            clientEmail={clientEmail}
            clientAddress={clientAddress}
            clientPhone={clientPhone}
            issueDate={issueDate}
            dueDate={dueDate}
            status={status}
            items={items}
            subtotal={subtotal}
            taxRate={taxRate}
            taxAmount={taxAmount}
            discountPercent={effectiveDiscountPercent}
            discountAmount={discountAmount}
            total={total}
            currency={currency}
            notes={notes}
          />
        </div>
      </div>

      <SendEmailDialog
        open={emailDialogOpen}
        onOpenChange={setEmailDialogOpen}
        company={company}
        documentType={documentType}
        templateId={templateId}
        colorThemeId={colorThemeId}
        documentNumber={documentNumber}
        clientName={clientName}
        clientEmail={clientEmail}
        issueDate={issueDate}
        dueDate={dueDate}
        items={items}
        subtotal={subtotal}
        taxRate={taxRate}
        taxAmount={taxAmount}
        discountPercent={effectiveDiscountPercent}
        discountAmount={discountAmount}
        total={total}
        currency={currency}
        notes={notes}
        onSentSuccess={() => {
          if (status === 'draft') {
            setStatus('sent');
          }
        }}
      />
    </div>
  );
}
