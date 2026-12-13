import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TemplateGallery } from '@/components/TemplateGallery';
import { InvoicePreview } from '@/components/InvoicePreview';
import {
  INVOICE_TEMPLATES,
  getInvoiceTemplate,
  getStoredColorTheme,
  getStoredInvoiceTemplate,
  hexToRgb,
  resolveTemplateColors,
  setStoredColorTheme,
  setStoredInvoiceTemplate,
} from '@/lib/invoiceTemplates';

beforeAll(() => {
  global.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

const sampleCompany = {
  id: 'comp-1',
  user_id: 'user-1',
  name: 'Northstar Labs',
  email: 'hello@northstar.test',
  phone: null,
  address: null,
  city: null,
  country: null,
  postal_code: null,
  tax_id: null,
  logo_url: null,
  default_currency: 'USD',
  default_tax_rate: 0,
  invoice_number_prefix: 'INV',
  invoice_number_start: 1,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

describe('invoiceTemplates helpers', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('resolves templates by id and falls back to classic-indigo', () => {
    expect(getInvoiceTemplate('emerald-rail').name).toBe('Sidebar Rail');
    expect(getInvoiceTemplate('minimal-light').layout).toBe('minimal');
    expect(getInvoiceTemplate('executive-noir').layout).toBe('ledger');
    expect(getInvoiceTemplate('unknown-id').id).toBe('classic-indigo');
    expect(hexToRgb('#0F1117')).toEqual([15, 17, 23]);
  });

  it('persists and reads template and color theme per company in localStorage', () => {
    expect(getStoredInvoiceTemplate('comp-1')).toBe('classic-indigo');
    setStoredInvoiceTemplate('executive-noir', 'comp-1');
    expect(getStoredInvoiceTemplate('comp-1')).toBe('executive-noir');

    expect(getStoredColorTheme('comp-1')).toBe('auto');
    setStoredColorTheme('teal', 'comp-1');
    expect(getStoredColorTheme('comp-1')).toBe('teal');

    const resolved = resolveTemplateColors('minimal-light', 'emerald');
    expect(resolved.accent).toBe('#059669');
    expect(resolved.ink).toBe('#064E3B');
  });
});

describe('TemplateGallery & InvoicePreview integration', () => {
  it('renders all creative templates and calls onSelectTemplate and onSelectColorTheme when clicked', () => {
    const onSelectTemplate = vi.fn();
    const onSelectColorTheme = vi.fn();

    render(
      <TemplateGallery
        selectedTemplateId="classic-indigo"
        onSelectTemplate={onSelectTemplate}
        selectedColorThemeId="auto"
        onSelectColorTheme={onSelectColorTheme}
        company={sampleCompany}
        currency="USD"
      />
    );

    INVOICE_TEMPLATES.forEach((tpl) => {
      expect(screen.getAllByText(tpl.name).length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getByRole('button', { name: /Sidebar Rail/i }));
    expect(onSelectTemplate).toHaveBeenCalledWith('emerald-rail');

    fireEvent.click(screen.getByRole('button', { name: /Ocean Blue/i }));
    expect(onSelectColorTheme).toHaveBeenCalledWith('sky');

    // Toggle live preview between Invoice and Quotation
    fireEvent.click(screen.getByRole('button', { name: /Quotation/i }));
    expect(screen.getByText('QUOTATION')).toBeInTheDocument();

    // Switch to side-by-side comparison mode and activate challenger template
    fireEvent.click(screen.getByRole('button', { name: /Compare Side-by-Side/i }));
    fireEvent.click(screen.getByRole('button', { name: /Use This Template/i }));
    expect(onSelectTemplate).toHaveBeenCalledWith('minimal-light');
  });

  it('applies distinct structural layouts in InvoicePreview for different templateIds', () => {
    const basePreviewProps = {
      company: sampleCompany,
      invoiceNumber: 'INV-0001',
      clientName: 'Client X',
      clientEmail: 'client@x.test',
      clientAddress: '123 Road',
      clientPhone: '555-0100',
      issueDate: '2026-05-01',
      dueDate: '2026-05-30',
      status: 'draft' as const,
      items: [{ description: 'Work', quantity: 1, unit_price: 100, amount: 100 }],
      subtotal: 100,
      taxRate: 0,
      taxAmount: 0,
      discountPercent: 0,
      discountAmount: 0,
      total: 100,
      currency: 'USD',
      notes: 'Net 30',
    };

    const { container, rerender } = render(
      <InvoicePreview {...basePreviewProps} templateId="emerald-rail" />
    );

    const railPage = container.querySelector('.invoice-preview') as HTMLElement;
    expect(railPage.getAttribute('data-layout')).toBe('rail');
    expect(railPage.style.borderLeft).toContain('14px solid');

    rerender(<InvoicePreview {...basePreviewProps} templateId="minimal-light" />);
    expect(container.querySelector('.invoice-preview')?.getAttribute('data-layout')).toBe('minimal');
    expect(screen.getByText('Document No.')).toBeInTheDocument();

    rerender(<InvoicePreview {...basePreviewProps} templateId="executive-noir" />);
    expect(container.querySelector('.invoice-preview')?.getAttribute('data-layout')).toBe('ledger');
    expect(screen.getByText('NO.')).toBeInTheDocument();

    rerender(<InvoicePreview {...basePreviewProps} templateId="creative-coral" />);
    expect(container.querySelector('.invoice-preview')?.getAttribute('data-layout')).toBe('creative');
    expect(screen.getByText('Issued:')).toBeInTheDocument();
  });
});
