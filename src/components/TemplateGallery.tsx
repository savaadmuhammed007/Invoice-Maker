import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ClipboardList,
  Columns2,
  FileText,
  LayoutGrid,
  Palette,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { InvoicePreview } from '@/components/InvoicePreview';
import {
  INVOICE_TEMPLATES,
  TEMPLATE_COLOR_THEMES,
  getInvoiceTemplate,
  resolveTemplateColors,
  type InvoiceTemplate,
  type InvoiceTemplateId,
  type TemplateColorId,
  type TemplateLayout,
} from '@/lib/invoiceTemplates';
import type { Company } from '@/hooks/useCompany';
import type { DocumentType } from '@/lib/constants';

interface TemplateGalleryProps {
  selectedTemplateId: InvoiceTemplateId;
  onSelectTemplate: (templateId: InvoiceTemplateId) => void;
  selectedColorThemeId?: TemplateColorId;
  onSelectColorTheme?: (colorId: TemplateColorId) => void;
  company: Company | null;
  currency?: string;
}

const LAYOUT_FILTERS: Array<{ value: 'all' | TemplateLayout; label: string }> = [
  { value: 'all', label: 'All Styles' },
  { value: 'classic', label: 'Classic' },
  { value: 'minimal', label: 'Minimalist' },
  { value: 'rail', label: 'Left Rail' },
  { value: 'split-card', label: 'Split Card' },
  { value: 'ledger', label: 'Ledger' },
  { value: 'creative', label: 'Creative' },
];

const sampleItems = [
  { description: 'Brand Strategy & UI Design', quantity: 1, unit_price: 1800, amount: 1800 },
  { description: 'Frontend Development Sprint', quantity: 2, unit_price: 950, amount: 1900 },
  { description: 'QA & Launch Support', quantity: 1, unit_price: 450, amount: 450 },
];

/**
 * Scales the 800x1131 A4 InvoicePreview proportionally to fit any column width cleanly.
 */
function ScaledPreview({
  templateId,
  colorThemeId,
  documentType,
  company,
  currency,
}: {
  templateId: InvoiceTemplateId;
  colorThemeId: TemplateColorId;
  documentType: DocumentType;
  company: Company | null;
  currency: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.65);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      const width = el.clientWidth;
      if (width > 0) {
        setScale(Math.min(1, width / 800));
      }
    };

    updateScale();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateScale);
      observer.observe(el);
      return () => observer.disconnect();
    }
  }, []);

  const scaledHeight = Math.round(1131 * scale);

  return (
    <div ref={containerRef} className="w-full overflow-hidden">
      <div
        className="relative mx-auto"
        style={{
          width: `${Math.round(800 * scale)}px`,
          height: `${scaledHeight}px`,
        }}
      >
        <div
          className="origin-top-left"
          style={{
            width: '800px',
            transform: `scale(${scale})`,
          }}
        >
          <InvoicePreview
            company={company}
            documentType={documentType}
            templateId={templateId}
            colorThemeId={colorThemeId}
            invoiceNumber={documentType === 'quotation' ? 'QUO-0001' : 'INV-0001'}
            clientName="Northstar Studios"
            clientEmail="accounts@northstar.studio"
            clientAddress="742 Evergreen Terrace, Austin, TX"
            clientPhone="+1 (555) 234-5678"
            issueDate="2026-05-01"
            dueDate="2026-05-31"
            status="sent"
            items={sampleItems}
            subtotal={4150}
            taxRate={10}
            taxAmount={415}
            discountPercent={5}
            discountAmount={207.5}
            total={4357.5}
            currency={currency}
            notes={
              documentType === 'quotation'
                ? 'Quotation valid for 30 days. Let us know if you have any questions.'
                : 'Payment is due within 30 days. Thank you for your business!'
            }
          />
        </div>
      </div>
    </div>
  );
}

function CompactTemplateCard({
  template,
  colorThemeId,
  selected,
  onSelect,
}: {
  template: InvoiceTemplate;
  colorThemeId: TemplateColorId;
  selected: boolean;
  onSelect: () => void;
}) {
  const { layout } = template;
  const colors = resolveTemplateColors(template.id, colorThemeId);
  const isMinimal = layout === 'minimal';
  const isRail = layout === 'rail';
  const isSplitCard = layout === 'split-card';
  const isLedger = layout === 'ledger';
  const isCreative = layout === 'creative';

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        'group w-full text-left rounded-xl border bg-card p-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring flex gap-3 items-start',
        selected
          ? 'border-primary ring-2 ring-primary/20 shadow-sm bg-primary/[0.03]'
          : 'border-border hover:border-primary/40'
      )}
    >
      {/* Layout-accurate Miniature Thumbnail */}
      <div
        className="relative w-16 shrink-0 aspect-[1/1.3] rounded-md border border-border/80 bg-white overflow-hidden shadow-sm transition-transform duration-200 group-hover:scale-[1.03]"
        style={{
          borderLeftWidth: isRail ? '3.5px' : undefined,
          borderLeftColor: isRail ? colors.accent : undefined,
        }}
      >
        {isMinimal ? (
          <div className="p-1.5 space-y-1.5">
            <div className="flex justify-between items-end pb-1 border-b" style={{ borderColor: colors.rule }}>
              <div className="h-1.5 w-6 rounded-sm" style={{ backgroundColor: colors.ink }} />
              <div className="h-1 w-3 rounded-sm" style={{ backgroundColor: colors.accent }} />
            </div>
            <div className="grid grid-cols-3 gap-0.5 border p-0.5" style={{ borderColor: colors.rule }}>
              <div className="h-1 bg-zinc-200" />
              <div className="h-1 bg-zinc-200" />
              <div className="h-1 bg-zinc-200" />
            </div>
            <div className="space-y-1 pt-1">
              <div className="h-0.5 w-full" style={{ backgroundColor: colors.ink }} />
              <div className="h-0.5 w-full" style={{ backgroundColor: colors.rule }} />
              <div className="h-0.5 w-full" style={{ backgroundColor: colors.rule }} />
            </div>
            <div className="pt-1 flex justify-end">
              <div className="h-1 w-5 border-t" style={{ borderColor: colors.ink, backgroundColor: colors.accent }} />
            </div>
          </div>
        ) : isSplitCard ? (
          <div className="p-1.5 space-y-1.5">
            <div className="flex justify-between items-start gap-1">
              <div className="h-3 w-3 rounded-sm" style={{ backgroundColor: colors.accent }} />
              <div className="h-4 w-7 rounded-sm border p-0.5" style={{ backgroundColor: colors.accentLight, borderColor: colors.rule }} />
            </div>
            <div className="grid grid-cols-2 gap-1">
              <div className="h-3 rounded-sm border" style={{ backgroundColor: colors.surface, borderColor: colors.rule }} />
              <div className="h-3 rounded-sm border" style={{ backgroundColor: colors.surface, borderColor: colors.rule }} />
            </div>
            <div className="h-2 w-full rounded-sm" style={{ backgroundColor: colors.accentLight }} />
            <div className="h-1.5 w-5 rounded-sm ml-auto" style={{ backgroundColor: colors.accent }} />
          </div>
        ) : isLedger ? (
          <div>
            <div className="h-1 w-full" style={{ backgroundColor: colors.ink }} />
            <div className="p-1.5 space-y-1">
              <div className="flex justify-between items-start">
                <div className="h-1.5 w-5" style={{ backgroundColor: colors.ink }} />
                <div className="h-3 w-5 border" style={{ borderColor: colors.rule, backgroundColor: colors.surfaceAlt }} />
              </div>
              <div className="h-2 w-full border" style={{ borderColor: colors.rule, backgroundColor: colors.surface }} />
              <div className="border" style={{ borderColor: colors.rule }}>
                <div className="h-1.5 w-full" style={{ backgroundColor: colors.ink }} />
                <div className="h-1.5 w-full border-t" style={{ borderColor: colors.rule }} />
                <div className="h-1.5 w-full border-t" style={{ borderColor: colors.rule, backgroundColor: colors.surface }} />
              </div>
              <div className="grid grid-cols-2 gap-1 pt-0.5">
                <div className="h-2.5 border" style={{ borderColor: colors.rule }} />
                <div className="h-2.5" style={{ backgroundColor: colors.ink }} />
              </div>
            </div>
          </div>
        ) : isCreative ? (
          <div>
            <div className="px-1.5 py-2 flex items-center justify-between" style={{ backgroundColor: colors.accent }}>
              <div className="h-1.5 w-5 rounded-sm bg-white" />
              <div className="h-1.5 w-4 rounded-full bg-white" />
            </div>
            <div className="p-1.5 space-y-1.5">
              <div className="flex gap-1">
                <div className="h-1.5 w-5 rounded-full" style={{ backgroundColor: colors.accentLight }} />
                <div className="h-1.5 w-5 rounded-full" style={{ backgroundColor: colors.surfaceAlt }} />
              </div>
              <div className="grid grid-cols-2 gap-1">
                <div className="h-2.5 border-l-2 pl-0.5" style={{ borderColor: colors.accent }} />
                <div className="h-2.5 border-l-2 pl-0.5" style={{ borderColor: colors.ink }} />
              </div>
              <div className="h-1.5 w-full rounded-sm" style={{ backgroundColor: colors.accentLight }} />
              <div className="h-1.5 w-5 rounded-sm ml-auto" style={{ backgroundColor: colors.ink }} />
            </div>
          </div>
        ) : (
          /* Classic & Rail */
          <>
            <div
              className="px-1.5 py-1.5 flex items-center justify-between"
              style={{ backgroundColor: colors.ink }}
            >
              <div className="h-1 w-4 rounded-sm" style={{ backgroundColor: colors.white }} />
              <div className="h-1 w-3 rounded-sm" style={{ backgroundColor: colors.accent }} />
            </div>
            <div className="h-0.5 w-full" style={{ backgroundColor: colors.accent }} />
            <div className="p-1.5 space-y-1">
              {isRail ? (
                <div className="grid grid-cols-2 gap-1">
                  <div className="h-2.5 rounded-sm border" style={{ borderColor: colors.rule, backgroundColor: colors.surface }} />
                  <div className="h-2.5 rounded-sm border" style={{ borderColor: colors.rule, backgroundColor: colors.surface }} />
                </div>
              ) : (
                <div className="h-1 w-8 rounded-sm" style={{ backgroundColor: colors.inkFaint }} />
              )}
              <div
                className="h-1.5 w-full rounded-sm"
                style={{ backgroundColor: colors.accentLight }}
              />
              <div
                className="h-1 w-full rounded-sm"
                style={{ backgroundColor: colors.surfaceAlt }}
              />
              <div className="h-1 w-10 rounded-sm" style={{ backgroundColor: colors.surfaceAlt }} />
              <div
                className="h-1.5 w-5 rounded-sm ml-auto mt-1"
                style={{ backgroundColor: colors.accent }}
              />
            </div>
          </>
        )}
      </div>

      {/* Info */}
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-center justify-between gap-1.5">
          <span className="font-semibold text-sm text-foreground truncate">
            {template.name}
          </span>
          {selected ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-medium text-primary-foreground shrink-0">
              <Check className="h-2.5 w-2.5" />
              Active
            </span>
          ) : (
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 shrink-0">
              {template.badge}
            </Badge>
          )}
        </div>
        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
          {template.description}
        </p>
        <div className="flex items-center gap-1.5 pt-0.5">
          <span
            className="h-3 w-3 rounded-full border border-black/10"
            style={{ backgroundColor: colors.ink }}
            title="Primary ink"
          />
          <span
            className="h-3 w-3 rounded-full border border-black/10"
            style={{ backgroundColor: colors.accent }}
            title="Accent color"
          />
          <span
            className="h-3 w-3 rounded-full border border-black/10"
            style={{ backgroundColor: colors.accentLight }}
            title="Table tint"
          />
        </div>
      </div>
    </button>
  );
}

export function TemplateGallery({
  selectedTemplateId,
  onSelectTemplate,
  selectedColorThemeId = 'auto',
  onSelectColorTheme,
  company,
  currency = 'USD',
}: TemplateGalleryProps) {
  const [previewDocType, setPreviewDocType] = useState<DocumentType>('invoice');
  const [layoutFilter, setLayoutFilter] = useState<'all' | TemplateLayout>('all');
  const [compareMode, setCompareMode] = useState(false);
  const [compareRightId, setCompareRightId] = useState<InvoiceTemplateId>(() =>
    selectedTemplateId === 'minimal-light' ? 'emerald-rail' : 'minimal-light'
  );

  const filteredTemplates = INVOICE_TEMPLATES.filter(
    (t) => layoutFilter === 'all' || t.layout === layoutFilter
  );

  const activeTemplate = getInvoiceTemplate(selectedTemplateId);
  const rightTemplate = getInvoiceTemplate(compareRightId);

  return (
    <div className="space-y-5">
      {/* Studio Toolbar */}
      <Card>
        <CardContent className="p-4 space-y-3.5">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {!compareMode &&
                LAYOUT_FILTERS.map((f) => (
                  <Button
                    key={f.value}
                    type="button"
                    size="sm"
                    variant={layoutFilter === f.value ? 'default' : 'ghost'}
                    onClick={() => setLayoutFilter(f.value)}
                    className="h-8 px-3 text-xs"
                  >
                    {f.label}
                  </Button>
                ))}
              {compareMode && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Columns2 className="h-4 w-4 text-primary" />
                  <span>Compare any two templates side-by-side and activate your favorite.</span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Invoice vs Quotation toggle */}
              <div className="inline-flex rounded-lg border border-border bg-muted/40 p-0.5">
                <Button
                  type="button"
                  size="sm"
                  variant={previewDocType === 'invoice' ? 'secondary' : 'ghost'}
                  onClick={() => setPreviewDocType('invoice')}
                  className="h-7 px-2.5 text-xs gap-1.5"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Invoice
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={previewDocType === 'quotation' ? 'secondary' : 'ghost'}
                  onClick={() => setPreviewDocType('quotation')}
                  className="h-7 px-2.5 text-xs gap-1.5"
                >
                  <ClipboardList className="h-3.5 w-3.5" />
                  Quotation
                </Button>
              </div>

              {/* Compare toggle */}
              <Button
                type="button"
                size="sm"
                variant={compareMode ? 'default' : 'outline'}
                onClick={() => setCompareMode((prev) => !prev)}
                className="h-8 gap-1.5 text-xs"
              >
                {compareMode ? (
                  <>
                    <LayoutGrid className="h-3.5 w-3.5" />
                    Browse All
                  </>
                ) : (
                  <>
                    <Columns2 className="h-3.5 w-3.5" />
                    Compare Side-by-Side
                  </>
                )}
              </Button>
            </div>
          </div>

          {onSelectColorTheme && (
            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-border">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground mr-1">
                <Palette className="h-3.5 w-3.5 text-primary" />
                Color Theme:
              </span>
              {TEMPLATE_COLOR_THEMES.map((theme) => {
                const isSelected = selectedColorThemeId === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => onSelectColorTheme(theme.id)}
                    aria-pressed={isSelected}
                    title={theme.name}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-all',
                      isSelected
                        ? 'border-primary bg-primary/10 text-foreground ring-1 ring-primary/30'
                        : 'border-border bg-background text-muted-foreground hover:text-foreground hover:border-primary/40'
                    )}
                  >
                    <span
                      className="h-3 w-3 rounded-full border border-black/15 shrink-0 flex items-center justify-center"
                      style={{
                        backgroundColor:
                          theme.id === 'auto'
                            ? activeTemplate.colors.accent
                            : theme.swatch,
                      }}
                    >
                      {isSelected && <Check className="h-2 w-2 text-white" />}
                    </span>
                    <span>{theme.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {compareMode ? (
        /* Side-by-Side Comparison Mode */
        <div className="grid gap-6 md:grid-cols-2">
          {/* Left Pane (Active / Picked) */}
          <Card className="border-primary/30">
            <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Select
                  value={selectedTemplateId}
                  onValueChange={(v) => onSelectTemplate(v as InvoiceTemplateId)}
                >
                  <SelectTrigger className="w-[190px] h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {INVOICE_TEMPLATES.map((tpl) => (
                      <SelectItem key={tpl.id} value={tpl.id}>
                        {tpl.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Badge className="text-[10px]">Active</Badge>
              </div>
              <span className="text-xs text-muted-foreground">{activeTemplate.badge}</span>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="rounded-xl border border-border bg-muted/30 p-3">
                <ScaledPreview
                  templateId={selectedTemplateId}
                  colorThemeId={selectedColorThemeId}
                  documentType={previewDocType}
                  company={company}
                  currency={currency}
                />
              </div>
            </CardContent>
          </Card>

          {/* Right Pane (Challenger) */}
          <Card>
            <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Select
                  value={compareRightId}
                  onValueChange={(v) => setCompareRightId(v as InvoiceTemplateId)}
                >
                  <SelectTrigger className="w-[190px] h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {INVOICE_TEMPLATES.map((tpl) => (
                      <SelectItem key={tpl.id} value={tpl.id}>
                        {tpl.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <span className="text-xs text-muted-foreground hidden sm:inline">
                  {rightTemplate.badge}
                </span>
              </div>
              <Button
                type="button"
                size="sm"
                variant={compareRightId === selectedTemplateId ? 'secondary' : 'default'}
                disabled={compareRightId === selectedTemplateId}
                onClick={() => onSelectTemplate(compareRightId)}
                className="h-8 text-xs"
              >
                {compareRightId === selectedTemplateId ? 'Currently Active' : 'Use This Template'}
              </Button>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="rounded-xl border border-border bg-muted/30 p-3">
                <ScaledPreview
                  templateId={compareRightId}
                  colorThemeId={selectedColorThemeId}
                  documentType={previewDocType}
                  company={company}
                  currency={currency}
                />
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        /* Split Studio Mode: Cards Left + Sticky Scaled Preview Right */
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          <div className="lg:col-span-5 space-y-3">
            {filteredTemplates.map((template) => (
              <CompactTemplateCard
                key={template.id}
                template={template}
                colorThemeId={selectedColorThemeId}
                selected={selectedTemplateId === template.id}
                onSelect={() => onSelectTemplate(template.id)}
              />
            ))}
          </div>

          <Card className="lg:col-span-7 lg:sticky lg:top-20">
            <CardHeader className="pb-3 flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  {activeTemplate.name}
                </CardTitle>
                <CardDescription className="text-xs mt-0.5">
                  {activeTemplate.description}
                </CardDescription>
              </div>
              <Badge variant="default" className="shrink-0">
                Active Template
              </Badge>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="rounded-xl border border-border bg-muted/30 p-3 sm:p-4">
                <ScaledPreview
                  templateId={selectedTemplateId}
                  colorThemeId={selectedColorThemeId}
                  documentType={previewDocType}
                  company={company}
                  currency={currency}
                />
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
