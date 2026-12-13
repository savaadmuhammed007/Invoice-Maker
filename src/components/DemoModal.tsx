import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardList, Download, FileText, Palette } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { InvoicePreview } from './InvoicePreview';
import {
  INVOICE_TEMPLATES,
  TEMPLATE_COLOR_THEMES,
  type InvoiceTemplateId,
  type TemplateColorId,
} from '@/lib/invoiceTemplates';
import { downloadInvoicePdf } from '@/lib/generateInvoicePdf';
import type { DocumentType } from '@/lib/constants';
import type { Company } from '@/hooks/useCompany';
import { toast } from 'sonner';

interface DemoModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialTemplateId?: InvoiceTemplateId;
  initialColorThemeId?: TemplateColorId;
  initialDocType?: DocumentType;
}

const demoCompany: Company = {
  id: 'demo',
  user_id: 'demo',
  name: 'Acme Design Studio',
  email: 'hello@acmedesign.com',
  phone: '+1 (555) 123-4567',
  address: '123 Creative Avenue',
  city: 'San Francisco',
  postal_code: '94102',
  country: 'United States',
  tax_id: 'US-123456789',
  logo_url: null,
  default_currency: 'USD',
  default_tax_rate: 10,
  invoice_number_prefix: 'INV',
  invoice_number_start: 1,
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};

const demoItems = [
  { id: '1', description: 'Website Redesign & Design System', quantity: 1, unit_price: 2500, amount: 2500 },
  { id: '2', description: 'Brand Identity Package', quantity: 1, unit_price: 1500, amount: 1500 },
  { id: '3', description: 'SEO & Performance Audit', quantity: 5, unit_price: 200, amount: 1000 },
];

const demoSubtotal = 5000;
const demoTaxRate = 10;
const demoDiscountPercent = 5;
const demoDiscountAmount = 250;
const demoTaxAmount = 475;
const demoTotal = 5225;

export function DemoModal({
  open,
  onOpenChange,
  initialTemplateId = 'classic-indigo',
  initialColorThemeId = 'auto',
  initialDocType = 'invoice',
}: DemoModalProps) {
  const [docType, setDocType] = useState<DocumentType>(initialDocType);
  const [templateId, setTemplateId] = useState<InvoiceTemplateId>(initialTemplateId);
  const [colorThemeId, setColorThemeId] = useState<TemplateColorId>(initialColorThemeId);

  useEffect(() => {
    if (open) {
      setDocType(initialDocType);
      setTemplateId(initialTemplateId);
      setColorThemeId(initialColorThemeId);
    }
  }, [open, initialDocType, initialTemplateId, initialColorThemeId]);

  const issueDate = new Date().toISOString().split('T')[0];
  const dueDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const docNumber = docType === 'quotation' ? 'QUO-2026-DEMO' : 'INV-2026-DEMO';
  const notes =
    docType === 'quotation'
      ? 'Quotation valid for 30 days. Convert to an invoice with one click once approved.'
      : 'Thank you for your business! Payment is due within 30 days.';

  const handleDownloadDemoPdf = async () => {
    try {
      await downloadInvoicePdf(
        {
          company: demoCompany,
          documentType: docType,
          templateId,
          colorThemeId,
          invoiceNumber: docNumber,
          clientName: 'TechCorp Industries',
          clientEmail: 'billing@techcorp.com',
          clientAddress: '456 Innovation Blvd, Suite 200',
          clientPhone: '+1 (555) 987-6543',
          issueDate,
          dueDate,
          items: demoItems,
          subtotal: demoSubtotal,
          taxRate: demoTaxRate,
          taxAmount: demoTaxAmount,
          discountPercent: demoDiscountPercent,
          discountAmount: demoDiscountAmount,
          total: demoTotal,
          currency: 'USD',
          notes,
        },
        `${docNumber}.pdf`
      );
      toast.success('Sample PDF downloaded!');
    } catch {
      toast.error('Failed to generate sample PDF');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="text-lg sm:text-xl">
            Interactive Invoice &amp; Quotation Demo
          </DialogTitle>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Switch between Invoice &amp; Quotation, test all 6 layout templates and color palettes, or download a sample PDF.
          </p>
        </DialogHeader>

        {/* Controls */}
        <div className="mt-2 space-y-3 rounded-xl border border-border bg-muted/30 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg border border-border bg-background p-0.5">
              <Button
                type="button"
                size="sm"
                variant={docType === 'invoice' ? 'default' : 'ghost'}
                onClick={() => setDocType('invoice')}
                className="h-7 px-3 text-xs gap-1.5"
              >
                <FileText className="h-3.5 w-3.5" />
                Invoice
              </Button>
              <Button
                type="button"
                size="sm"
                variant={docType === 'quotation' ? 'default' : 'ghost'}
                onClick={() => setDocType('quotation')}
                className="h-7 px-3 text-xs gap-1.5"
              >
                <ClipboardList className="h-3.5 w-3.5" />
                Quotation
              </Button>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleDownloadDemoPdf}
              className="h-8 text-xs gap-1.5"
            >
              <Download className="h-3.5 w-3.5" />
              Download Sample PDF
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {INVOICE_TEMPLATES.map((tpl) => (
              <Button
                key={tpl.id}
                type="button"
                size="sm"
                variant={templateId === tpl.id ? 'default' : 'outline'}
                onClick={() => setTemplateId(tpl.id)}
                className="h-7 px-2.5 text-xs"
              >
                {tpl.name}
              </Button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-border/70">
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground mr-1">
              <Palette className="h-3.5 w-3.5 text-primary" />
              Color:
            </span>
            {TEMPLATE_COLOR_THEMES.map((theme) => (
              <button
                key={theme.id}
                type="button"
                onClick={() => setColorThemeId(theme.id)}
                title={theme.name}
                aria-label={`Color ${theme.name}`}
                className={`h-5 w-5 rounded-full border transition-transform ${
                  colorThemeId === theme.id
                    ? 'scale-110 ring-2 ring-primary ring-offset-2 ring-offset-background border-primary'
                    : 'border-black/20 hover:scale-105'
                }`}
                style={{ backgroundColor: theme.swatch }}
              />
            ))}
          </div>
        </div>

        <div className="mt-3 overflow-x-auto">
          <div className="min-w-[320px]">
            <InvoicePreview
              company={demoCompany}
              documentType={docType}
              templateId={templateId}
              colorThemeId={colorThemeId}
              invoiceNumber={docNumber}
              clientName="TechCorp Industries"
              clientEmail="billing@techcorp.com"
              clientAddress="456 Innovation Blvd, Suite 200"
              clientPhone="+1 (555) 987-6543"
              issueDate={issueDate}
              dueDate={dueDate}
              status="sent"
              items={demoItems}
              subtotal={demoSubtotal}
              taxRate={demoTaxRate}
              taxAmount={demoTaxAmount}
              discountPercent={demoDiscountPercent}
              discountAmount={demoDiscountAmount}
              total={demoTotal}
              currency="USD"
              notes={notes}
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 mt-4 pt-4 border-t border-border">
          <Link to="/auth" className="flex-1">
            <Button className="w-full" size="default">
              Create Your Own Invoice &amp; Quotes
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
          <Button
            variant="outline"
            size="default"
            onClick={() => onOpenChange(false)}
            className="w-full sm:w-auto"
          >
            Close Demo
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
