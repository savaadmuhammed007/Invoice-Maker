import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DemoModal } from '@/components/DemoModal';
import { ThemeToggle } from '@/components/ThemeToggle';
import { InvoicePreview } from '@/components/InvoicePreview';
import { CURRENCIES, type DocumentType } from '@/lib/constants';
import {
  INVOICE_TEMPLATES,
  TEMPLATE_COLOR_THEMES,
  type InvoiceTemplateId,
  type TemplateColorId,
} from '@/lib/invoiceTemplates';
import type { Company } from '@/hooks/useCompany';
import {
  ArrowRight,
  ArrowRightLeft,
  BarChart3,
  Check,
  ClipboardList,
  Download,
  FileText,
  Globe,
  Keyboard,
  Palette,
  Percent,
  Play,
  Printer,
  Receipt,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';

const showcaseCompany: Company = {
  id: 'landing-demo',
  user_id: 'landing-demo',
  name: 'Northstar Studio',
  email: 'billing@northstar.studio',
  phone: '+1 (555) 234-5678',
  address: '742 Evergreen Terrace',
  city: 'Austin',
  postal_code: '78701',
  country: 'United States',
  tax_id: 'TX-908214',
  logo_url: null,
  default_currency: 'USD',
  default_tax_rate: 10,
  invoice_number_prefix: 'INV',
  invoice_number_start: 1,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

const showcaseItems = [
  { description: 'Product Design & Design System', quantity: 1, unit_price: 2400, amount: 2400 },
  { description: 'Frontend Engineering Sprint', quantity: 2, unit_price: 1100, amount: 2200 },
];

const features = [
  {
    icon: ArrowRightLeft,
    tint: 'bg-violet-500/10 text-violet-600 dark:text-violet-400',
    title: 'Invoices & Quotations',
    description:
      'Create estimates with validity dates, track quote status (Accepted, Declined, Expired), and convert accepted quotes into invoices in one click.',
  },
  {
    icon: Palette,
    tint: 'bg-primary/10 text-primary',
    title: `${INVOICE_TEMPLATES.length} Layouts × ${TEMPLATE_COLOR_THEMES.length - 1} Color Themes`,
    description:
      'Switch between Classic Band, Swiss Minimal, Sidebar Rail, Split Summary, Formal Ledger, and Bold Agency with side-by-side comparison.',
  },
  {
    icon: Globe,
    tint: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
    title: `${CURRENCIES.length} Searchable Currencies`,
    description:
      'Quickly search currencies by code, name, or symbol (USD, EUR, INR, GBP, JPY, and more) in Settings and per document.',
  },
  {
    icon: Percent,
    tint: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    title: '% & Fixed-Price Discounts',
    description:
      'Apply either percentage or fixed monetary discounts alongside configurable tax rates with instant subtotal and total calculation.',
  },
  {
    icon: Users,
    tint: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    title: 'Saved Customers Directory',
    description:
      'Save client details once and auto-fill name, email, phone, and address into any new invoice or quotation.',
  },
  {
    icon: BarChart3,
    tint: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
    title: 'Actionable Analytics',
    description:
      'Track paid revenue, overdue receivables, quotation conversion funnel, top clients, and filter by presets or custom date ranges.',
  },
  {
    icon: Download,
    tint: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
    title: 'A4 PDF Export & Clean Print',
    description:
      'Preview multi-page A4 output in real time, print cleanly from any card view modal, or export crisp PDFs styled with your active template.',
  },
  {
    icon: Keyboard,
    tint: 'bg-teal-500/10 text-teal-600 dark:text-teal-400',
    title: 'Ctrl+K Search & Shortcuts',
    description:
      'Press Ctrl+K to search invoices and quotations instantly, Ctrl+S to save, Alt+I to add line items, or ? to view all shortcuts.',
  },
  {
    icon: Printer,
    tint: 'bg-slate-500/10 text-slate-600 dark:text-slate-300',
    title: 'Card Click Preview & Quick Edit',
    description:
      'Click any invoice or quotation card to inspect the full A4 document immediately, download, convert, or jump straight to edit.',
  },
];

const workflowSteps = [
  {
    step: '01',
    title: 'Brand & Configure Once',
    description:
      'Upload your company logo, set tax ID, default currency, invoice prefix, and pick your favorite layout template & color theme in Settings.',
  },
  {
    step: '02',
    title: 'Create Quotes or Invoices Fast',
    description:
      'Pick a saved customer, search any of 156 currencies, add line items with Alt+I, choose a % or fixed discount, and watch the A4 preview update live.',
  },
  {
    step: '03',
    title: 'Convert, Export & Analyze',
    description:
      'Download styled PDFs, print cleanly, convert accepted quotations into invoices with one click, and monitor cashflow in Analytics.',
  },
];

type DemoTab = 'studio' | 'analytics' | 'command';

export default function Landing() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [demoOpen, setDemoOpen] = useState(false);
  const [activeDemoTab, setActiveDemoTab] = useState<DemoTab>('studio');
  const [previewDocType, setPreviewDocType] = useState<DocumentType>('invoice');
  const [previewTemplateId, setPreviewTemplateId] = useState<InvoiceTemplateId>('classic-indigo');
  const [previewColorId, setPreviewColorId] = useState<TemplateColorId>('auto');
  const [modalInitialTemplate, setModalInitialTemplate] = useState<InvoiceTemplateId>('classic-indigo');

  useEffect(() => {
    if (!authLoading && user) {
      navigate('/dashboard', { replace: true });
    }
  }, [authLoading, user, navigate]);

  const openDemoWithTemplate = (tplId: InvoiceTemplateId) => {
    setModalInitialTemplate(tplId);
    setDemoOpen(true);
  };

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      {/* Navigation */}
      <nav className="border-b border-border bg-card/75 backdrop-blur-md sticky top-0 z-50">
        <div className="container mx-auto px-4 h-14 sm:h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg bg-primary shadow-sm transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3">
              <Receipt className="h-4 w-4 sm:h-5 sm:w-5 text-primary-foreground" />
            </div>
            <span className="text-lg sm:text-xl font-bold text-foreground tracking-tight">
              InvoPilot
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-6 text-sm text-muted-foreground">
            <a href="#demo" className="hover:text-foreground transition-colors">
              Live Demo
            </a>
            <a href="#features" className="hover:text-foreground transition-colors">
              Features
            </a>
            <a href="#templates" className="hover:text-foreground transition-colors">
              Templates
            </a>
            <a href="#workflow" className="hover:text-foreground transition-colors">
              How It Works
            </a>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link to="/free-invoice" className="hidden sm:inline-flex">
              <Button variant="outline" size="sm" className="px-3">
                Try 1 Free Invoice
              </Button>
            </Link>
            <Link to="/auth">
              <Button variant="ghost" size="sm" className="px-2.5 sm:px-3">
                Sign In
              </Button>
            </Link>
            <Link to="/auth">
              <Button size="sm" className="px-3 sm:px-4">
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative hero-gradient pt-12 pb-16 sm:pt-20 sm:pb-24 border-b border-border/60">
        <div className="container mx-auto px-4">
          <div className="max-w-4xl mx-auto text-center animate-slide-up">
            <Badge
              variant="secondary"
              className="mb-5 px-3.5 py-1 text-xs font-medium border border-border/80 bg-card/80 backdrop-blur gap-1.5"
            >
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Invoices · Quotations · {INVOICE_TEMPLATES.length} Templates · {CURRENCIES.length} Currencies · Ctrl+K
            </Badge>

            <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold text-foreground mb-5 tracking-tight leading-[1.1]">
              Invoices &amp; Quotations,{' '}
              <span className="text-primary">Built for Speed</span>
            </h1>

            <p className="text-base sm:text-lg md:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Create branded invoices and client quotations with real-time A4 preview,{' '}
              {CURRENCIES.length} searchable currencies, flexible discounts, instant PDF export,
              and revenue analytics—all in one clean workspace.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/free-invoice" className="w-full sm:w-auto">
                <Button size="lg" className="w-full sm:w-auto text-base px-7 shadow-md">
                  Create 1 Free Invoice (No Sign-In)
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link to="/auth" className="w-full sm:w-auto">
                <Button size="lg" variant="secondary" className="w-full sm:w-auto text-base px-6">
                  Start Free Workspace
                </Button>
              </Link>
              <Button
                size="lg"
                variant="outline"
                className="w-full sm:w-auto text-base px-6 bg-card/80 backdrop-blur"
                onClick={() => openDemoWithTemplate(previewTemplateId)}
              >
                <Play className="mr-2 h-4 w-4 text-primary" />
                Interactive Demo
              </Button>
            </div>

            {/* Accurate App Capability Highlights */}
            <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-3xl mx-auto">
              {[
                { value: `${INVOICE_TEMPLATES.length} Styles`, label: 'Distinct A4 Layouts' },
                { value: `${TEMPLATE_COLOR_THEMES.length - 1} Themes`, label: 'Custom Color Palettes' },
                { value: `${CURRENCIES.length}`, label: 'Searchable Currencies' },
                { value: '1-Click', label: 'Quote → Invoice' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-border/80 bg-card/75 backdrop-blur px-4 py-3 text-center"
                >
                  <div className="text-lg sm:text-xl font-bold text-foreground">{stat.value}</div>
                  <div className="text-xs text-muted-foreground">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Product Demo Showcase */}
      <section id="demo" className="py-14 sm:py-20 bg-background">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center mb-8 sm:mb-10">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground mb-3">
              Try It Right Here
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto">
              Switch between the live document studio, analytics overview, and Ctrl+K command search.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card shadow-xl overflow-hidden">
            {/* Mock Browser Window Chrome */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-4 py-3 border-b border-border bg-muted/40">
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-rose-400/80" />
                <span className="h-3 w-3 rounded-full bg-amber-400/80" />
                <span className="h-3 w-3 rounded-full bg-emerald-400/80" />
                <span className="ml-2 text-xs font-mono text-muted-foreground hidden sm:inline">
                  app.invopilot / workspace
                </span>
              </div>

              <div className="inline-flex rounded-lg border border-border bg-background p-0.5 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setActiveDemoTab('studio')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${activeDemoTab === 'studio'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                    }`}
                >
                  Document Studio
                </button>
                <button
                  type="button"
                  onClick={() => setActiveDemoTab('analytics')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${activeDemoTab === 'analytics'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                    }`}
                >
                  Analytics View
                </button>
                <button
                  type="button"
                  onClick={() => setActiveDemoTab('command')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${activeDemoTab === 'command'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                    }`}
                >
                  Ctrl+K Search
                </button>
              </div>
            </div>

            {/* Tab 1: Live Interactive Document Studio */}
            {activeDemoTab === 'studio' && (
              <div className="grid lg:grid-cols-12 gap-6 p-4 sm:p-6 items-start">
                <div className="lg:col-span-5 space-y-5">
                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-1">
                      1. Choose Document Type
                    </h3>
                    <p className="text-xs text-muted-foreground mb-2.5">
                      Generate invoices or quotations with automatic prefixes and labels.
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        type="button"
                        variant={previewDocType === 'invoice' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setPreviewDocType('invoice')}
                        className="justify-start gap-2"
                      >
                        <FileText className="h-4 w-4" />
                        Invoice
                      </Button>
                      <Button
                        type="button"
                        variant={previewDocType === 'quotation' ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setPreviewDocType('quotation')}
                        className="justify-start gap-2"
                      >
                        <ClipboardList className="h-4 w-4" />
                        Quotation
                      </Button>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-1">
                      2. Pick a Layout Template
                    </h3>
                    <p className="text-xs text-muted-foreground mb-2.5">
                      Each template changes the structural framing, table style, and summary layout.
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {INVOICE_TEMPLATES.map((tpl) => (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => setPreviewTemplateId(tpl.id)}
                          className={`text-left rounded-lg border px-3 py-2 text-xs transition-all ${previewTemplateId === tpl.id
                            ? 'border-primary bg-primary/10 text-foreground font-semibold ring-1 ring-primary/30'
                            : 'border-border hover:border-primary/40 text-muted-foreground hover:text-foreground'
                            }`}
                        >
                          <div className="truncate">{tpl.name}</div>
                          <div className="text-[10px] opacity-75">{tpl.badge}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-1">
                      3. Customize Color Theme
                    </h3>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {TEMPLATE_COLOR_THEMES.map((theme) => (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() => setPreviewColorId(theme.id)}
                          title={theme.name}
                          aria-label={`Demo color ${theme.name}`}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-all ${previewColorId === theme.id
                            ? 'border-primary bg-primary/10 text-foreground font-medium'
                            : 'border-border text-muted-foreground hover:text-foreground'
                            }`}
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: theme.swatch }}
                          />
                          <span>{theme.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => openDemoWithTemplate(previewTemplateId)}
                    >
                      <Play className="mr-1.5 h-3.5 w-3.5" />
                      Full-Screen Demo &amp; PDF
                    </Button>
                    <Link to="/auth">
                      <Button type="button" size="sm" variant="outline">
                        Use in Your Workspace
                      </Button>
                    </Link>
                  </div>
                </div>

                <div className="lg:col-span-7 rounded-xl border border-border bg-muted/30 p-3 sm:p-4 max-h-[520px] overflow-y-auto">
                  <div className="mx-auto max-w-[640px]">
                    <InvoicePreview
                      company={showcaseCompany}
                      documentType={previewDocType}
                      templateId={previewTemplateId}
                      colorThemeId={previewColorId}
                      invoiceNumber={previewDocType === 'quotation' ? 'QUO-0012' : 'INV-0048'}
                      clientName="TechCorp Industries"
                      clientEmail="billing@techcorp.com"
                      clientAddress="456 Innovation Blvd, San Francisco, CA"
                      clientPhone="+1 (555) 987-6543"
                      issueDate="2026-05-01"
                      dueDate="2026-05-31"
                      status="sent"
                      items={showcaseItems}
                      subtotal={4600}
                      taxRate={10}
                      taxAmount={437}
                      discountPercent={5}
                      discountAmount={230}
                      total={4807}
                      currency="USD"
                      notes={
                        previewDocType === 'quotation'
                          ? 'Quote valid for 30 days. Click Convert to Invoice anytime.'
                          : 'Thank you for your business! Net 30 payment terms.'
                      }
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Tab 2: Analytics Preview */}
            {activeDemoTab === 'analytics' && (
              <div className="p-5 sm:p-8 space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    { label: 'Paid Revenue', value: '$28,450.00', sub: '14 paid · 82% collected', tone: 'text-status-paid' },
                    { label: 'Outstanding', value: '$6,200.00', sub: '2 overdue ($1,450.00)', tone: 'text-status-unpaid' },
                    { label: 'Avg. Invoice & Rate', value: '$1,925.00', sub: '77.8% payment rate', tone: 'text-foreground' },
                    { label: 'Quotation Pipeline', value: '$19,800.00', sub: '11 quotes · 67% win rate', tone: 'text-primary' },
                  ].map((kpi) => (
                    <div key={kpi.label} className="rounded-xl border border-border bg-background p-4">
                      <p className="text-xs font-medium text-muted-foreground">{kpi.label}</p>
                      <p className={`text-2xl font-bold mt-1 ${kpi.tone}`}>{kpi.value}</p>
                      <p className="text-xs text-muted-foreground mt-1">{kpi.sub}</p>
                    </div>
                  ))}
                </div>
                <div className="grid gap-6 md:grid-cols-2">
                  <div className="rounded-xl border border-border bg-background p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm">Quotation Conversion Funnel</span>
                      <Badge variant="secondary" className="text-[10px]">Built-in</Badge>
                    </div>
                    {[
                      { label: 'Converted to Invoice', pct: '85%', color: 'bg-violet-500' },
                      { label: 'Accepted', pct: '64%', color: 'bg-emerald-500' },
                      { label: 'Sent & Pending', pct: '45%', color: 'bg-blue-500' },
                      { label: 'Draft', pct: '25%', color: 'bg-slate-400' },
                    ].map((row) => (
                      <div key={row.label} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-foreground">{row.label}</span>
                          <span className="text-muted-foreground">{row.pct}</span>
                        </div>
                        <div className="h-2 rounded-full bg-muted overflow-hidden">
                          <div className={`h-full rounded-full ${row.color}`} style={{ width: row.pct }} />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-xl border border-border bg-background p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm">Filters Included</span>
                      <Badge variant="secondary" className="text-[10px]">Real-Time</Badge>
                    </div>
                    <ul className="space-y-2.5 text-sm text-muted-foreground">
                      {[
                        'Last 3M, 6M, 12M, Year-to-Date, All Time, or Custom Date Range',
                        'Per-currency filtering across all 156 supported currencies',
                        'Top Clients revenue leaderboard with outstanding balances',
                        'Monthly Invoices vs. Quotations activity volume comparison',
                      ].map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* Tab 3: Ctrl+K Command Palette Preview */}
            {activeDemoTab === 'command' && (
              <div className="p-5 sm:p-8">
                <div className="max-w-xl mx-auto rounded-xl border border-border bg-background shadow-lg overflow-hidden">
                  <div className="flex items-center gap-2 px-4 py-3 border-b border-border">
                    <Search className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm text-foreground">INV-00</span>
                    <span className="ml-auto text-[11px] font-mono text-muted-foreground border border-border rounded px-1.5 py-0.5">
                      Ctrl + K
                    </span>
                  </div>
                  <div className="p-2 space-y-1 text-sm">
                    <div className="px-2 py-1 text-[11px] font-semibold text-muted-foreground">
                      Matching Invoices &amp; Quotations
                    </div>
                    <div className="flex items-center justify-between px-3 py-2 rounded-md bg-accent/60">
                      <span className="flex items-center gap-2 font-medium">
                        <FileText className="h-4 w-4 text-primary" />
                        INV-0048 · TechCorp Industries
                      </span>
                      <span className="status-badge status-paid">Paid</span>
                    </div>
                    <div className="flex items-center justify-between px-3 py-2 rounded-md">
                      <span className="flex items-center gap-2 font-medium">
                        <ClipboardList className="h-4 w-4 text-violet-500" />
                        QUO-0012 · Northstar Studios
                      </span>
                      <span className="status-badge status-sent">Sent</span>
                    </div>
                    <div className="px-2 pt-2 pb-1 text-[11px] font-semibold text-muted-foreground border-t border-border mt-2">
                      Power Shortcuts
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 px-2 pb-2 text-xs text-muted-foreground">
                      <div className="flex justify-between rounded border border-border px-2.5 py-1.5">
                        <span>Save document</span>
                        <kbd className="font-mono text-foreground">Ctrl+S</kbd>
                      </div>
                      <div className="flex justify-between rounded border border-border px-2.5 py-1.5">
                        <span>Add line item</span>
                        <kbd className="font-mono text-foreground">Alt+I</kbd>
                      </div>
                      <div className="flex justify-between rounded border border-border px-2.5 py-1.5">
                        <span>Focus search</span>
                        <kbd className="font-mono text-foreground">/</kbd>
                      </div>
                      <div className="flex justify-between rounded border border-border px-2.5 py-1.5">
                        <span>All shortcuts</span>
                        <kbd className="font-mono text-foreground">?</kbd>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Features Bento Grid */}
      <section id="features" className="py-14 sm:py-20 bg-muted/40 border-y border-border/60">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="text-center mb-10 sm:mb-12">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground mb-3">
              Everything Built Into InvoPilot
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto">
              Every feature below is ready out of the box—no plugins or manual formulas required.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((feature, index) => (
              <div
                key={feature.title}
                className="invoice-card p-5 sm:p-6 animate-card-enter transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                style={{ animationDelay: `${index * 45}ms` }}
              >
                <div className={`h-11 w-11 rounded-xl flex items-center justify-center mb-4 ${feature.tint}`}>
                  <feature.icon className="h-5 w-5" />
                </div>
                <h3 className="text-base sm:text-lg font-semibold text-foreground mb-2">
                  {feature.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Template Gallery Showcase */}
      <section id="templates" className="py-14 sm:py-20 bg-background">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">
                6 Structural Templates, Infinite Combinations
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground">
                Click any layout below to inspect it live in the interactive demo modal.
              </p>
            </div>
            <Button variant="outline" onClick={() => openDemoWithTemplate('minimal-light')}>
              Compare Templates in Demo
            </Button>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {INVOICE_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => openDemoWithTemplate(tpl.id)}
                className="group text-left rounded-xl border border-border bg-card p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-primary/40"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-semibold text-foreground group-hover:text-primary transition-colors">
                    {tpl.name}
                  </span>
                  <Badge variant="secondary" className="text-[10px]">
                    {tpl.badge}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
                  {tpl.description}
                </p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-full border border-black/10" style={{ backgroundColor: tpl.colors.ink }} />
                    <span className="h-3 w-3 rounded-full border border-black/10" style={{ backgroundColor: tpl.colors.accent }} />
                    <span className="h-3 w-3 rounded-full border border-black/10" style={{ backgroundColor: tpl.colors.accentLight }} />
                  </div>
                  <span className="text-xs font-medium text-primary inline-flex items-center gap-1">
                    Preview
                    <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Workflow Section */}
      <section id="workflow" className="py-14 sm:py-20 bg-muted/40 border-t border-border/60">
        <div className="container mx-auto px-4 max-w-5xl">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-foreground mb-3">
              From Quote to Paid in 3 Steps
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground">
              Designed to get you from blank page to client-ready PDF in under a minute.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {workflowSteps.map((item) => (
              <div key={item.step} className="rounded-xl border border-border bg-card p-6 space-y-3">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary font-mono text-xs font-bold">
                  {item.step}
                </span>
                <h3 className="text-lg font-semibold text-foreground">{item.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-14 sm:py-20 bg-primary">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-primary-foreground mb-3 sm:mb-4">
            Ready to Streamline Your Billing?
          </h2>
          <p className="text-base sm:text-lg text-primary-foreground/85 mb-7 max-w-2xl mx-auto">
            Create your company profile, pick your template, and send your first invoice or quotation in seconds.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/free-invoice">
              <Button size="lg" variant="secondary" className="w-full sm:w-auto text-base px-8">
                Try 1 Free Invoice Now
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link to="/auth">
              <Button
                size="lg"
                variant="outline"
                className="w-full sm:w-auto text-base px-8 border-primary-foreground/30 text-primary-foreground bg-transparent hover:bg-primary-foreground/10 hover:text-primary-foreground"
              >
                Create Free Account
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 sm:py-10 bg-card border-t border-border">
        <div className="container mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary">
              <Receipt className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="font-semibold text-foreground">InvoPilot</span>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs sm:text-sm text-muted-foreground">
            <a href="#demo" className="hover:text-foreground">Demo</a>
            <a href="#features" className="hover:text-foreground">Features</a>
            <a href="#templates" className="hover:text-foreground">Templates</a>
            <Link to="/auth" className="hover:text-foreground">Sign In</Link>
          </div>
          <p className="text-xs text-muted-foreground text-center">
            © {new Date().getFullYear()} InvoPilot. All rights reserved.
          </p>
        </div>
      </footer>

      {/* Interactive Demo Modal */}
      <DemoModal
        open={demoOpen}
        onOpenChange={setDemoOpen}
        initialTemplateId={modalInitialTemplate}
      />
    </div>
  );
}
