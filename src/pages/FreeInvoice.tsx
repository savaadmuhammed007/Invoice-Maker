import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Download,
  Lock,
  Palette,
  Plus,
  Printer,
  Receipt,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ThemeToggle } from '@/components/ThemeToggle';
import { CurrencySelector } from '@/components/CurrencySelector';
import { InvoicePreview } from '@/components/InvoicePreview';
import { getCurrencySymbol } from '@/lib/constants';
import {
  INVOICE_TEMPLATES,
  TEMPLATE_COLOR_THEMES,
  type InvoiceTemplateId,
  type TemplateColorId,
} from '@/lib/invoiceTemplates';
import { downloadInvoicePdf } from '@/lib/generateInvoicePdf';
import type { Company } from '@/hooks/useCompany';
import type { InvoiceItem } from '@/hooks/useInvoices';
import { toast } from 'sonner';

export const GUEST_INVOICE_USED_KEY = 'invopilot_guest_free_invoice_used';

function hasUsedFreeInvoice(): boolean {
  try {
    return localStorage.getItem(GUEST_INVOICE_USED_KEY) === 'true';
  } catch {
    return false;
  }
}

function markFreeInvoiceUsed(): void {
  try {
    localStorage.setItem(GUEST_INVOICE_USED_KEY, 'true');
  } catch {
    // Ignore storage errors
  }
}

export default function FreeInvoice() {
  const previewRef = useRef<HTMLDivElement>(null);
  const [alreadyUsed, setAlreadyUsed] = useState<boolean>(() => hasUsedFreeInvoice());
  const [justExported, setJustExported] = useState(false);

  // Guest company details
  const [companyName, setCompanyName] = useState('');
  const [companyEmail, setCompanyEmail] = useState('');
  const [companyPhone, setCompanyPhone] = useState('');
  const [companyAddress, setCompanyAddress] = useState('');
  const [companyTaxId, setCompanyTaxId] = useState('');

  // Invoice details
  const [invoiceNumber, setInvoiceNumber] = useState('INV-0001');
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [templateId, setTemplateId] = useState<InvoiceTemplateId>('classic-indigo');
  const [colorThemeId, setColorThemeId] = useState<TemplateColorId>('auto');

  // Client details
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientAddress, setClientAddress] = useState('');
  const [clientPhone, setClientPhone] = useState('');

  // Items & pricing
  const [items, setItems] = useState<InvoiceItem[]>([
    { description: '', quantity: 1, unit_price: 0, amount: 0 },
  ]);
  const [taxRate, setTaxRate] = useState(0);
  const [discountMode, setDiscountMode] = useState<'percent' | 'amount'>('percent');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [fixedDiscountAmount, setFixedDiscountAmount] = useState(0);
  const [notes, setNotes] = useState('');

  const currencySymbol = getCurrencySymbol(currency);

  const subtotal = items.reduce((sum, item) => sum + Number(item.amount), 0);
  const effectiveDiscountPercent = discountMode === 'percent' ? discountPercent : 0;
  const discountAmount = Math.max(
    0,
    discountMode === 'percent' ? (subtotal * discountPercent) / 100 : fixedDiscountAmount
  );
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const taxAmount = (taxableAmount * taxRate) / 100;
  const total = taxableAmount + taxAmount;

  const guestCompany: Company = {
    id: 'guest-company',
    user_id: 'guest',
    name: companyName || 'Your Company',
    email: companyEmail || null,
    phone: companyPhone || null,
    address: companyAddress || null,
    city: null,
    country: null,
    postal_code: null,
    tax_id: companyTaxId || null,
    logo_url: null,
    default_currency: currency,
    default_tax_rate: taxRate,
    invoice_number_prefix: 'INV',
    invoice_number_start: 1,
    created_at: '',
    updated_at: '',
  };

  const updateItem = (index: number, field: keyof InvoiceItem, value: string | number) => {
    const next = [...items];
    next[index] = { ...next[index], [field]: value };
    if (field === 'quantity' || field === 'unit_price') {
      const qty = field === 'quantity' ? Number(value) : Number(next[index].quantity);
      const price = field === 'unit_price' ? Number(value) : Number(next[index].unit_price);
      next[index].amount = qty * price;
    }
    setItems(next);
  };

  const addItem = () => {
    setItems([...items, { description: '', quantity: 1, unit_price: 0, amount: 0 }]);
  };

  const removeItem = (index: number) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index));
    }
  };

  const handleDiscountModeChange = (nextMode: 'percent' | 'amount') => {
    if (nextMode === discountMode) return;
    if (nextMode === 'amount') {
      setFixedDiscountAmount(Number(((subtotal * discountPercent) / 100).toFixed(2)));
      setDiscountPercent(0);
    } else {
      const pct = subtotal > 0 ? Number(((fixedDiscountAmount / subtotal) * 100).toFixed(2)) : 0;
      setDiscountPercent(Math.min(100, Math.max(0, pct)));
      setFixedDiscountAmount(0);
    }
    setDiscountMode(nextMode);
  };

  const validateBeforeExport = (): boolean => {
    if (alreadyUsed) {
      toast.error('Your 1 free guest invoice has already been used. Sign in for unlimited invoices.');
      return false;
    }
    if (!clientName.trim()) {
      toast.error('Please enter a client name');
      return false;
    }
    if (items.every((item) => !item.description.trim())) {
      toast.error('Please add at least one line item');
      return false;
    }
    return true;
  };

  const handleDownloadPDF = async () => {
    if (!validateBeforeExport()) return;

    try {
      await downloadInvoicePdf(
        {
          company: guestCompany,
          documentType: 'invoice',
          templateId,
          colorThemeId,
          invoiceNumber,
          clientName,
          clientEmail,
          clientAddress,
          clientPhone,
          issueDate,
          dueDate,
          items: items.filter((i) => i.description.trim()),
          subtotal,
          taxRate,
          taxAmount,
          discountPercent: effectiveDiscountPercent,
          discountAmount,
          total,
          currency,
          notes,
        },
        `${invoiceNumber || 'INV-0001'}.pdf`
      );
      markFreeInvoiceUsed();
      setAlreadyUsed(true);
      setJustExported(true);
      toast.success('Free invoice PDF downloaded!');
    } catch {
      toast.error('Failed to generate PDF');
    }
  };

  const handlePrint = () => {
    if (!validateBeforeExport()) return;
    window.print();
    markFreeInvoiceUsed();
    setAlreadyUsed(true);
    setJustExported(true);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Top Navbar */}
      <nav className="border-b border-border bg-card/80 backdrop-blur sticky top-0 z-50 no-print">
        <div className="container mx-auto px-4 h-14 sm:h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
                <Receipt className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="text-lg font-bold text-foreground">InvoPilot</span>
            </Link>
            <Badge variant="secondary" className="hidden sm:inline-flex gap-1 text-xs">
              <Sparkles className="h-3 w-3 text-primary" />
              {alreadyUsed ? '1/1 Free Invoice Used' : '1 Free Invoice · No Sign-In'}
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link to="/auth">
              <Button variant="ghost" size="sm">Sign In</Button>
            </Link>
            <Link to="/auth">
              <Button size="sm">Create Free Account</Button>
            </Link>
          </div>
        </div>
      </nav>

      <main className="container mx-auto px-4 py-6 sm:py-8 max-w-7xl">
        {alreadyUsed && !justExported ? (
          <div className="max-w-lg mx-auto my-12 text-center animate-fade-in">
            <Card className="border-primary/25 shadow-lg">
              <CardContent className="p-8 space-y-5">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <Lock className="h-7 w-7" />
                </div>
                <div className="space-y-2">
                  <h1 className="text-2xl font-bold text-foreground">
                    Free Guest Invoice Used
                  </h1>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    You&apos;ve already created and exported your 1 free invoice without signing in.
                    Create a free account to unlock unlimited invoices, quotations, saved customers, and analytics.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <Link to="/auth" className="flex-1">
                    <Button className="w-full">
                      Sign Up Free for Unlimited
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                  <Link to="/">
                    <Button variant="outline" className="w-full sm:w-auto">
                      Back to Home
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : (
          <div className="space-y-6 animate-fade-in">
            {justExported && (
              <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 no-print">
                <div className="space-y-0.5">
                  <p className="font-semibold text-sm text-foreground">
                    Your 1 free invoice has been exported!
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Want to create unlimited invoices &amp; quotations, save customers, and track revenue?
                  </p>
                </div>
                <Link to="/auth">
                  <Button size="sm">
                    Create Free Account
                    <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                  </Button>
                </Link>
              </div>
            )}

            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 no-print">
              <div>
                <h1 className="text-2xl font-bold text-foreground">
                  Create Your Free Invoice
                </h1>
                <p className="text-muted-foreground text-sm">
                  No sign-in required for your first invoice. Fill in the details and download your PDF.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={handlePrint} disabled={alreadyUsed}>
                  <Printer className="mr-2 h-4 w-4" />
                  Print
                </Button>
                <Button onClick={handleDownloadPDF} disabled={alreadyUsed}>
                  <Download className="mr-2 h-4 w-4" />
                  {alreadyUsed ? 'Free Limit Used' : 'Download Free PDF'}
                </Button>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              {/* Form */}
              <div className="space-y-6 no-print">
                {/* Sender Details */}
                <Card>
                  <CardHeader>
                    <CardTitle>Your Business Details</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="guestCompanyName">Company / Your Name</Label>
                        <Input
                          id="guestCompanyName"
                          placeholder="Acme Studio"
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="guestCompanyTaxId">Tax ID / GST (Optional)</Label>
                        <Input
                          id="guestCompanyTaxId"
                          placeholder="GST123456"
                          value={companyTaxId}
                          onChange={(e) => setCompanyTaxId(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="guestCompanyEmail">Business Email</Label>
                        <Input
                          id="guestCompanyEmail"
                          type="email"
                          placeholder="hello@acme.com"
                          value={companyEmail}
                          onChange={(e) => setCompanyEmail(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="guestCompanyPhone">Phone</Label>
                        <Input
                          id="guestCompanyPhone"
                          placeholder="+1 555 0100"
                          value={companyPhone}
                          onChange={(e) => setCompanyPhone(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="guestCompanyAddress">Address</Label>
                      <Input
                        id="guestCompanyAddress"
                        placeholder="123 Main St, City, Country"
                        value={companyAddress}
                        onChange={(e) => setCompanyAddress(e.target.value)}
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Invoice Details & Template */}
                <Card>
                  <CardHeader>
                    <CardTitle>Invoice &amp; Template</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="guestInvoiceNumber">Invoice Number</Label>
                        <Input
                          id="guestInvoiceNumber"
                          value={invoiceNumber}
                          onChange={(e) => setInvoiceNumber(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="guestCurrency">Currency</Label>
                        <CurrencySelector
                          id="guestCurrency"
                          value={currency}
                          onValueChange={setCurrency}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="guestIssueDate">Issue Date</Label>
                        <Input
                          id="guestIssueDate"
                          type="date"
                          value={issueDate}
                          onChange={(e) => setIssueDate(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="guestDueDate">Due Date</Label>
                        <Input
                          id="guestDueDate"
                          type="date"
                          value={dueDate}
                          onChange={(e) => setDueDate(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="guestTemplate">Layout Template</Label>
                        <Select
                          value={templateId}
                          onValueChange={(v) => setTemplateId(v as InvoiceTemplateId)}
                        >
                          <SelectTrigger id="guestTemplate">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {INVOICE_TEMPLATES.map((tpl) => (
                              <SelectItem key={tpl.id} value={tpl.id}>
                                {tpl.name} ({tpl.badge})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label className="flex items-center gap-1.5">
                          <Palette className="h-3.5 w-3.5 text-primary" />
                          Color Theme
                        </Label>
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {TEMPLATE_COLOR_THEMES.map((theme) => (
                            <button
                              key={theme.id}
                              type="button"
                              onClick={() => setColorThemeId(theme.id)}
                              title={theme.name}
                              aria-label={`Color ${theme.name}`}
                              className={`h-6 w-6 rounded-full border transition-transform ${
                                colorThemeId === theme.id
                                  ? 'scale-110 ring-2 ring-primary ring-offset-2 ring-offset-background border-primary'
                                  : 'border-black/20 hover:scale-105'
                              }`}
                              style={{ backgroundColor: theme.swatch }}
                            />
                          ))}
                        </div>
                      </div>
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
                      <Label htmlFor="guestClientName">Client Name *</Label>
                      <Input
                        id="guestClientName"
                        placeholder="Enter client name"
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="guestClientEmail">Email</Label>
                        <Input
                          id="guestClientEmail"
                          type="email"
                          placeholder="client@example.com"
                          value={clientEmail}
                          onChange={(e) => setClientEmail(e.target.value)}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="guestClientPhone">Phone</Label>
                        <Input
                          id="guestClientPhone"
                          placeholder="+1 234 567 890"
                          value={clientPhone}
                          onChange={(e) => setClientPhone(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="guestClientAddress">Address</Label>
                      <Input
                        id="guestClientAddress"
                        placeholder="456 Client Blvd, City"
                        value={clientAddress}
                        onChange={(e) => setClientAddress(e.target.value)}
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Line Items */}
                <Card>
                  <CardHeader>
                    <CardTitle>Line Items</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {items.map((item, index) => (
                      <div key={index} className="flex flex-wrap sm:flex-nowrap gap-2 items-center">
                        <div className="flex-1 min-w-[180px]">
                          <Input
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
                        <div className="w-24 text-right text-sm font-medium tabular-nums">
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
                    <Button type="button" variant="outline" size="sm" onClick={addItem}>
                      <Plus className="mr-2 h-4 w-4" />
                      Add Item
                    </Button>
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
                        <Label htmlFor="guestTaxRate">Tax Rate (%)</Label>
                        <Input
                          id="guestTaxRate"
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
                          <Label htmlFor="guestDiscount">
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
                              className={`px-2 py-0.5 text-xs font-medium rounded-sm ${
                                discountMode === 'percent'
                                  ? 'bg-background text-foreground shadow-sm'
                                  : 'text-muted-foreground'
                              }`}
                            >
                              %
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDiscountModeChange('amount')}
                              className={`px-2 py-0.5 text-xs font-medium rounded-sm ${
                                discountMode === 'amount'
                                  ? 'bg-background text-foreground shadow-sm'
                                  : 'text-muted-foreground'
                              }`}
                            >
                              {currencySymbol}
                            </button>
                          </div>
                        </div>
                        {discountMode === 'percent' ? (
                          <Input
                            id="guestDiscount"
                            type="number"
                            min={0}
                            max={100}
                            step={0.1}
                            value={discountPercent}
                            onChange={(e) => setDiscountPercent(Math.max(0, Number(e.target.value)))}
                          />
                        ) : (
                          <Input
                            id="guestDiscount"
                            type="number"
                            min={0}
                            step={0.01}
                            value={fixedDiscountAmount}
                            onChange={(e) =>
                              setFixedDiscountAmount(Math.max(0, Number(e.target.value)))
                            }
                          />
                        )}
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
                      placeholder="Payment instructions or additional notes..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      rows={3}
                    />
                  </CardContent>
                </Card>
              </div>

              {/* Live Preview */}
              <div className="lg:sticky lg:top-20 h-fit">
                <InvoicePreview
                  ref={previewRef}
                  company={guestCompany}
                  documentType="invoice"
                  templateId={templateId}
                  colorThemeId={colorThemeId}
                  invoiceNumber={invoiceNumber}
                  clientName={clientName}
                  clientEmail={clientEmail}
                  clientAddress={clientAddress}
                  clientPhone={clientPhone}
                  issueDate={issueDate}
                  dueDate={dueDate}
                  status="draft"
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
          </div>
        )}
      </main>
    </div>
  );
}
