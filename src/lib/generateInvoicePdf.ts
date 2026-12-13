import jsPDF from 'jspdf';
import { format } from 'date-fns';
import { getCurrencySymbol, type DocumentType } from './constants';
import {
  getInvoiceTemplate,
  getStoredColorTheme,
  getStoredInvoiceTemplate,
  hexToRgb,
  resolveTemplateColors,
  type InvoiceTemplateId,
  type TemplateColorId,
  type TemplateLayout,
} from './invoiceTemplates';
import type { Company } from '@/hooks/useCompany';
import type { InvoiceItem } from '@/hooks/useInvoices';

export interface InvoicePdfData {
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

const DEFAULT_COLORS = {
  ink: [15, 17, 23] as [number, number, number],
  inkMid: [40, 44, 55] as [number, number, number],
  inkSoft: [100, 106, 120] as [number, number, number],
  inkFaint: [160, 165, 176] as [number, number, number],
  surface: [248, 248, 250] as [number, number, number],
  surfaceAlt: [242, 243, 246] as [number, number, number],
  accent: [99, 102, 241] as [number, number, number],
  accentDark: [67, 56, 202] as [number, number, number],
  accentLight: [238, 242, 255] as [number, number, number],
  success: [22, 163, 74] as [number, number, number],
  danger: [220, 38, 38] as [number, number, number],
  white: [255, 255, 255] as [number, number, number],
  rule: [226, 228, 233] as [number, number, number],
};

type PdfColors = typeof DEFAULT_COLORS;

function buildPdfColors(
  templateId?: InvoiceTemplateId,
  colorThemeId?: TemplateColorId,
  companyId?: string | null
): {
  colors: PdfColors;
  layout: TemplateLayout;
} {
  const resolvedTplId = templateId ?? getStoredInvoiceTemplate(companyId);
  const resolvedColorId = colorThemeId ?? getStoredColorTheme(companyId);
  const tpl = getInvoiceTemplate(resolvedTplId);
  const resolved = resolveTemplateColors(resolvedTplId, resolvedColorId);
  return {
    layout: tpl.layout,
    colors: {
      ink: hexToRgb(resolved.ink),
      inkMid: hexToRgb(resolved.inkMid),
      inkSoft: hexToRgb(resolved.inkSoft),
      inkFaint: hexToRgb(resolved.inkFaint),
      surface: hexToRgb(resolved.surface),
      surfaceAlt: hexToRgb(resolved.surfaceAlt),
      accent: hexToRgb(resolved.accent),
      accentDark: hexToRgb(resolved.accentDark),
      accentLight: hexToRgb(resolved.accentLight),
      success: [22, 163, 74],
      danger: hexToRgb(resolved.danger),
      white: hexToRgb(resolved.white),
      rule: hexToRgb(resolved.rule),
    },
  };
}

const FONT = {
  light: 'helvetica' as const,
  normal: 'helvetica' as const,
  bold: 'helvetica' as const,
};

function rgb(
  doc: jsPDF,
  color: [number, number, number],
  target: 'fill' | 'text' | 'draw' = 'text'
) {
  const [r, g, b] = color;
  if (target === 'fill') doc.setFillColor(r, g, b);
  if (target === 'text') doc.setTextColor(r, g, b);
  if (target === 'draw') doc.setDrawColor(r, g, b);
}

function rule(
  doc: jsPDF,
  x1: number,
  y: number,
  x2: number,
  weight = 0.3,
  ruleColor: [number, number, number] = DEFAULT_COLORS.rule
) {
  rgb(doc, ruleColor, 'draw');
  doc.setLineWidth(weight);
  doc.line(x1, y, x2, y);
}

function drawMoney(
  doc: jsPDF,
  sym: string,
  amount: number,
  x: number,
  y: number,
  align: 'right' | 'left' = 'right'
) {
  const full = sym + amount.toFixed(2);
  if (align === 'right') {
    doc.text(full, x, y, { align: 'right' });
  } else {
    doc.text(full, x, y);
  }
}

export async function downloadInvoicePdf(
  data: InvoicePdfData,
  filename: string
): Promise<void> {
  const {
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
  } = data;

  const { colors: COLORS, layout } = buildPdfColors(templateId, colorThemeId, company?.id);
  const isMinimal = layout === 'minimal';
  const isRail = layout === 'rail';
  const isSplitCard = layout === 'split-card';
  const isLedger = layout === 'ledger';
  const isCreative = layout === 'creative';

  const isQuotation = documentType === 'quotation';
  const docTitle = isQuotation ? 'QUOTATION' : 'INVOICE';
  const docFallback = isQuotation ? 'QUO-000' : 'INV-000';
  const resolvedDocNumber = invoiceNumber || docFallback;
  const secondDateLabel = isQuotation ? 'Valid until' : 'Due date';
  const clientBlockLabel = isQuotation ? 'QUOTE FOR' : 'BILL TO';

  const doc = new jsPDF({ unit: 'mm', format: 'a4' });

  const SYMBOL_MAP: Record<string, string> = {
    '₹': 'Rs.',
    '€': 'EUR ',
    '£': 'GBP ',
    '¥': 'JPY ',
    '₩': 'KRW ',
    '₦': 'NGN ',
    '₫': 'VND ',
    '฿': 'THB ',
    '₴': 'UAH ',
    '₺': 'TRY ',
    '₱': 'PHP ',
    kr: 'kr ',
  };
  const rawSym = getCurrencySymbol(currency);
  const sym =
    SYMBOL_MAP[rawSym] ??
    (rawSym.length === 1 && rawSym.charCodeAt(0) < 128 ? rawSym : currency + ' ');
  const PW = doc.internal.pageSize.getWidth(); // 210
  const PH = doc.internal.pageSize.getHeight(); // 297
  const M = 18;
  const W = PW - M * 2;
  let Y = 0;

  const formattedIssue = issueDate ? format(new Date(issueDate), 'MMM dd, yyyy') : '';
  const formattedDue = dueDate ? format(new Date(dueDate), 'MMM dd, yyyy') : '';

  const fromLines: string[] = [];
  if (company?.address) fromLines.push(company.address);
  const cityLine = [company?.city, company?.country, company?.postal_code]
    .filter(Boolean)
    .join(', ');
  if (cityLine) fromLines.push(cityLine);
  if (company?.tax_id) fromLines.push(`Tax ID: ${company.tax_id}`);

  const toLines: string[] = [];
  if (clientEmail) toLines.push(clientEmail);
  if (clientAddress) toLines.push(clientAddress);
  if (clientPhone) toLines.push(clientPhone);

  const drawAddressBlock = (
    labelText: string,
    name: string,
    lines: string[],
    x: number,
    yStart: number,
    maxLineW: number,
    labelColor = COLORS.accent
  ) => {
    doc.setFont(FONT.bold, 'bold');
    doc.setFontSize(7);
    rgb(doc, labelColor, 'text');
    doc.text(labelText, x, yStart);

    doc.setFont(FONT.bold, 'bold');
    doc.setFontSize(10.5);
    rgb(doc, COLORS.inkMid, 'text');
    doc.text(name, x, yStart + 6.5);

    doc.setFont(FONT.normal, 'normal');
    doc.setFontSize(8.5);
    rgb(doc, COLORS.inkSoft, 'text');
    lines.forEach((line, i) => {
      const wrapped = doc.splitTextToSize(line, maxLineW);
      doc.text(wrapped, x, yStart + 13 + i * 5);
    });
  };

  // ── 1. Header & Address Sections (by structural layout) ────────────────────
  if (isMinimal) {
    doc.setFont(FONT.bold, 'bold');
    doc.setFontSize(8);
    rgb(doc, COLORS.accent, 'text');
    doc.text(docTitle, M, 16);

    doc.setFont(FONT.bold, 'bold');
    doc.setFontSize(18);
    rgb(doc, COLORS.ink, 'text');
    doc.text(company?.name || 'Your Company', M, 25);

    doc.setFont(FONT.normal, 'normal');
    doc.setFontSize(8.5);
    rgb(doc, COLORS.inkSoft, 'text');
    const tagLine = [company?.email, company?.phone].filter(Boolean).join('  ·  ');
    if (tagLine) doc.text(tagLine, M, 31);

    doc.setFont(FONT.normal, 'normal');
    doc.setFontSize(7.5);
    rgb(doc, COLORS.inkFaint, 'text');
    doc.text('DOCUMENT NO.', PW - M, 18, { align: 'right' });
    doc.setFont(FONT.bold, 'bold');
    doc.setFontSize(13);
    rgb(doc, COLORS.ink, 'text');
    doc.text(resolvedDocNumber, PW - M, 26, { align: 'right' });

    Y = 36;
    rule(doc, M, Y, PW - M, 0.3, COLORS.rule);
    Y += 6;

    // 3-column hairline boxed metadata
    const BOX_H = 14;
    const cellW = W / 3;
    rgb(doc, COLORS.rule, 'draw');
    doc.setLineWidth(0.3);
    doc.rect(M, Y, W, BOX_H, 'S');
    doc.line(M + cellW, Y, M + cellW, Y + BOX_H);
    doc.line(M + cellW * 2, Y, M + cellW * 2, Y + BOX_H);

    const cells: Array<[string, string]> = [
      ['REFERENCE', resolvedDocNumber],
      ['ISSUE DATE', formattedIssue || '-'],
      [secondDateLabel.toUpperCase(), formattedDue || '-'],
    ];
    cells.forEach(([lbl, val], idx) => {
      const cx = M + idx * cellW + 4;
      doc.setFont(FONT.bold, 'bold');
      doc.setFontSize(6.5);
      rgb(doc, COLORS.inkFaint, 'text');
      doc.text(lbl, cx, Y + 5);
      doc.setFont(FONT.bold, 'bold');
      doc.setFontSize(9);
      rgb(doc, COLORS.inkMid, 'text');
      doc.text(val, cx, Y + 11);
    });

    Y += BOX_H + 8;
    drawAddressBlock('FROM', company?.name || '', fromLines, M, Y, W / 2 - 8, COLORS.inkFaint);
    drawAddressBlock(
      clientBlockLabel,
      clientName || 'Client',
      toLines,
      PW / 2 + 4,
      Y,
      W / 2 - 8,
      COLORS.inkFaint
    );
    Y += 34;
  } else if (isSplitCard) {
    // Left monogram badge + company info
    rgb(doc, COLORS.accent, 'fill');
    doc.roundedRect(M, 14, 12, 12, 2, 2, 'F');
    doc.setFont(FONT.bold, 'bold');
    doc.setFontSize(14);
    rgb(doc, COLORS.white, 'text');
    doc.text((company?.name || 'Y').charAt(0).toUpperCase(), M + 6, 22, {
      align: 'center',
    });

    doc.setFont(FONT.bold, 'bold');
    doc.setFontSize(15);
    rgb(doc, COLORS.ink, 'text');
    doc.text(company?.name || 'Your Company', M + 16, 20);

    doc.setFont(FONT.normal, 'normal');
    doc.setFontSize(8.5);
    rgb(doc, COLORS.inkSoft, 'text');
    const tagLine = [company?.email, company?.phone].filter(Boolean).join('  ·  ');
    if (tagLine) doc.text(tagLine, M + 16, 26);

    // Right tinted summary card
    const cardW = 68;
    const cardX = PW - M - cardW;
    rgb(doc, COLORS.accentLight, 'fill');
    rgb(doc, COLORS.rule, 'draw');
    doc.setLineWidth(0.3);
    doc.roundedRect(cardX, 12, cardW, 30, 2, 2, 'FD');

    doc.setFont(FONT.bold, 'bold');
    doc.setFontSize(10);
    rgb(doc, COLORS.accentDark, 'text');
    doc.text(docTitle, cardX + 4, 19);
    doc.setFontSize(8.5);
    rgb(doc, COLORS.ink, 'text');
    doc.text(resolvedDocNumber, cardX + cardW - 4, 19, { align: 'right' });

    doc.setFont(FONT.normal, 'normal');
    doc.setFontSize(7.5);
    rgb(doc, COLORS.inkSoft, 'text');
    if (formattedIssue) {
      doc.text('Issued:', cardX + 4, 25);
      rgb(doc, COLORS.inkMid, 'text');
      doc.text(formattedIssue, cardX + cardW - 4, 25, { align: 'right' });
    }
    if (formattedDue) {
      rgb(doc, COLORS.inkSoft, 'text');
      doc.text(`${secondDateLabel}:`, cardX + 4, 30);
      rgb(doc, COLORS.inkMid, 'text');
      doc.text(formattedDue, cardX + cardW - 4, 30, { align: 'right' });
    }
    rule(doc, cardX + 4, 33, cardX + cardW - 4, 0.25, COLORS.rule);
    doc.setFont(FONT.bold, 'bold');
    doc.setFontSize(9);
    rgb(doc, COLORS.accentDark, 'text');
    doc.text('Total:', cardX + 4, 39);
    doc.text(sym + total.toFixed(2), cardX + cardW - 4, 39, { align: 'right' });

    Y = 48;
    rule(doc, M, Y, PW - M, 0.3, COLORS.rule);
    Y += 6;

    // Two boxed address cards
    const boxW = W / 2 - 3;
    const boxH = 34;
    rgb(doc, COLORS.surface, 'fill');
    rgb(doc, COLORS.rule, 'draw');
    doc.roundedRect(M, Y, boxW, boxH, 1.5, 1.5, 'FD');
    doc.roundedRect(M + boxW + 6, Y, boxW, boxH, 1.5, 1.5, 'FD');
    drawAddressBlock('FROM', company?.name || '', fromLines, M + 4, Y + 6, boxW - 8);
    drawAddressBlock(
      clientBlockLabel,
      clientName || 'Client',
      toLines,
      M + boxW + 10,
      Y + 6,
      boxW - 8
    );
    Y += boxH + 8;
  } else if (isLedger) {
    // Top ink bar
    rgb(doc, COLORS.ink, 'fill');
    doc.rect(0, 0, PW, 3, 'F');

    doc.setFont(FONT.bold, 'bold');
    doc.setFontSize(16);
    rgb(doc, COLORS.ink, 'text');
    doc.text(company?.name || 'Your Company', M, 18);

    doc.setFont(FONT.normal, 'normal');
    doc.setFontSize(8);
    rgb(doc, COLORS.inkSoft, 'text');
    const ledgerFrom = [...fromLines, [company?.email, company?.phone].filter(Boolean).join(' · ')].filter(Boolean);
    ledgerFrom.slice(0, 3).forEach((ln, idx) => {
      doc.text(ln, M, 24 + idx * 4.5);
    });

    doc.setFont(FONT.bold, 'bold');
    doc.setFontSize(22);
    rgb(doc, COLORS.ink, 'text');
    doc.text(docTitle, PW - M, 19, { align: 'right' });

    // Metadata grid table top-right
    const metaW = 64;
    const metaX = PW - M - metaW;
    let metaY = 23;
    const metaRows: Array<[string, string]> = [['NO.', resolvedDocNumber]];
    if (formattedIssue) metaRows.push(['DATE', formattedIssue]);
    if (formattedDue) metaRows.push([secondDateLabel.toUpperCase(), formattedDue]);

    metaRows.forEach(([k, v]) => {
      rgb(doc, COLORS.surfaceAlt, 'fill');
      rgb(doc, COLORS.rule, 'draw');
      doc.rect(metaX, metaY, 24, 6, 'FD');
      doc.rect(metaX + 24, metaY, metaW - 24, 6, 'S');
      doc.setFont(FONT.bold, 'bold');
      doc.setFontSize(7);
      rgb(doc, COLORS.inkSoft, 'text');
      doc.text(k, metaX + 2, metaY + 4.2);
      rgb(doc, COLORS.ink, 'text');
      doc.text(v, metaX + metaW - 2, metaY + 4.2, { align: 'right' });
      metaY += 6;
    });

    Y = Math.max(44, metaY + 4);
    rule(doc, M, Y, PW - M, 0.7, COLORS.ink);
    Y += 6;

    // Full-width client box
    rgb(doc, COLORS.surface, 'fill');
    rgb(doc, COLORS.rule, 'draw');
    doc.setLineWidth(0.3);
    doc.rect(M, Y, W, 22, 'FD');
    doc.setFont(FONT.bold, 'bold');
    doc.setFontSize(7);
    rgb(doc, COLORS.accentDark, 'text');
    doc.text(clientBlockLabel, M + 4, Y + 5.5);
    doc.setFontSize(10.5);
    rgb(doc, COLORS.ink, 'text');
    doc.text(clientName || 'Client', M + 4, Y + 11.5);
    doc.setFont(FONT.normal, 'normal');
    doc.setFontSize(8.5);
    rgb(doc, COLORS.inkSoft, 'text');
    const clientLine = toLines.join('  ·  ');
    if (clientLine) doc.text(doc.splitTextToSize(clientLine, W - 8), M + 4, Y + 17);
    Y += 28;
  } else if (isCreative) {
    // Vibrant accent banner
    const HEADER_H = 40;
    rgb(doc, COLORS.accent, 'fill');
    doc.rect(0, 0, PW, HEADER_H, 'F');

    doc.setFont(FONT.bold, 'bold');
    doc.setFontSize(17);
    rgb(doc, COLORS.white, 'text');
    doc.text(company?.name || 'Your Company', M, 19);

    doc.setFont(FONT.normal, 'normal');
    doc.setFontSize(8.5);
    const tagLine = [company?.email, company?.phone].filter(Boolean).join('  ·  ');
    if (tagLine) doc.text(tagLine, M, 26);

    doc.setFont(FONT.bold, 'bold');
    doc.setFontSize(24);
    doc.text(docTitle, PW - M, 19, { align: 'right' });

    // White pill badge for doc number
    const pillW = Math.max(30, doc.getTextWidth(resolvedDocNumber) + 10);
    rgb(doc, COLORS.white, 'fill');
    doc.roundedRect(PW - M - pillW, 23, pillW, 7, 3.5, 3.5, 'F');
    doc.setFont(FONT.bold, 'bold');
    doc.setFontSize(8.5);
    rgb(doc, COLORS.accentDark, 'text');
    doc.text(resolvedDocNumber, PW - M - pillW / 2, 27.8, { align: 'center' });

    Y = HEADER_H + 7;

    // Pill date tags
    let pillX = M;
    if (formattedIssue) {
      const txt = `Issued: ${formattedIssue}`;
      const pw = doc.getTextWidth(txt) + 10;
      rgb(doc, COLORS.accentLight, 'fill');
      doc.roundedRect(pillX, Y, pw, 7, 3.5, 3.5, 'F');
      doc.setFont(FONT.bold, 'bold');
      doc.setFontSize(8);
      rgb(doc, COLORS.accentDark, 'text');
      doc.text(txt, pillX + 5, Y + 4.8);
      pillX += pw + 4;
    }
    if (formattedDue) {
      const txt = `${secondDateLabel}: ${formattedDue}`;
      const pw = doc.getTextWidth(txt) + 10;
      rgb(doc, COLORS.surfaceAlt, 'fill');
      doc.roundedRect(pillX, Y, pw, 7, 3.5, 3.5, 'F');
      doc.setFont(FONT.bold, 'bold');
      doc.setFontSize(8);
      rgb(doc, COLORS.inkMid, 'text');
      doc.text(txt, pillX + 5, Y + 4.8);
    }

    Y += 14;
    // Left-bordered callout blocks
    rgb(doc, COLORS.accent, 'fill');
    doc.rect(M, Y, 1.2, 28, 'F');
    drawAddressBlock('FROM', company?.name || '', fromLines, M + 4, Y + 2, W / 2 - 12);

    rgb(doc, COLORS.ink, 'fill');
    doc.rect(PW / 2 + 4, Y, 1.2, 28, 'F');
    drawAddressBlock(
      clientBlockLabel,
      clientName || 'Client',
      toLines,
      PW / 2 + 8,
      Y + 2,
      W / 2 - 12,
      COLORS.inkSoft
    );
    Y += 36;
  } else {
    // Classic & Rail header
    const HEADER_H = 44;
    rgb(doc, COLORS.ink, 'fill');
    doc.rect(0, 0, PW, HEADER_H, 'F');

    doc.setFont(FONT.bold, 'bold');
    doc.setFontSize(16);
    rgb(doc, COLORS.white, 'text');
    doc.text(company?.name || 'Your Company', M, 18);

    doc.setFont(FONT.normal, 'normal');
    doc.setFontSize(8.5);
    rgb(doc, COLORS.inkFaint, 'text');
    const tagLine = [company?.email, company?.phone].filter(Boolean).join('  ·  ');
    if (tagLine) doc.text(tagLine, M, 26);

    doc.setFont(FONT.bold, 'bold');
    doc.setFontSize(26);
    rgb(doc, COLORS.white, 'text');
    doc.text(docTitle, PW - M, 20, { align: 'right' });

    doc.setFont(FONT.normal, 'normal');
    doc.setFontSize(9);
    rgb(doc, COLORS.accent, 'text');
    doc.text(resolvedDocNumber, PW - M, 28, { align: 'right' });

    rgb(doc, COLORS.accent, 'fill');
    doc.rect(0, HEADER_H, PW, 1.5, 'F');
    Y = HEADER_H + 1.5;

    const META_H = 20;
    rgb(doc, COLORS.surface, 'fill');
    doc.rect(0, Y, PW, META_H, 'F');

    const metaFields: Array<[string, string]> = [];
    if (formattedIssue) metaFields.push(['Issue date', formattedIssue]);
    if (formattedDue) metaFields.push([secondDateLabel, formattedDue]);

    const colW = 60;
    metaFields.forEach(([label, value], i) => {
      const mx = M + i * (colW + 8);
      doc.setFont(FONT.normal, 'normal');
      doc.setFontSize(7.5);
      rgb(doc, COLORS.inkSoft, 'text');
      doc.text(label.toUpperCase(), mx, Y + 8);
      doc.setFont(FONT.bold, 'bold');
      doc.setFontSize(9.5);
      rgb(doc, COLORS.inkMid, 'text');
      doc.text(value, mx, Y + 15);
    });

    Y += META_H + 7.5;

    if (isRail) {
      const boxW = W / 2 - 3;
      const boxH = 34;
      rgb(doc, COLORS.surface, 'fill');
      rgb(doc, COLORS.rule, 'draw');
      doc.roundedRect(M, Y, boxW, boxH, 1.5, 1.5, 'FD');
      doc.roundedRect(M + boxW + 6, Y, boxW, boxH, 1.5, 1.5, 'FD');
      drawAddressBlock('FROM', company?.name || '', fromLines, M + 4, Y + 6, boxW - 8);
      drawAddressBlock(
        clientBlockLabel,
        clientName || 'Client',
        toLines,
        M + boxW + 10,
        Y + 6,
        boxW - 8
      );
      Y += boxH + 6;
    } else {
      drawAddressBlock('FROM', company?.name || '', fromLines, M, Y, W / 2 - 8);
      drawAddressBlock(
        clientBlockLabel,
        clientName || 'Client',
        toLines,
        PW / 2 + 4,
        Y,
        W / 2 - 8
      );
      Y += 38;
      rule(doc, M, Y, PW - M, 0.3, COLORS.rule);
      Y += 6;
    }
  }

  // ── 4. Items table ─────────────────────────────────────────────────────────
  const COL_AMOUNT = PW - M;
  const COL_PRICE = COL_AMOUNT - 32;
  const COL_QTY = COL_PRICE - 36;
  const COL_DESC = M + 3;
  const DESC_MAX_W = COL_QTY - M - 10;

  const TH_H = 9;
  if (isMinimal) {
    doc.setFont(FONT.bold, 'bold');
    doc.setFontSize(7.5);
    rgb(doc, COLORS.inkSoft, 'text');
    doc.text('DESCRIPTION', M, Y + 5.5);
    doc.text('QTY', COL_QTY, Y + 5.5, { align: 'right' });
    doc.text('UNIT PRICE', COL_PRICE, Y + 5.5, { align: 'right' });
    doc.text('AMOUNT', COL_AMOUNT, Y + 5.5, { align: 'right' });
    rule(doc, M, Y + TH_H, PW - M, 0.6, COLORS.ink);
  } else if (isLedger) {
    rgb(doc, COLORS.ink, 'fill');
    doc.rect(M, Y, W, TH_H, 'F');
    doc.setFont(FONT.bold, 'bold');
    doc.setFontSize(7.5);
    rgb(doc, COLORS.white, 'text');
    doc.text('DESCRIPTION', COL_DESC, Y + 6.2);
    doc.text('QTY', COL_QTY - 2, Y + 6.2, { align: 'right' });
    doc.text('UNIT PRICE', COL_PRICE - 2, Y + 6.2, { align: 'right' });
    doc.text('AMOUNT', COL_AMOUNT - 2, Y + 6.2, { align: 'right' });
  } else {
    rgb(doc, COLORS.accentLight, 'fill');
    doc.rect(M, Y, W, TH_H, 'F');
    doc.setFont(FONT.bold, 'bold');
    doc.setFontSize(7.5);
    rgb(doc, COLORS.accentDark, 'text');
    doc.text('DESCRIPTION', COL_DESC, Y + 6.2);
    doc.text('QTY', COL_QTY, Y + 6.2, { align: 'right' });
    doc.text('UNIT PRICE', COL_PRICE, Y + 6.2, { align: 'right' });
    doc.text('AMOUNT', COL_AMOUNT, Y + 6.2, { align: 'right' });
  }

  Y += TH_H;

  doc.setFont(FONT.normal, 'normal');
  items.forEach((item, idx) => {
    const isEven = idx % 2 === 0;
    const desc = item.description || '';
    const split = doc.splitTextToSize(desc, DESC_MAX_W);
    const rowH = Math.max(split.length * 5.5 + 5, 12);

    if (Y + rowH > PH - 20) {
      doc.addPage();
      Y = 20;
    }

    if (isLedger) {
      if (!isEven) {
        rgb(doc, COLORS.surface, 'fill');
        doc.rect(M, Y, W, rowH, 'F');
      }
      rgb(doc, COLORS.rule, 'draw');
      doc.setLineWidth(0.25);
      doc.rect(M, Y, W, rowH, 'S');
      doc.line(COL_QTY - 16, Y, COL_QTY - 16, Y + rowH);
      doc.line(COL_PRICE - 34, Y, COL_PRICE - 34, Y + rowH);
      doc.line(COL_AMOUNT - 32, Y, COL_AMOUNT - 32, Y + rowH);
    } else if (!isMinimal && isEven) {
      rgb(doc, COLORS.surfaceAlt, 'fill');
      doc.rect(M, Y, W, rowH, 'F');
    }

    doc.setFontSize(9);
    rgb(doc, isMinimal ? COLORS.ink : COLORS.inkMid, 'text');
    doc.text(split, isMinimal ? M : COL_DESC, Y + 6);

    doc.setFont(FONT.normal, 'normal');
    rgb(doc, COLORS.inkSoft, 'text');
    doc.text(String(item.quantity), isLedger ? COL_QTY - 2 : COL_QTY, Y + 6, { align: 'right' });

    drawMoney(doc, sym, Number(item.unit_price), isLedger ? COL_PRICE - 2 : COL_PRICE, Y + 6, 'right');

    doc.setFont(FONT.bold, 'bold');
    rgb(doc, isMinimal ? COLORS.ink : COLORS.inkMid, 'text');
    drawMoney(doc, sym, Number(item.amount), isLedger ? COL_AMOUNT - 2 : COL_AMOUNT, Y + 6, 'right');
    doc.setFont(FONT.normal, 'normal');

    if (isMinimal) {
      rule(doc, M, Y + rowH, PW - M, 0.2, COLORS.rule);
    }

    Y += rowH;
  });

  if (!isMinimal && !isLedger) {
    rule(doc, M, Y, PW - M, 0.5, COLORS.rule);
  }
  Y += 8;

  // ── 5. Summary & Notes ─────────────────────────────────────────────────────
  if (Y > PH - 55) {
    doc.addPage();
    Y = 20;
  }

  if (isLedger) {
    const startBottomY = Y;
    const boxW = 68;
    const boxX = PW - M - boxW;
    const notesW = W - boxW - 8;

    if (notes) {
      const splitNotes = doc.splitTextToSize(notes, notesW - 8);
      const notesH = Math.max(24, splitNotes.length * 4.8 + 12);
      rgb(doc, COLORS.surface, 'fill');
      rgb(doc, COLORS.rule, 'draw');
      doc.setLineWidth(0.3);
      doc.rect(M, startBottomY, notesW, notesH, 'FD');

      doc.setFont(FONT.bold, 'bold');
      doc.setFontSize(7.5);
      rgb(doc, COLORS.accentDark, 'text');
      doc.text('NOTES & INSTRUCTIONS', M + 4, startBottomY + 6);

      doc.setFont(FONT.normal, 'normal');
      doc.setFontSize(8);
      rgb(doc, COLORS.inkSoft, 'text');
      doc.text(splitNotes, M + 4, startBottomY + 12);
    }

    const ledgerSummaryRows: Array<{ label: string; value: string; danger?: boolean }> = [
      { label: 'Subtotal', value: sym + subtotal.toFixed(2) },
    ];
    if (discountPercent > 0 || discountAmount > 0) {
      ledgerSummaryRows.push({
        label: discountPercent > 0 ? `Discount (${discountPercent}%)` : 'Discount',
        value: '-' + sym + discountAmount.toFixed(2),
        danger: true,
      });
    }
    if (taxRate > 0) {
      ledgerSummaryRows.push({
        label: `Tax (${taxRate}%)`,
        value: sym + taxAmount.toFixed(2),
      });
    }

    let sy = startBottomY;
    ledgerSummaryRows.forEach((row) => {
      rgb(doc, COLORS.rule, 'draw');
      doc.rect(boxX, sy, boxW, 7.5, 'S');
      doc.setFont(FONT.normal, 'normal');
      doc.setFontSize(8.5);
      rgb(doc, COLORS.inkSoft, 'text');
      doc.text(row.label, boxX + 3, sy + 5.2);
      rgb(doc, row.danger ? COLORS.danger : COLORS.inkMid, 'text');
      doc.text(row.value, boxX + boxW - 3, sy + 5.2, { align: 'right' });
      sy += 7.5;
    });

    rgb(doc, COLORS.ink, 'fill');
    doc.rect(boxX, sy, boxW, 10, 'F');
    doc.setFont(FONT.bold, 'bold');
    doc.setFontSize(10);
    rgb(doc, COLORS.white, 'text');
    doc.text('Total', boxX + 3, sy + 6.5);
    rgb(doc, COLORS.accentLight, 'text');
    doc.text(sym + total.toFixed(2), boxX + boxW - 3, sy + 6.5, { align: 'right' });
  } else {
    const SUMM_X = COL_AMOUNT;
    const LABEL_X = SUMM_X - 52;

    const summaryRow = (
      label: string,
      amount: number,
      prefix = '',
      labelColor = COLORS.inkSoft,
      valueColor = COLORS.inkMid
    ) => {
      doc.setFont(FONT.normal, 'normal');
      doc.setFontSize(9);
      rgb(doc, labelColor, 'text');
      doc.text(label, LABEL_X, Y, { align: 'right' });
      rgb(doc, valueColor, 'text');
      doc.text(prefix + sym + amount.toFixed(2), SUMM_X, Y, { align: 'right' });
      Y += 7;
    };

    summaryRow('Subtotal', subtotal);

    if (discountPercent > 0 || discountAmount > 0) {
      const discountLabel = discountPercent > 0 ? `Discount (${discountPercent}%)` : 'Discount';
      summaryRow(discountLabel, discountAmount, '-', COLORS.inkSoft, COLORS.danger);
    }

    if (taxRate > 0) {
      summaryRow(`Tax (${taxRate}%)`, taxAmount);
    }

    Y += 2;

    if (isMinimal) {
      const boxW = 60;
      const boxX = SUMM_X - boxW;
      rule(doc, boxX, Y, SUMM_X, 0.7, COLORS.ink);
      doc.setFont(FONT.bold, 'bold');
      doc.setFontSize(11);
      rgb(doc, COLORS.ink, 'text');
      doc.text('TOTAL', boxX, Y + 7);
      rgb(doc, COLORS.accent, 'text');
      doc.text(sym + total.toFixed(2), SUMM_X, Y + 7, { align: 'right' });
      Y += 16;
    } else {
      const TOTAL_H = 10;
      rgb(doc, isCreative ? COLORS.ink : COLORS.accent, 'fill');
      const boxW = 60;
      const boxX = SUMM_X - boxW;
      doc.roundedRect(boxX, Y - 1, boxW, TOTAL_H, 2, 2, 'F');

      doc.setFont(FONT.bold, 'bold');
      doc.setFontSize(11);
      rgb(doc, COLORS.white, 'text');
      const baselineY = Y + 5.8;
      doc.text('Total', boxX + 4, baselineY);
      doc.text(sym + total.toFixed(2), SUMM_X - 4, baselineY, { align: 'right' });
      Y += TOTAL_H + 10;
    }

    if (notes) {
      const splitNotes = doc.splitTextToSize(notes, W);
      const notesH = splitNotes.length * 5 + 10;
      if (Y + notesH > PH - 20) {
        doc.addPage();
        Y = 20;
      }

      doc.setFont(FONT.bold, 'bold');
      doc.setFontSize(8);
      rgb(doc, COLORS.accent, 'text');
      doc.text('NOTES', M, Y);

      Y += 5;
      doc.setFont(FONT.normal, 'normal');
      doc.setFontSize(8.5);
      rgb(doc, COLORS.inkSoft, 'text');
      doc.text(splitNotes, M, Y);
    }
  }

  // ── 7. Footer strip & optional left rail (Draw on all pages) ──────────────
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    const FOOT_Y = PH - 14;
    rule(doc, 0, FOOT_Y - 2, PW, 0.3, COLORS.rule);
    rgb(doc, isMinimal ? COLORS.white : COLORS.surface, 'fill');
    doc.rect(0, FOOT_Y - 2, PW, 16, 'F');

    doc.setFont(FONT.normal, 'normal');
    doc.setFontSize(7.5);
    rgb(doc, COLORS.inkFaint, 'text');
    doc.text(
      isQuotation ? 'Thank you for considering our quotation.' : 'Thank you for your business.',
      M,
      FOOT_Y + 5
    );

    const pageStr = `Page ${i} of ${totalPages}`;
    doc.text(`${invoiceNumber || ''}   ·   ${pageStr}`, PW - M, FOOT_Y + 5, {
      align: 'right',
    });

    if (isRail) {
      rgb(doc, COLORS.accent, 'fill');
      doc.rect(0, 0, 4, PH, 'F');
    }
  }

  doc.save(filename);
}
