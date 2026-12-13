import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { InvoicePreview } from '@/components/InvoicePreview';
import { StatusBadge } from '@/components/StatusBadge';

const baseProps = {
  company: {
    id: 'comp-1',
    user_id: 'user-1',
    name: 'Acme Co',
    email: 'hello@acme.test',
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
  },
  clientName: 'Client Inc',
  clientEmail: 'client@test.com',
  clientAddress: '',
  clientPhone: '',
  issueDate: '2026-05-01',
  dueDate: '2026-05-30',
  items: [{ description: 'Consulting', quantity: 2, unit_price: 100, amount: 200 }],
  subtotal: 200,
  taxRate: 0,
  taxAmount: 0,
  discountPercent: 0,
  discountAmount: 0,
  total: 200,
  currency: 'USD',
  notes: '',
};

describe('Quotation support in InvoicePreview and StatusBadge', () => {
  it('renders invoice labels by default', () => {
    render(
      <InvoicePreview
        {...baseProps}
        invoiceNumber="INV-0001"
        status="draft"
      />
    );

    expect(screen.getByText('INVOICE')).toBeInTheDocument();
    expect(screen.getByText('DUE DATE')).toBeInTheDocument();
    expect(screen.getByText('BILL TO')).toBeInTheDocument();
  });

  it('renders quotation labels when documentType is quotation', () => {
    render(
      <InvoicePreview
        {...baseProps}
        documentType="quotation"
        invoiceNumber="QUO-0001"
        status="sent"
      />
    );

    expect(screen.getByText('QUOTATION')).toBeInTheDocument();
    expect(screen.getByText('VALID UNTIL')).toBeInTheDocument();
    expect(screen.getByText('QUOTE FOR')).toBeInTheDocument();
    expect(screen.getByText('Thank you for considering our quotation.')).toBeInTheDocument();
  });

  it('renders quotation status badges', () => {
    render(
      <div>
        <StatusBadge status="accepted" />
        <StatusBadge status="declined" />
        <StatusBadge status="expired" />
        <StatusBadge status="converted" />
      </div>
    );

    expect(screen.getByText('Accepted')).toBeInTheDocument();
    expect(screen.getByText('Declined')).toBeInTheDocument();
    expect(screen.getByText('Expired')).toBeInTheDocument();
    expect(screen.getByText('Converted')).toBeInTheDocument();
  });

  it('renders fixed-amount discount without percentage label when discountPercent is 0', () => {
    render(
      <InvoicePreview
        {...baseProps}
        invoiceNumber="INV-0002"
        status="draft"
        discountPercent={0}
        discountAmount={25}
        total={175}
      />
    );

    expect(screen.getByText('Discount')).toBeInTheDocument();
    expect(screen.getByText('-$25.00')).toBeInTheDocument();
    expect(screen.queryByText('Discount (0%)')).not.toBeInTheDocument();
  });
});
