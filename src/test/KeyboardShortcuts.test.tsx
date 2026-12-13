import { describe, it, expect, vi, beforeAll } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { useGlobalShortcuts } from '@/hooks/useKeyboardShortcuts';
import { DocumentEditor, type DocumentFormValues } from '@/components/DocumentEditor';
import { CommandPalette } from '@/components/CommandPalette';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('@/hooks/useInvoices', () => ({
  useInvoices: () => ({
    invoices: [
      {
        id: 'inv-42',
        company_id: 'comp-1',
        invoice_number: 'INV-0042',
        client_name: 'Stark Industries',
        client_email: 'ap@stark.test',
        client_address: null,
        client_phone: null,
        issue_date: '2026-05-01',
        due_date: null,
        status: 'paid',
        subtotal: 500,
        tax_rate: 0,
        tax_amount: 0,
        discount_percent: 0,
        discount_amount: 0,
        total: 500,
        currency: 'USD',
        notes: null,
        created_at: '2026-05-01T00:00:00Z',
        updated_at: '2026-05-01T00:00:00Z',
      },
    ],
  }),
}));

vi.mock('@/hooks/useQuotations', () => ({
  useQuotations: () => ({
    quotations: [
      {
        id: 'quo-19',
        company_id: 'comp-1',
        quotation_number: 'QUO-0019',
        client_name: 'Wayne Enterprises',
        client_email: 'quotes@wayne.test',
        client_address: null,
        client_phone: null,
        issue_date: '2026-05-02',
        valid_until: null,
        status: 'sent',
        subtotal: 750,
        tax_rate: 0,
        tax_amount: 0,
        discount_percent: 0,
        discount_amount: 0,
        total: 750,
        currency: 'USD',
        notes: null,
        converted_invoice_id: null,
        created_at: '2026-05-02T00:00:00Z',
        updated_at: '2026-05-02T00:00:00Z',
      },
    ],
  }),
}));

vi.mock('@/hooks/useCustomers', () => ({
  useCustomers: () => ({
    customers: [],
    isLoading: false,
    createCustomer: { mutateAsync: vi.fn(), isPending: false },
  }),
}));

beforeAll(() => {
  global.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView = vi.fn();
});

function GlobalShortcutsHarness({
  onOpenCommandPalette,
  onOpenShortcutsHelp,
  onNavigate,
}: {
  onOpenCommandPalette: () => void;
  onOpenShortcutsHelp: () => void;
  onNavigate: (path: string) => void;
}) {
  useGlobalShortcuts({ onOpenCommandPalette, onOpenShortcutsHelp, onNavigate });
  return <input aria-label="test-input" />;
}

describe('useGlobalShortcuts', () => {
  it('triggers command palette on Ctrl+K and shortcuts help on ?', () => {
    const onOpenCommandPalette = vi.fn();
    const onOpenShortcutsHelp = vi.fn();
    const onNavigate = vi.fn();

    render(
      <GlobalShortcutsHarness
        onOpenCommandPalette={onOpenCommandPalette}
        onOpenShortcutsHelp={onOpenShortcutsHelp}
        onNavigate={onNavigate}
      />
    );

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(onOpenCommandPalette).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(window, { key: '?' });
    expect(onOpenShortcutsHelp).toHaveBeenCalledTimes(1);

    // ? inside an input should not trigger shortcuts help
    const input = screen.getByLabelText('test-input');
    fireEvent.keyDown(input, { key: '?' });
    expect(onOpenShortcutsHelp).toHaveBeenCalledTimes(1);
  });

  it('navigates on two-key g+q and c+q sequences', () => {
    const onNavigate = vi.fn();

    render(
      <GlobalShortcutsHarness
        onOpenCommandPalette={vi.fn()}
        onOpenShortcutsHelp={vi.fn()}
        onNavigate={onNavigate}
      />
    );

    fireEvent.keyDown(window, { key: 'g' });
    fireEvent.keyDown(window, { key: 'q' });
    expect(onNavigate).toHaveBeenCalledWith('/quotations');

    fireEvent.keyDown(window, { key: 'c' });
    fireEvent.keyDown(window, { key: 'q' });
    expect(onNavigate).toHaveBeenCalledWith('/create-quotation');
  });
});

describe('DocumentEditor keyboard shortcuts', () => {
  it('adds a line item on Alt+I and saves on Ctrl+S', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const initialValues: DocumentFormValues = {
      documentNumber: 'INV-0001',
      clientName: 'Client A',
      clientEmail: '',
      clientAddress: '',
      clientPhone: '',
      issueDate: '2026-05-01',
      dueDate: '',
      status: 'draft',
      currency: 'USD',
      taxRate: 0,
      discountPercent: 0,
      notes: '',
      items: [{ description: 'Item 1', quantity: 1, unit_price: 50, amount: 50 }],
    };

    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <DocumentEditor
            editorKey="test-doc"
            documentType="invoice"
            mode="create"
            title="Create Invoice"
            subtitle="Test"
            company={null}
            initialValues={initialValues}
            onSave={onSave}
          />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(screen.getAllByPlaceholderText('Description')).toHaveLength(1);
    fireEvent.keyDown(window, { key: 'i', altKey: true });
    expect(screen.getAllByPlaceholderText('Description')).toHaveLength(2);

    fireEvent.keyDown(window, { key: 's', ctrlKey: true });
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
  });
});

describe('CommandPalette invoice and quotation search', () => {
  it('filters and opens matching invoices and quotations', () => {
    mockNavigate.mockClear();
    const onOpenChange = vi.fn();
    const queryClient = new QueryClient();

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <CommandPalette open={true} onOpenChange={onOpenChange} onOpenShortcuts={vi.fn()} />
        </MemoryRouter>
      </QueryClientProvider>
    );

    const input = screen.getByPlaceholderText(/Search invoices, quotations/i);
    fireEvent.change(input, { target: { value: 'Wayne' } });

    expect(screen.getByText('QUO-0019')).toBeInTheDocument();
    expect(screen.queryByText('INV-0042')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('QUO-0019'));
    expect(mockNavigate).toHaveBeenCalledWith('/quotations/quo-19/edit');

    fireEvent.change(input, { target: { value: 'INV-0042' } });
    expect(screen.getByText('INV-0042')).toBeInTheDocument();
    fireEvent.click(screen.getByText('INV-0042'));
    expect(mockNavigate).toHaveBeenCalledWith('/invoices/inv-42/edit');
  });
});
