import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { getCurrencySymbol, type DocumentType } from '@/lib/constants';
import {
  resolveTemplateColors,
  type InvoiceTemplateId,
  type TemplateColorId,
} from '@/lib/invoiceTemplates';
import type { Company } from '@/hooks/useCompany';
import type { InvoiceItem } from '@/hooks/useInvoices';

export interface DocumentEmailData {
  company: Company | null;
  documentType: DocumentType;
  templateId?: InvoiceTemplateId;
  colorThemeId?: TemplateColorId;
  documentNumber: string;
  clientName: string;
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
  message?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDateSafe(dateStr: string): string {
  if (!dateStr) return '';
  try {
    return format(new Date(dateStr), 'MMM dd, yyyy');
  } catch {
    return dateStr;
  }
}

export function buildDocumentEmailHtml(data: DocumentEmailData): string {
  const {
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
  } = data;

  const isQuotation = documentType === 'quotation';
  const docLabel = isQuotation ? 'Quotation' : 'Invoice';
  const dueLabel = isQuotation ? 'Valid Until' : 'Due Date';
  const sym = getCurrencySymbol(currency);
  const colors = resolveTemplateColors(templateId, colorThemeId);

  const validItems = items.filter((i) => i.description.trim());
  const itemRows = validItems
    .map(
      (item, idx) => `
      <tr style="background:${idx % 2 === 0 ? '#ffffff' : colors.surfaceAlt};border-bottom:1px solid ${colors.rule};">
        <td style="padding:10px 12px;color:${colors.inkMid};font-size:13px;">${escapeHtml(item.description)}</td>
        <td style="padding:10px 12px;color:${colors.inkSoft};font-size:13px;text-align:right;">${item.quantity}</td>
        <td style="padding:10px 12px;color:${colors.inkSoft};font-size:13px;text-align:right;">${escapeHtml(sym)}${Number(item.unit_price).toFixed(2)}</td>
        <td style="padding:10px 12px;color:${colors.ink};font-size:13px;font-weight:600;text-align:right;">${escapeHtml(sym)}${Number(item.amount).toFixed(2)}</td>
      </tr>`
    )
    .join('');

  const messageBlock = message?.trim()
    ? `<p style="margin:0 0 20px;color:${colors.inkMid};font-size:14px;line-height:1.6;white-space:pre-line;">${escapeHtml(message.trim())}</p>`
    : '';

  const discountRow =
    discountPercent > 0 || discountAmount > 0
      ? `<tr>
          <td style="padding:4px 0;color:${colors.inkSoft};font-size:13px;">${discountPercent > 0 ? `Discount (${discountPercent}%)` : 'Discount'}</td>
          <td style="padding:4px 0;color:${colors.danger};font-size:13px;text-align:right;">-${escapeHtml(sym)}${discountAmount.toFixed(2)}</td>
        </tr>`
      : '';

  const taxRow =
    taxRate > 0
      ? `<tr>
          <td style="padding:4px 0;color:${colors.inkSoft};font-size:13px;">Tax (${taxRate}%)</td>
          <td style="padding:4px 0;color:${colors.inkMid};font-size:13px;text-align:right;">${escapeHtml(sym)}${taxAmount.toFixed(2)}</td>
        </tr>`
      : '';

  const notesBlock = notes?.trim()
    ? `<div style="margin-top:20px;padding:12px 16px;background:${colors.surface};border:1px solid ${colors.rule};border-radius:6px;">
        <div style="font-size:11px;font-weight:700;letter-spacing:0.06em;color:${colors.accent};margin-bottom:4px;">NOTES</div>
        <div style="font-size:13px;color:${colors.inkSoft};line-height:1.5;white-space:pre-line;">${escapeHtml(notes.trim())}</div>
      </div>`
    : '';

  return `<!DOCTYPE html>
<html>
<body style="margin:0;padding:24px;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <div style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;border:1px solid ${colors.rule};">
    <div style="background:${colors.ink};padding:24px 28px;color:#ffffff;border-bottom:4px solid ${colors.accent};">
      <div style="font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:${colors.accentLight};margin-bottom:4px;">${docLabel}</div>
      <div style="font-size:22px;font-weight:700;">${escapeHtml(company?.name || 'InvoPilot')}</div>
      <div style="font-size:13px;color:#cbd5e1;margin-top:4px;">${escapeHtml(documentNumber)} · ${escapeHtml(sym)}${total.toFixed(2)}</div>
    </div>
    <div style="padding:24px 28px;">
      ${messageBlock}
      <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;padding:12px 16px;background:${colors.surface};border-radius:6px;margin-bottom:20px;border:1px solid ${colors.rule};">
        <div>
          <div style="font-size:11px;font-weight:700;color:${colors.inkSoft};text-transform:uppercase;">${isQuotation ? 'Quote For' : 'Bill To'}</div>
          <div style="font-size:14px;font-weight:600;color:${colors.ink};margin-top:2px;">${escapeHtml(clientName || 'Client')}</div>
        </div>
        <div>
          <div style="font-size:11px;font-weight:700;color:${colors.inkSoft};text-transform:uppercase;">Issue Date</div>
          <div style="font-size:13px;color:${colors.inkMid};margin-top:2px;">${escapeHtml(formatDateSafe(issueDate))}</div>
        </div>
        ${dueDate ? `<div>
          <div style="font-size:11px;font-weight:700;color:${colors.inkSoft};text-transform:uppercase;">${dueLabel}</div>
          <div style="font-size:13px;color:${colors.inkMid};margin-top:2px;">${escapeHtml(formatDateSafe(dueDate))}</div>
        </div>` : ''}
      </div>

      <table style="width:100%;border-collapse:collapse;border:1px solid ${colors.rule};">
        <thead>
          <tr style="background:${colors.accentLight};">
            <th style="padding:10px 12px;text-align:left;font-size:11px;color:${colors.accentDark};text-transform:uppercase;">Description</th>
            <th style="padding:10px 12px;text-align:right;font-size:11px;color:${colors.accentDark};text-transform:uppercase;">Qty</th>
            <th style="padding:10px 12px;text-align:right;font-size:11px;color:${colors.accentDark};text-transform:uppercase;">Price</th>
            <th style="padding:10px 12px;text-align:right;font-size:11px;color:${colors.accentDark};text-transform:uppercase;">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${itemRows}
        </tbody>
      </table>

      <table style="width:260px;margin:18px 0 0 auto;border-collapse:collapse;">
        <tr>
          <td style="padding:4px 0;color:${colors.inkSoft};font-size:13px;">Subtotal</td>
          <td style="padding:4px 0;color:${colors.inkMid};font-size:13px;text-align:right;">${escapeHtml(sym)}${subtotal.toFixed(2)}</td>
        </tr>
        ${discountRow}
        ${taxRow}
        <tr>
          <td style="padding:10px 0 0;border-top:2px solid ${colors.ink};font-size:15px;font-weight:700;color:${colors.ink};">Total</td>
          <td style="padding:10px 0 0;border-top:2px solid ${colors.ink};font-size:16px;font-weight:700;color:${colors.accent};text-align:right;">${escapeHtml(sym)}${total.toFixed(2)}</td>
        </tr>
      </table>

      ${notesBlock}
    </div>
    <div style="padding:14px 28px;background:${colors.surface};border-top:1px solid ${colors.rule};font-size:12px;color:${colors.inkFaint};">
      Sent via ${escapeHtml(company?.name || 'InvoPilot')}${company?.email ? ` · ${escapeHtml(company.email)}` : ''}
    </div>
  </div>
</body>
</html>`;
}

export function buildMailtoHref(params: {
  to: string;
  subject: string;
  message: string;
  data: DocumentEmailData;
}): string {
  const sym = getCurrencySymbol(params.data.currency);
  const docLabel = params.data.documentType === 'quotation' ? 'Quotation' : 'Invoice';
  const lines = [
    params.message.trim(),
    '',
    `${docLabel}: ${params.data.documentNumber}`,
    `Client: ${params.data.clientName}`,
    params.data.issueDate ? `Issue Date: ${formatDateSafe(params.data.issueDate)}` : '',
    params.data.dueDate
      ? `${params.data.documentType === 'quotation' ? 'Valid Until' : 'Due Date'}: ${formatDateSafe(params.data.dueDate)}`
      : '',
    `Total: ${sym}${params.data.total.toFixed(2)} (${params.data.currency})`,
  ].filter((l) => l !== '');

  return `mailto:${encodeURIComponent(params.to)}?subject=${encodeURIComponent(params.subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
}

export async function sendDocumentEmail(payload: {
  to: string;
  subject: string;
  replyTo?: string;
  data: DocumentEmailData;
}): Promise<{ id?: string }> {
  const html = buildDocumentEmailHtml(payload.data);
  const { data, error } = await supabase.functions.invoke('send-invoice-email', {
    body: {
      to: payload.to,
      subject: payload.subject,
      html,
      ...(payload.replyTo ? { replyTo: payload.replyTo } : {}),
    },
  });

  if (error) {
    throw new Error(error.message || 'Failed to send email');
  }
  if (data && typeof data === 'object' && 'error' in data && data.error) {
    throw new Error(String(data.error));
  }

  return (data as { id?: string }) || {};
}
