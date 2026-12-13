import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { InvoiceCard } from '@/components/InvoiceCard';
import { QuotationCard } from '@/components/QuotationCard';
import type { Invoice } from '@/hooks/useInvoices';
import type { Quotation } from '@/hooks/useQuotations';

const sampleInvoice: Invoice = {
  id: 'inv-1',
  company_id: 'comp-1',
  invoice_number: 'INV-0001',
  client_name: 'Acme Client',
  client_email: 'acme@test.com',
  client_address: null,
  client_phone: null,
  issue_date: '2026-05-01',
  due_date: '2026-05-30',
  status: 'sent',
  subtotal: 100,
  tax_rate: 0,
  tax_amount: 0,
  discount_percent: 0,
  discount_amount: 0,
  total: 100,
  currency: 'USD',
  notes: null,
  created_at: '2026-05-01T00:00:00Z',
  updated_at: '2026-05-01T00:00:00Z',
};

const sampleQuotation: Quotation = {
  id: 'quo-1',
  company_id: 'comp-1',
  quotation_number: 'QUO-0001',
  client_name: 'Quote Client',
  client_email: 'quote@test.com',
  client_address: null,
  client_phone: null,
  issue_date: '2026-05-01',
  valid_until: '2026-05-30',
  status: 'draft',
  subtotal: 250,
  tax_rate: 0,
  tax_amount: 0,
  discount_percent: 0,
  discount_amount: 0,
  total: 250,
  currency: 'USD',
  notes: null,
  converted_invoice_id: null,
  created_at: '2026-05-01T00:00:00Z',
  updated_at: '2026-05-01T00:00:00Z',
};

describe('Card click opens View handler', () => {
  it('calls onView when clicking an InvoiceCard, but not when clicking its menu button', () => {
    const onView = vi.fn();
    render(
      <MemoryRouter>
        <InvoiceCard
          invoice={sampleInvoice}
          onView={onView}
          onDelete={vi.fn()}
          onDownload={vi.fn()}
          onStatusChange={vi.fn()}
        />
      </MemoryRouter>
    );

    const menuButton = screen.getByRole('button', { name: '' });
    fireEvent.click(menuButton);
    expect(onView).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText('INV-0001'));
    expect(onView).toHaveBeenCalledWith(sampleInvoice);
  });

  it('calls onView when clicking a QuotationCard, but not when clicking its menu button', () => {
    const onView = vi.fn();
    render(
      <MemoryRouter>
        <QuotationCard
          quotation={sampleQuotation}
          onView={onView}
          onDelete={vi.fn()}
          onDownload={vi.fn()}
          onStatusChange={vi.fn()}
          onConvertToInvoice={vi.fn()}
        />
      </MemoryRouter>
    );

    const menuButton = screen.getByRole('button', { name: '' });
    fireEvent.click(menuButton);
    expect(onView).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText('QUO-0001'));
    expect(onView).toHaveBeenCalledWith(sampleQuotation);
  });
});
