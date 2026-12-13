import { useEffect, useState } from 'react';
import { ExternalLink, Loader2, Mail, Send } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { getCurrencySymbol, type DocumentType } from '@/lib/constants';
import {
  buildMailtoHref,
  sendDocumentEmail,
  type DocumentEmailData,
} from '@/lib/sendDocumentEmail';
import type { InvoiceTemplateId, TemplateColorId } from '@/lib/invoiceTemplates';
import type { Company } from '@/hooks/useCompany';
import type { InvoiceItem } from '@/hooks/useInvoices';
import { toast } from 'sonner';

interface SendEmailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  company: Company | null;
  documentType: DocumentType;
  templateId?: InvoiceTemplateId;
  colorThemeId?: TemplateColorId;
  documentNumber: string;
  clientName: string;
  clientEmail: string;
  issueDate: string;
  dueDate: string;
  items: InvoiceItem[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  discountPercent: number;
  discountAmount: number;
  total: number;
  currency: string;
  notes: string;
  onSentSuccess?: () => Promise<void> | void;
}

export function SendEmailDialog({
  open,
  onOpenChange,
  company,
  documentType,
  templateId,
  colorThemeId,
  documentNumber,
  clientName,
  clientEmail,
  issueDate,
  dueDate,
  items,
  subtotal,
  taxRate,
  taxAmount,
  discountPercent,
  discountAmount,
  total,
  currency,
  notes,
  onSentSuccess,
}: SendEmailDialogProps) {
  const isQuotation = documentType === 'quotation';
  const docLabel = isQuotation ? 'Quotation' : 'Invoice';
  const sym = getCurrencySymbol(currency);

  const [to, setTo] = useState(clientEmail);
  const [replyTo, setReplyTo] = useState(company?.email || '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      const senderName = company?.name || 'InvoPilot';
      setTo(clientEmail || '');
      setReplyTo(company?.email || '');
      setSubject(`${docLabel} ${documentNumber} from ${senderName}`);
      setMessage(
        `Hi ${clientName || 'there'},\n\nPlease find your ${docLabel.toLowerCase()} ${documentNumber} (${sym}${total.toFixed(2)}) below. Let us know if you have any questions.`
      );
      setSendError(null);
    }
  }, [open, clientEmail, clientName, company?.email, company?.name, docLabel, documentNumber, sym, total]);

  const emailData: DocumentEmailData = {
    company,
    documentType,
    templateId,
    colorThemeId,
    documentNumber,
    clientName,
    issueDate,
    dueDate,
    items,
    subtotal,
    taxRate,
    taxAmount,
    discountPercent,
    discountAmount,
    total,
    currency,
    notes,
    message,
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!to.trim() || !to.includes('@')) {
      toast.error('Please enter a valid recipient email address');
      return;
    }
    if (!subject.trim()) {
      toast.error('Please enter an email subject');
      return;
    }

    setSending(true);
    setSendError(null);
    try {
      await sendDocumentEmail({
        to: to.trim(),
        subject: subject.trim(),
        replyTo: replyTo.trim() || undefined,
        data: emailData,
      });
      await onSentSuccess?.();
      toast.success(`${docLabel} emailed to ${to.trim()}!`);
      onOpenChange(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to send email';
      setSendError(msg);
      toast.error(msg);
    } finally {
      setSending(false);
    }
  };

  const mailtoHref = buildMailtoHref({
    to: to.trim(),
    subject: subject.trim() || `${docLabel} ${documentNumber}`,
    message,
    data: emailData,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-primary" />
            Send {docLabel} by Email
          </DialogTitle>
          <DialogDescription>
            Send a styled {docLabel.toLowerCase()} summary directly to your client.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSend} className="space-y-4">
          <div className="rounded-lg border border-border bg-muted/40 px-3.5 py-2.5 flex items-center justify-between text-xs">
            <div className="min-w-0">
              <span className="font-semibold text-foreground">{documentNumber}</span>
              <span className="text-muted-foreground"> · {clientName || 'Client'}</span>
            </div>
            <span className="font-semibold text-foreground tabular-nums shrink-0">
              {sym}{total.toFixed(2)}
            </span>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email-to">Recipient Email *</Label>
            <Input
              id="email-to"
              type="email"
              placeholder="client@example.com"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="email-reply-to">Reply-To Email</Label>
              <Input
                id="email-reply-to"
                type="email"
                placeholder="you@company.com"
                value={replyTo}
                onChange={(e) => setReplyTo(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email-subject">Subject *</Label>
              <Input
                id="email-subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email-message">Message</Label>
            <Textarea
              id="email-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={4}
            />
          </div>

          {sendError && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive space-y-1">
              <p className="font-medium">{sendError}</p>
              <p className="text-muted-foreground">
                If email delivery is not configured on Supabase yet, you can still send using your default mail app below.
              </p>
            </div>
          )}

          <DialogFooter className="gap-2 sm:justify-between pt-2">
            <a href={mailtoHref} target="_blank" rel="noreferrer">
              <Button type="button" variant="outline" size="sm" className="w-full sm:w-auto gap-1.5">
                <ExternalLink className="h-3.5 w-3.5" />
                Open in Mail App
              </Button>
            </a>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => onOpenChange(false)}
                disabled={sending}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={sending}>
                {sending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    Send Email
                  </>
                )}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
