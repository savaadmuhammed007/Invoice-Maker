import { forwardRef } from 'react';
import { format } from 'date-fns';
import { getCurrencySymbol } from '@/lib/constants';
import {
  getInvoiceTemplate,
  getStoredColorTheme,
  getStoredInvoiceTemplate,
  resolveTemplateColors,
  type InvoiceTemplateId,
  type TemplateColorId,
  type TemplateLayout,
} from '@/lib/invoiceTemplates';
import type { Company } from '@/hooks/useCompany';
import type { InvoiceItem } from '@/hooks/useInvoices';
import type { DocumentStatus, DocumentType } from '@/lib/constants';

interface InvoicePreviewProps {
  company: Company | null;
  documentType?: DocumentType;
  templateId?: InvoiceTemplateId;
  colorThemeId?: TemplateColorId;
  invoiceNumber: string;
  clientName: string;
  clientEmail: string;
  clientAddress: string;
  clientPhone: string;
  issueDate: string;
  dueDate: string;
  status: DocumentStatus;
  items: InvoiceItem[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  discountPercent: number;
  discountAmount: number;
  total: number;
  currency: string;
  notes: string;
}

interface PageData {
  items: InvoiceItem[];
  showHeaders: boolean;
  showSummary: boolean;
  showNotes: boolean;
}

export const InvoicePreview = forwardRef<HTMLDivElement, InvoicePreviewProps>(
  (
    {
      company,
      documentType = 'invoice',
      templateId,
      colorThemeId,
      invoiceNumber,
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
      discountPercent,
      discountAmount,
      total,
      currency,
      notes,
    },
    ref
  ) => {
    const isQuotation = documentType === 'quotation';
    const docLabel = isQuotation ? 'QUOTATION' : 'INVOICE';
    const docPrefixFallback = isQuotation ? 'QUO-000' : 'INV-000';
    const secondDateLabel = isQuotation ? 'VALID UNTIL' : 'DUE DATE';
    const clientSectionLabel = isQuotation ? 'QUOTE FOR' : 'BILL TO';
    const currencySymbol = getCurrencySymbol(currency);

    const resolvedTemplateId = templateId ?? getStoredInvoiceTemplate(company?.id);
    const resolvedColorId = colorThemeId ?? getStoredColorTheme(company?.id);
    const activeTemplate = getInvoiceTemplate(resolvedTemplateId);
    const colors = resolveTemplateColors(resolvedTemplateId, resolvedColorId);
    const layout: TemplateLayout = activeTemplate.layout;

    const isRail = layout === 'rail';
    const isMinimal = layout === 'minimal';
    const isSplitCard = layout === 'split-card';
    const isLedger = layout === 'ledger';
    const isCreative = layout === 'creative';

    const paginate = (): PageData[] => {
      const pages: PageData[] = [];
      const PAGE_HEIGHT = 1131;
      const FOOTER_HEIGHT = 130;
      const PAGE_1_HEADER_HEIGHT = isSplitCard || isMinimal ? 520 : 580;
      const SUBSEQUENT_PAGE_HEADER_HEIGHT = 140;
      const SUMMARY_HEIGHT = isLedger ? 210 : 180;

      const getNotesHeight = (notesText: string) => {
        if (!notesText) return 0;
        const lines = notesText.split('\n').length;
        return 40 + lines * 18;
      };
      const notesHeight = getNotesHeight(notes);

      const getItemHeight = (item: InvoiceItem) => {
        const desc = item.description || '';
        const lines = Math.max(1, Math.ceil(desc.length / 50));
        return 32 + lines * 18;
      };

      if (items.length === 0) {
        return [{ items: [], showHeaders: true, showSummary: true, showNotes: notesHeight > 0 }];
      }

      let currentPageItems: InvoiceItem[] = [];
      let currentHeight = PAGE_1_HEADER_HEIGHT;
      let isFirstPage = true;

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const itemHeight = getItemHeight(item);
        const isLastItem = i === items.length - 1;
        const maxAllowedHeight = PAGE_HEIGHT - FOOTER_HEIGHT;

        if (currentHeight + itemHeight > maxAllowedHeight) {
          pages.push({
            items: currentPageItems,
            showHeaders: isFirstPage,
            showSummary: false,
            showNotes: false,
          });

          currentPageItems = [item];
          currentHeight = SUBSEQUENT_PAGE_HEADER_HEIGHT + itemHeight;
          isFirstPage = false;
        } else {
          currentPageItems.push(item);
          currentHeight += itemHeight;
        }

        if (isLastItem) {
          const summaryFits = currentHeight + SUMMARY_HEIGHT <= maxAllowedHeight;
          if (summaryFits) {
            currentHeight += SUMMARY_HEIGHT;
            const notesFits =
              isLedger || currentHeight + notesHeight <= maxAllowedHeight;
            pages.push({
              items: currentPageItems,
              showHeaders: isFirstPage,
              showSummary: true,
              showNotes: notesFits && notesHeight > 0,
            });
            if (!notesFits && notesHeight > 0) {
              pages.push({ items: [], showHeaders: false, showSummary: false, showNotes: true });
            }
          } else {
            pages.push({
              items: currentPageItems,
              showHeaders: isFirstPage,
              showSummary: false,
              showNotes: false,
            });
            pages.push({
              items: [],
              showHeaders: false,
              showSummary: true,
              showNotes: notesHeight > 0,
            });
          }
        }
      }

      return pages;
    };

    const pages = paginate();
    const formattedIssue = issueDate ? format(new Date(issueDate), 'MMM dd, yyyy') : '';
    const formattedDue = dueDate ? format(new Date(dueDate), 'MMM dd, yyyy') : '';
    const resolvedDocNumber = invoiceNumber || docPrefixFallback;

    const renderFirstPageHeader = () => {
      if (isMinimal) {
        return (
          <>
            <div className="px-[8%] pt-[7%] pb-[4%] flex justify-between items-end border-b" style={{ borderColor: colors.rule }}>
              <div>
                <p className="text-[10px] font-bold tracking-[0.2em] uppercase mb-2" style={{ color: colors.accent }}>
                  {docLabel}
                </p>
                <h1 className="font-bold text-[26px] leading-tight tracking-tight" style={{ color: colors.ink }}>
                  {company?.name || 'Your Company'}
                </h1>
                <div className="text-[12px] flex flex-wrap gap-x-4 mt-1" style={{ color: colors.inkSoft }}>
                  {company?.email && <span>{company.email}</span>}
                  {company?.phone && <span>{company.phone}</span>}
                </div>
              </div>
              <div className="text-right">
                <p className="text-[11px] uppercase tracking-widest mb-1" style={{ color: colors.inkFaint }}>
                  Document No.
                </p>
                <p className="text-[18px] font-bold font-mono" style={{ color: colors.ink }}>
                  {resolvedDocNumber}
                </p>
              </div>
            </div>

            {/* 3-column hairline boxed metadata */}
            <div className="px-[8%] pt-[4%]">
              <div className="grid grid-cols-3 border rounded-sm divide-x" style={{ borderColor: colors.rule }}>
                <div className="px-4 py-3" style={{ borderColor: colors.rule }}>
                  <span className="block text-[10px] font-semibold tracking-wider uppercase mb-0.5" style={{ color: colors.inkFaint }}>
                    Reference
                  </span>
                  <span className="text-[13px] font-semibold" style={{ color: colors.inkMid }}>
                    {resolvedDocNumber}
                  </span>
                </div>
                <div className="px-4 py-3" style={{ borderColor: colors.rule }}>
                  <span className="block text-[10px] font-semibold tracking-wider uppercase mb-0.5" style={{ color: colors.inkFaint }}>
                    Issue Date
                  </span>
                  <span className="text-[13px] font-semibold" style={{ color: colors.inkMid }}>
                    {formattedIssue || '-'}
                  </span>
                </div>
                <div className="px-4 py-3" style={{ borderColor: colors.rule }}>
                  <span className="block text-[10px] font-semibold tracking-wider uppercase mb-0.5" style={{ color: colors.inkFaint }}>
                    {secondDateLabel}
                  </span>
                  <span className="text-[13px] font-semibold" style={{ color: colors.inkMid }}>
                    {formattedDue || '-'}
                  </span>
                </div>
              </div>
            </div>

            <div className="px-[8%] py-[5%] flex flex-col sm:flex-row gap-x-12 gap-y-6">
              <div className="flex-1">
                <label className="block text-[10px] font-bold tracking-widest uppercase mb-2" style={{ color: colors.inkFaint }}>
                  FROM
                </label>
                <div className="text-[14px] font-bold mb-1" style={{ color: colors.ink }}>
                  {company?.name || 'Your Company'}
                </div>
                <div className="text-[12px] space-y-0.5" style={{ color: colors.inkSoft }}>
                  {company?.address && <p>{company.address}</p>}
                  {(company?.city || company?.country) && (
                    <p>{[company.city, company.country, company.postal_code].filter(Boolean).join(', ')}</p>
                  )}
                  {company?.tax_id && <p>Tax ID: {company.tax_id}</p>}
                </div>
              </div>
              <div className="flex-1">
                <label className="block text-[10px] font-bold tracking-widest uppercase mb-2" style={{ color: colors.inkFaint }}>
                  {clientSectionLabel}
                </label>
                <div className="text-[14px] font-bold mb-1" style={{ color: colors.ink }}>
                  {clientName || 'Client Name'}
                </div>
                <div className="text-[12px] space-y-0.5" style={{ color: colors.inkSoft }}>
                  {clientEmail && <p>{clientEmail}</p>}
                  {clientAddress && <p>{clientAddress}</p>}
                  {clientPhone && <p>{clientPhone}</p>}
                </div>
              </div>
            </div>
          </>
        );
      }

      if (isSplitCard) {
        return (
          <>
            <div className="px-[8%] pt-[6%] pb-[5%] flex justify-between items-start gap-6 border-b" style={{ borderColor: colors.rule }}>
              <div className="flex items-start gap-4">
                <div
                  className="h-12 w-12 rounded-lg flex items-center justify-center text-white font-bold text-[20px] shrink-0"
                  style={{ backgroundColor: colors.accent }}
                >
                  {(company?.name || 'Y').charAt(0).toUpperCase()}
                </div>
                <div>
                  <h1 className="font-bold text-[22px] leading-tight mb-1" style={{ color: colors.ink }}>
                    {company?.name || 'Your Company'}
                  </h1>
                  <div className="text-[12px] space-y-0.5" style={{ color: colors.inkSoft }}>
                    {company?.email && <p>{company.email}</p>}
                    {company?.phone && <p>{company.phone}</p>}
                    {company?.tax_id && <p>Tax ID: {company.tax_id}</p>}
                  </div>
                </div>
              </div>

              {/* Right Header Summary Card */}
              <div
                className="min-w-[235px] rounded-lg border p-4"
                style={{ backgroundColor: colors.accentLight, borderColor: colors.rule }}
              >
                <div className="flex items-baseline justify-between gap-3 mb-2">
                  <span className="text-[13px] font-extrabold tracking-wider" style={{ color: colors.accentDark }}>
                    {docLabel}
                  </span>
                  <span className="text-[12px] font-bold font-mono" style={{ color: colors.ink }}>
                    {resolvedDocNumber}
                  </span>
                </div>
                <div className="space-y-1 text-[11px]" style={{ color: colors.inkMid }}>
                  {formattedIssue && (
                    <div className="flex justify-between">
                      <span style={{ color: colors.inkSoft }}>Issued:</span>
                      <span className="font-semibold">{formattedIssue}</span>
                    </div>
                  )}
                  {formattedDue && (
                    <div className="flex justify-between">
                      <span style={{ color: colors.inkSoft }}>{isQuotation ? 'Valid Until:' : 'Due:'}</span>
                      <span className="font-semibold">{formattedDue}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-1.5 mt-1.5 border-t font-bold text-[13px]" style={{ borderColor: colors.rule }}>
                    <span>Total:</span>
                    <span style={{ color: colors.accentDark }}>
                      {currencySymbol}{total.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-[8%] py-[5%] grid grid-cols-2 gap-6">
              <div className="rounded-md border p-4" style={{ backgroundColor: colors.surface, borderColor: colors.rule }}>
                <label className="block text-[10px] font-bold tracking-wider mb-1.5" style={{ color: colors.accent }}>
                  FROM
                </label>
                <div className="text-[14px] font-bold mb-1" style={{ color: colors.ink }}>
                  {company?.name || 'Your Company'}
                </div>
                <div className="text-[12px] space-y-0.5" style={{ color: colors.inkSoft }}>
                  {company?.address && <p>{company.address}</p>}
                  {(company?.city || company?.country) && (
                    <p>{[company.city, company.country, company.postal_code].filter(Boolean).join(', ')}</p>
                  )}
                </div>
              </div>
              <div className="rounded-md border p-4" style={{ backgroundColor: colors.surface, borderColor: colors.rule }}>
                <label className="block text-[10px] font-bold tracking-wider mb-1.5" style={{ color: colors.accent }}>
                  {clientSectionLabel}
                </label>
                <div className="text-[14px] font-bold mb-1" style={{ color: colors.ink }}>
                  {clientName || 'Client Name'}
                </div>
                <div className="text-[12px] space-y-0.5" style={{ color: colors.inkSoft }}>
                  {clientEmail && <p>{clientEmail}</p>}
                  {clientAddress && <p>{clientAddress}</p>}
                  {clientPhone && <p>{clientPhone}</p>}
                </div>
              </div>
            </div>
          </>
        );
      }

      if (isLedger) {
        return (
          <>
            <div className="h-[8px] w-full" style={{ backgroundColor: colors.ink }} />
            <div className="px-[8%] pt-[5%] pb-[4%] flex justify-between items-start gap-6 border-b-2" style={{ borderColor: colors.ink }}>
              <div>
                <h1 className="font-bold text-[22px] tracking-tight mb-1" style={{ color: colors.ink }}>
                  {company?.name || 'Your Company'}
                </h1>
                <div className="text-[11px] space-y-0.5" style={{ color: colors.inkSoft }}>
                  {company?.address && <p>{company.address}</p>}
                  {(company?.city || company?.country) && (
                    <p>{[company.city, company.country, company.postal_code].filter(Boolean).join(', ')}</p>
                  )}
                  {(company?.email || company?.phone) && (
                    <p>{[company.email, company.phone].filter(Boolean).join(' · ')}</p>
                  )}
                  {company?.tax_id && <p>Tax ID: {company.tax_id}</p>}
                </div>
              </div>

              <div className="text-right">
                <h2 className="font-extrabold text-[28px] tracking-wider leading-none mb-3" style={{ color: colors.ink }}>
                  {docLabel}
                </h2>
                <table className="ml-auto border-collapse text-[11px]" style={{ borderColor: colors.rule }}>
                  <tbody>
                    <tr>
                      <td className="border px-3 py-1 font-bold text-left" style={{ borderColor: colors.rule, backgroundColor: colors.surfaceAlt, color: colors.inkSoft }}>
                        NO.
                      </td>
                      <td className="border px-3 py-1 font-bold text-right" style={{ borderColor: colors.rule, color: colors.ink }}>
                        {resolvedDocNumber}
                      </td>
                    </tr>
                    {formattedIssue && (
                      <tr>
                        <td className="border px-3 py-1 font-bold text-left" style={{ borderColor: colors.rule, backgroundColor: colors.surfaceAlt, color: colors.inkSoft }}>
                          DATE
                        </td>
                        <td className="border px-3 py-1 text-right" style={{ borderColor: colors.rule, color: colors.inkMid }}>
                          {formattedIssue}
                        </td>
                      </tr>
                    )}
                    {formattedDue && (
                      <tr>
                        <td className="border px-3 py-1 font-bold text-left" style={{ borderColor: colors.rule, backgroundColor: colors.surfaceAlt, color: colors.inkSoft }}>
                          {secondDateLabel}
                        </td>
                        <td className="border px-3 py-1 text-right" style={{ borderColor: colors.rule, color: colors.inkMid }}>
                          {formattedDue}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="px-[8%] py-[4%]">
              <div className="border p-4" style={{ borderColor: colors.rule, backgroundColor: colors.surface }}>
                <label className="block text-[10px] font-bold tracking-widest uppercase mb-1" style={{ color: colors.accentDark }}>
                  {clientSectionLabel}
                </label>
                <div className="text-[14px] font-bold" style={{ color: colors.ink }}>
                  {clientName || 'Client Name'}
                </div>
                <div className="text-[12px] flex flex-wrap gap-x-6 gap-y-1 mt-1" style={{ color: colors.inkSoft }}>
                  {clientEmail && <span>{clientEmail}</span>}
                  {clientPhone && <span>{clientPhone}</span>}
                  {clientAddress && <span>{clientAddress}</span>}
                </div>
              </div>
            </div>
          </>
        );
      }

      if (isCreative) {
        return (
          <>
            <div
              className="px-[8%] pt-[6%] pb-[5%] flex justify-between items-center"
              style={{ backgroundColor: colors.accent }}
            >
              <div>
                <h1 className="font-extrabold text-[24px] leading-tight text-white mb-1">
                  {company?.name || 'Your Company'}
                </h1>
                <div className="text-[12px] text-white/80 flex flex-wrap gap-x-4">
                  {company?.email && <span>{company.email}</span>}
                  {company?.phone && <span>{company.phone}</span>}
                </div>
              </div>
              <div className="text-right">
                <h2 className="font-extrabold text-[32px] leading-none text-white mb-2">
                  {docLabel}
                </h2>
                <span
                  className="inline-block rounded-full bg-white px-3.5 py-1 text-[12px] font-bold tracking-wide"
                  style={{ color: colors.accentDark }}
                >
                  {resolvedDocNumber}
                </span>
              </div>
            </div>

            {/* Pill-shaped date chips */}
            {(formattedIssue || formattedDue) && (
              <div className="px-[8%] pt-[4%] flex flex-wrap gap-3">
                {formattedIssue && (
                  <div
                    className="rounded-full px-4 py-1.5 text-[11px] font-semibold flex items-center gap-2"
                    style={{ backgroundColor: colors.accentLight, color: colors.accentDark }}
                  >
                    <span className="uppercase opacity-75">Issued:</span>
                    <span>{formattedIssue}</span>
                  </div>
                )}
                {formattedDue && (
                  <div
                    className="rounded-full px-4 py-1.5 text-[11px] font-semibold flex items-center gap-2"
                    style={{ backgroundColor: colors.surfaceAlt, color: colors.inkMid }}
                  >
                    <span className="uppercase opacity-75">{secondDateLabel}:</span>
                    <span>{formattedDue}</span>
                  </div>
                )}
              </div>
            )}

            {/* Left-bordered callout blocks */}
            <div className="px-[8%] py-[5%] grid grid-cols-2 gap-8">
              <div className="border-l-4 pl-4" style={{ borderColor: colors.accent }}>
                <label className="block text-[10px] font-bold tracking-wider mb-1.5" style={{ color: colors.accent }}>
                  FROM
                </label>
                <div className="text-[15px] font-bold mb-1" style={{ color: colors.ink }}>
                  {company?.name || 'Your Company'}
                </div>
                <div className="text-[12px] space-y-0.5" style={{ color: colors.inkSoft }}>
                  {company?.address && <p>{company.address}</p>}
                  {(company?.city || company?.country) && (
                    <p>{[company.city, company.country, company.postal_code].filter(Boolean).join(', ')}</p>
                  )}
                  {company?.tax_id && <p>Tax ID: {company.tax_id}</p>}
                </div>
              </div>
              <div className="border-l-4 pl-4" style={{ borderColor: colors.ink }}>
                <label className="block text-[10px] font-bold tracking-wider mb-1.5" style={{ color: colors.inkSoft }}>
                  {clientSectionLabel}
                </label>
                <div className="text-[15px] font-bold mb-1" style={{ color: colors.ink }}>
                  {clientName || 'Client Name'}
                </div>
                <div className="text-[12px] space-y-0.5" style={{ color: colors.inkSoft }}>
                  {clientEmail && <p>{clientEmail}</p>}
                  {clientAddress && <p>{clientAddress}</p>}
                  {clientPhone && <p>{clientPhone}</p>}
                </div>
              </div>
            </div>
          </>
        );
      }

      // Default 'classic' and 'rail' headers
      return (
        <>
          <div
            className="px-[8%] pt-[6%] pb-[5%] flex justify-between items-start relative"
            style={{ backgroundColor: colors.ink }}
          >
            <div>
              <h1 className="font-bold text-[24px] mb-2 leading-tight" style={{ color: colors.white }}>
                {company?.name || 'Your Company'}
              </h1>
              <div className="text-[12px] flex flex-wrap gap-x-4 gap-y-1" style={{ color: colors.inkFaint }}>
                {company?.email && <span>{company.email}</span>}
                {company?.phone && <span>{company.phone}</span>}
              </div>
            </div>

            <div className="text-right">
              <h2 className="font-bold text-[36px] leading-none mb-2" style={{ color: colors.white }}>
                {docLabel}
              </h2>
              <p className="text-[13px] font-medium tracking-wide" style={{ color: colors.accent }}>
                {resolvedDocNumber}
              </p>
            </div>
          </div>
          <div className="h-[6px] w-full" style={{ backgroundColor: colors.accent }} />

          <div
            className="px-[8%] py-[4%] flex gap-x-12 flex-wrap gap-y-4"
            style={{ backgroundColor: colors.surface }}
          >
            {issueDate && (
              <div className="min-w-[120px]">
                <label className="block text-[10px] font-bold tracking-wider mb-1" style={{ color: colors.inkSoft }}>
                  ISSUE DATE
                </label>
                <div className="text-[14px] font-bold" style={{ color: colors.inkMid }}>
                  {formattedIssue}
                </div>
              </div>
            )}
            {dueDate && (
              <div className="min-w-[120px]">
                <label className="block text-[10px] font-bold tracking-wider mb-1" style={{ color: colors.inkSoft }}>
                  {secondDateLabel}
                </label>
                <div className="text-[14px] font-bold" style={{ color: colors.inkMid }}>
                  {formattedDue}
                </div>
              </div>
            )}
          </div>

          {isRail ? (
            <div className="px-[8%] py-[5%] grid grid-cols-2 gap-6">
              <div className="rounded-md border p-4" style={{ borderColor: colors.rule, backgroundColor: colors.surface }}>
                <label className="block text-[10px] font-bold tracking-wider mb-2" style={{ color: colors.accent }}>
                  FROM
                </label>
                <div className="text-[15px] font-bold mb-1.5" style={{ color: colors.inkMid }}>
                  {company?.name || 'Your Company'}
                </div>
                <div className="text-[12px] space-y-1" style={{ color: colors.inkSoft }}>
                  {company?.address && <p>{company.address}</p>}
                  {(company?.city || company?.country) && (
                    <p>{[company.city, company.country, company.postal_code].filter(Boolean).join(', ')}</p>
                  )}
                  {company?.tax_id && (
                    <p className="mt-2 pt-2 border-t" style={{ borderColor: colors.rule }}>
                      Tax ID: {company.tax_id}
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-md border p-4" style={{ borderColor: colors.rule, backgroundColor: colors.surface }}>
                <label className="block text-[10px] font-bold tracking-wider mb-2" style={{ color: colors.accent }}>
                  {clientSectionLabel}
                </label>
                <div className="text-[15px] font-bold mb-1.5" style={{ color: colors.inkMid }}>
                  {clientName || 'Client Name'}
                </div>
                <div className="text-[12px] space-y-1" style={{ color: colors.inkSoft }}>
                  {clientEmail && <p>{clientEmail}</p>}
                  {clientAddress && <p>{clientAddress}</p>}
                  {clientPhone && <p>{clientPhone}</p>}
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="px-[8%] py-[6%] flex flex-col sm:flex-row gap-x-12 gap-y-8">
                <div className="flex-1">
                  <label className="block text-[10px] font-bold tracking-wider mb-2" style={{ color: colors.accent }}>
                    FROM
                  </label>
                  <div className="text-[15px] font-bold mb-2" style={{ color: colors.inkMid }}>
                    {company?.name || 'Your Company'}
                  </div>
                  <div className="text-[12px] space-y-1" style={{ color: colors.inkSoft }}>
                    {company?.address && <p>{company.address}</p>}
                    {(company?.city || company?.country) && (
                      <p>{[company.city, company.country, company.postal_code].filter(Boolean).join(', ')}</p>
                    )}
                    {company?.tax_id && (
                      <p className="mt-2 pt-2 border-t" style={{ borderColor: colors.rule }}>
                        Tax ID: {company.tax_id}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex-1">
                  <label className="block text-[10px] font-bold tracking-wider mb-2" style={{ color: colors.accent }}>
                    {clientSectionLabel}
                  </label>
                  <div className="text-[15px] font-bold mb-2" style={{ color: colors.inkMid }}>
                    {clientName || 'Client Name'}
                  </div>
                  <div className="text-[12px] space-y-1" style={{ color: colors.inkSoft }}>
                    {clientEmail && <p>{clientEmail}</p>}
                    {clientAddress && <p>{clientAddress}</p>}
                    {clientPhone && <p>{clientPhone}</p>}
                  </div>
                </div>
              </div>

              <div className="px-[8%]">
                <div className="h-[1px] w-full" style={{ backgroundColor: colors.rule }} />
              </div>
            </>
          )}
        </>
      );
    };

    const renderItemsTable = (pageItems: InvoiceItem[], showHeaders: boolean) => {
      if (pageItems.length === 0) return null;

      if (isMinimal) {
        return (
          <div className={`px-[8%] ${showHeaders ? 'py-[3%]' : 'pt-[6%] pb-4'}`}>
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b-2" style={{ borderColor: colors.ink }}>
                  {['DESCRIPTION', 'QTY', 'UNIT PRICE', 'AMOUNT'].map((header, idx) => (
                    <th
                      key={header}
                      className={`py-3 px-2 text-[10px] font-bold tracking-widest ${
                        idx === 0 ? 'text-left' : 'text-right'
                      } ${idx === 1 ? 'w-20' : idx > 1 ? 'w-32' : ''}`}
                      style={{ color: colors.inkSoft }}
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pageItems.map((item, idx) => (
                  <tr
                    key={idx}
                    className="border-b"
                    style={{ borderColor: colors.rule }}
                  >
                    <td className="py-3.5 px-2 text-[13px] align-top" style={{ color: colors.ink }}>
                      {item.description || '-'}
                    </td>
                    <td className="py-3.5 px-2 text-[13px] text-right align-top" style={{ color: colors.inkSoft }}>
                      {item.quantity}
                    </td>
                    <td className="py-3.5 px-2 text-[13px] text-right align-top" style={{ color: colors.inkSoft }}>
                      {currencySymbol}{Number(item.unit_price).toFixed(2)}
                    </td>
                    <td className="py-3.5 px-2 text-[13px] font-semibold text-right align-top" style={{ color: colors.ink }}>
                      {currencySymbol}{Number(item.amount).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }

      if (isLedger) {
        return (
          <div className={`px-[8%] ${showHeaders ? 'pb-[4%]' : 'pt-[6%] pb-4'}`}>
            <table className="w-full border-collapse border" style={{ borderColor: colors.rule }}>
              <thead>
                <tr style={{ backgroundColor: colors.ink, color: colors.white }}>
                  {['DESCRIPTION', 'QTY', 'UNIT PRICE', 'AMOUNT'].map((header, idx) => (
                    <th
                      key={header}
                      className={`py-3 px-3 text-[10px] font-bold tracking-wider border ${
                        idx === 0 ? 'text-left' : 'text-right'
                      } ${idx === 1 ? 'w-20' : idx > 1 ? 'w-32' : ''}`}
                      style={{ borderColor: colors.inkMid }}
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pageItems.map((item, idx) => (
                  <tr
                    key={idx}
                    style={{
                      backgroundColor: idx % 2 === 0 ? colors.white : colors.surface,
                    }}
                  >
                    <td className="py-3 px-3 text-[13px] align-top border" style={{ color: colors.inkMid, borderColor: colors.rule }}>
                      {item.description || '-'}
                    </td>
                    <td className="py-3 px-3 text-[13px] text-right align-top border" style={{ color: colors.inkSoft, borderColor: colors.rule }}>
                      {item.quantity}
                    </td>
                    <td className="py-3 px-3 text-[13px] text-right align-top border" style={{ color: colors.inkSoft, borderColor: colors.rule }}>
                      {currencySymbol}{Number(item.unit_price).toFixed(2)}
                    </td>
                    <td className="py-3 px-3 text-[13px] font-bold text-right align-top border" style={{ color: colors.ink, borderColor: colors.rule }}>
                      {currencySymbol}{Number(item.amount).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }

      return (
        <div className={`px-[8%] ${showHeaders ? 'py-[5%]' : 'pt-[6%] pb-4'}`}>
          <div className="overflow-hidden rounded-sm border" style={{ borderColor: colors.rule }}>
            <table className="w-full border-collapse">
              <thead>
                <tr style={{ backgroundColor: colors.accentLight }}>
                  {['DESCRIPTION', 'QTY', 'UNIT PRICE', 'AMOUNT'].map((header, idx) => (
                    <th
                      key={header}
                      className={`py-4 px-4 text-[11px] font-bold tracking-wider ${
                        idx === 0 ? 'text-left' : 'text-right'
                      } ${idx === 1 ? 'w-20' : idx > 1 ? 'w-32' : ''}`}
                      style={{ color: colors.accentDark }}
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pageItems.map((item, idx) => (
                  <tr
                    key={idx}
                    style={{
                      backgroundColor: idx % 2 === 0 ? colors.white : colors.surfaceAlt,
                      borderTop: idx === 0 ? undefined : `1px solid ${colors.rule}`,
                    }}
                  >
                    <td className="py-4 px-4 text-[13px] align-top" style={{ color: colors.inkMid }}>
                      {item.description || '-'}
                    </td>
                    <td className="py-4 px-4 text-[13px] text-right align-top" style={{ color: colors.inkSoft }}>
                      {item.quantity}
                    </td>
                    <td className="py-4 px-4 text-[13px] text-right align-top" style={{ color: colors.inkSoft }}>
                      {currencySymbol}
                      {Number(item.unit_price).toFixed(2)}
                    </td>
                    <td className="py-4 px-4 text-[13px] font-bold text-right align-top" style={{ color: colors.inkMid }}>
                      {currencySymbol}
                      {Number(item.amount).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    };

    const renderSummaryAndNotes = (showSummary: boolean, showNotes: boolean) => {
      if (isLedger && (showSummary || (showNotes && notes))) {
        return (
          <div className="px-[8%] pb-[4%] flex flex-col sm:flex-row gap-6 items-start justify-between">
            <div className="flex-1 w-full">
              {showNotes && notes && (
                <div className="border p-4" style={{ borderColor: colors.rule, backgroundColor: colors.surface }}>
                  <label className="block text-[10px] font-bold tracking-wider mb-1.5" style={{ color: colors.accentDark }}>
                    NOTES &amp; INSTRUCTIONS
                  </label>
                  <div className="text-[12px] leading-relaxed whitespace-pre-wrap" style={{ color: colors.inkSoft }}>
                    {notes}
                  </div>
                </div>
              )}
            </div>
            {showSummary && (
              <div className="w-full sm:w-[300px] border" style={{ borderColor: colors.rule }}>
                <div className="flex justify-between px-4 py-2.5 border-b text-[12px]" style={{ borderColor: colors.rule }}>
                  <span style={{ color: colors.inkSoft }}>Subtotal</span>
                  <span className="font-medium" style={{ color: colors.inkMid }}>
                    {currencySymbol}{subtotal.toFixed(2)}
                  </span>
                </div>
                {(discountPercent > 0 || discountAmount > 0) && (
                  <div className="flex justify-between px-4 py-2.5 border-b text-[12px]" style={{ borderColor: colors.rule }}>
                    <span style={{ color: colors.inkSoft }}>
                      {discountPercent > 0 ? `Discount (${discountPercent}%)` : 'Discount'}
                    </span>
                    <span className="font-medium" style={{ color: colors.danger }}>
                      -{currencySymbol}{discountAmount.toFixed(2)}
                    </span>
                  </div>
                )}
                {taxRate > 0 && (
                  <div className="flex justify-between px-4 py-2.5 border-b text-[12px]" style={{ borderColor: colors.rule }}>
                    <span style={{ color: colors.inkSoft }}>Tax ({taxRate}%)</span>
                    <span className="font-medium" style={{ color: colors.inkMid }}>
                      {currencySymbol}{taxAmount.toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-center px-4 py-3 font-bold" style={{ backgroundColor: colors.ink, color: colors.white }}>
                  <span className="text-[14px]">Total</span>
                  <span className="text-[18px]" style={{ color: colors.accentLight }}>
                    {currencySymbol}{total.toFixed(2)}
                  </span>
                </div>
              </div>
            )}
          </div>
        );
      }

      return (
        <>
          {showSummary && (
            <div className="px-[8%] pb-[4%] flex justify-end">
              <div className="w-full max-w-[320px] space-y-3">
                <div className="flex justify-between items-center px-4">
                  <span className="text-[13px]" style={{ color: colors.inkSoft }}>Subtotal</span>
                  <span className="text-[13px] font-medium" style={{ color: colors.inkMid }}>
                    {currencySymbol}{subtotal.toFixed(2)}
                  </span>
                </div>

                {(discountPercent > 0 || discountAmount > 0) && (
                  <div className="flex justify-between items-center px-4">
                    <span className="text-[13px]" style={{ color: colors.inkSoft }}>
                      {discountPercent > 0 ? `Discount (${discountPercent}%)` : 'Discount'}
                    </span>
                    <span className="text-[13px] font-medium" style={{ color: colors.danger }}>
                      -{currencySymbol}{discountAmount.toFixed(2)}
                    </span>
                  </div>
                )}

                {taxRate > 0 && (
                  <div className="flex justify-between items-center px-4">
                    <span className="text-[13px]" style={{ color: colors.inkSoft }}>Tax ({taxRate}%)</span>
                    <span className="text-[13px] font-medium" style={{ color: colors.inkMid }}>
                      {currencySymbol}{taxAmount.toFixed(2)}
                    </span>
                  </div>
                )}

                {isMinimal ? (
                  <div
                    className="mt-4 pt-3 px-4 border-t-2 flex justify-between items-center"
                    style={{ borderColor: colors.ink }}
                  >
                    <span className="text-[14px] font-bold uppercase tracking-wider" style={{ color: colors.ink }}>
                      Total
                    </span>
                    <span className="text-[20px] font-extrabold" style={{ color: colors.accent }}>
                      {currencySymbol}{total.toFixed(2)}
                    </span>
                  </div>
                ) : (
                  <div
                    className="mt-4 rounded-md px-6 py-4 flex justify-between items-center shadow-lg"
                    style={{ backgroundColor: isCreative ? colors.ink : colors.accent }}
                  >
                    <span className="text-white text-[16px] font-bold">Total</span>
                    <span className="text-white text-[20px] font-extrabold">
                      {currencySymbol}{total.toFixed(2)}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {showNotes && notes && (
            <div className="px-[8%] py-[4%] border-t" style={{ borderColor: colors.rule, backgroundColor: isMinimal ? colors.white : colors.surface }}>
              <label className="block text-[11px] font-bold tracking-wider mb-2" style={{ color: colors.accent }}>
                NOTES &amp; INSTRUCTIONS
              </label>
              <div className="text-[13px] leading-relaxed whitespace-pre-wrap max-w-2xl" style={{ color: colors.inkSoft }}>
                {notes}
              </div>
            </div>
          )}
        </>
      );
    };

    return (
      <div
        ref={ref}
        className="w-full overflow-x-auto lg:overflow-x-visible pb-8 invoice-preview-wrapper flex flex-col gap-6 items-center"
      >
        {pages.map((page, pageIdx) => (
          <div
            key={pageIdx}
            data-layout={layout}
            className="invoice-preview bg-white shadow-2xl overflow-hidden text-[#0F1117] font-sans transition-all duration-300 relative print:my-0"
            style={{
              width: '100%',
              maxWidth: '800px',
              height: '1131px',
              fontSize: '12px',
              lineHeight: '1.4',
              position: 'relative',
              aspectRatio: '1 / 1.414',
              color: colors.ink,
              borderLeft: isRail ? `14px solid ${colors.accent}` : undefined,
            }}
          >
            {page.showHeaders && renderFirstPageHeader()}

            {!page.showHeaders && (
              <div
                className="px-[8%] py-3 flex justify-between items-center relative border-b"
                style={{
                  backgroundColor: isMinimal || isSplitCard ? colors.surface : isCreative ? colors.accent : colors.ink,
                  color: isMinimal || isSplitCard ? colors.ink : colors.white,
                  borderBottomColor: colors.rule,
                }}
              >
                <span className="font-bold text-[12px]">{company?.name || 'Your Company'}</span>
                <span
                  className="text-[11px] font-medium tracking-wide"
                  style={{ color: isCreative ? colors.white : colors.accent }}
                >
                  {isQuotation ? 'Quotation' : 'Invoice'} {resolvedDocNumber} - Page {pageIdx + 1} of {pages.length}
                </span>
              </div>
            )}

            {renderItemsTable(page.items, page.showHeaders)}
            {renderSummaryAndNotes(page.showSummary, page.showNotes)}

            <div className="absolute bottom-0 left-0 w-full">
              <div className="h-[1px] w-full" style={{ backgroundColor: colors.rule }} />
              <div className="px-[8%] py-[4%] flex justify-between items-center" style={{ backgroundColor: isMinimal ? colors.white : colors.surface }}>
                <p className="text-[11px] font-medium italic" style={{ color: colors.inkFaint }}>
                  {isQuotation ? 'Thank you for considering our quotation.' : 'Thank you for your business.'}
                </p>
                <div className="flex items-center gap-4">
                  <span className="text-[10px]" style={{ color: colors.inkFaint }}>
                    Page {pageIdx + 1} of {pages.length}
                  </span>
                  <span className="h-4 w-[1px]" style={{ backgroundColor: colors.rule }} />
                  <p className="text-[11px] font-bold tracking-widest" style={{ color: colors.inkFaint }}>
                    {invoiceNumber || ''}
                  </p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }
);

InvoicePreview.displayName = 'InvoicePreview';
