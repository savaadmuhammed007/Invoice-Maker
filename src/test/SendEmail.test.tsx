import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { buildDocumentEmailHtml, buildMailtoHref } from '@/lib/sendDocumentEmail';
import { SendEmailDialog } from '@/components/SendEmailDialog';

const mockInvoke = vi.fn();
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    functions: {
      invoke: (...args: unknown[]) => mockInvoke(...args),
    },
  },
}));

const sampleCompany = {
  id: 'comp-1',
  user_id: 'user-1',
  name: 'Northstar Studio',
  email: 'billing@northstar.test',
  phone: null,
  address: null,
  city: null,
  country: null,
  postal_code: null,
  tax_id: null,
  logo_url: null,
  default_currency: 'USD',
  default_tax_rate: 10,
  invoice_number_prefix: 'INV',
  invoice_number_start: 1,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

describe('sendDocumentEmail helpers', () => {
  it('builds escaped HTML email for invoices and quotations', () => {
    const html = buildDocumentEmailHtml({
      company: sampleCompany,
      documentType: 'quotation',
      documentNumber: 'QUO-0005',
      clientName: 'Acme <script>alert(1)</script>',
      issueDate: '2026-05-01',
      dueDate: '2026-05-31',
      items: [{ description: 'UI Design', quantity: 1, unit_price: 500, amount: 500 }],
      subtotal: 500,
      taxRate: 10,
      taxAmount: 45,
      discountPercent: 0,
      discountAmount: 50,
      total: 495,
      currency: 'USD',
      notes: 'Valid 30 days',
      message: 'Hello!',
    });

    expect(html).toContain('Quotation');
    expect(html).toContain('QUO-0005');
    expect(html).toContain('UI Design');
    expect(html).toContain('$495.00');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });

  it('builds a valid mailto fallback link', () => {
    const href = buildMailtoHref({
      to: 'client@test.com',
      subject: 'Invoice INV-0001',
      message: 'Please review',
      data: {
        company: sampleCompany,
        documentType: 'invoice',
        documentNumber: 'INV-0001',
        clientName: 'Client A',
        issueDate: '2026-05-01',
        dueDate: '2026-05-30',
        items: [],
        subtotal: 100,
        taxRate: 0,
        taxAmount: 0,
        discountPercent: 0,
        discountAmount: 0,
        total: 100,
        currency: 'USD',
        notes: '',
      },
    });

    expect(href).toContain('mailto:client%40test.com');
    expect(href).toContain('Invoice%20INV-0001');
  });
});

describe('SendEmailDialog', () => {
  beforeEach(() => {
    mockInvoke.mockReset();
  });

  it('invokes send-invoice-email edge function and triggers onSentSuccess', async () => {
    mockInvoke.mockResolvedValue({ data: { success: true, id: 'email-123' }, error: null });
    const onSentSuccess = vi.fn();
    const onOpenChange = vi.fn();

    render(
      <SendEmailDialog
        open={true}
        onOpenChange={onOpenChange}
        company={sampleCompany}
        documentType="invoice"
        documentNumber="INV-0009"
        clientName="Beta Corp"
        clientEmail="ap@beta.test"
        issueDate="2026-05-01"
        dueDate="2026-05-30"
        items={[{ description: 'Audit', quantity: 1, unit_price: 250, amount: 250 }]}
        subtotal={250}
        taxRate={0}
        taxAmount={0}
        discountPercent={0}
        discountAmount={0}
        total={250}
        currency="USD"
        notes=""
        onSentSuccess={onSentSuccess}
      />
    );

    expect(screen.getByLabelText(/Recipient Email/i)).toHaveValue('ap@beta.test');

    fireEvent.click(screen.getByRole('button', { name: /Send Email/i }));

    await waitFor(() => expect(mockInvoke).toHaveBeenCalledTimes(1));
    expect(mockInvoke).toHaveBeenCalledWith(
      'send-invoice-email',
      expect.objectContaining({
        body: expect.objectContaining({
          to: 'ap@beta.test',
          subject: 'Invoice INV-0009 from Northstar Studio',
          replyTo: 'billing@northstar.test',
        }),
      })
    );
    expect(onSentSuccess).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
