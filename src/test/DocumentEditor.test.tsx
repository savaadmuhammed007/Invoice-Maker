import { describe, it, expect, vi, beforeAll } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { DocumentEditor, type DocumentFormValues } from '@/components/DocumentEditor';

const mockCustomers = [
  {
    id: 'cust-1',
    company_id: 'comp-1',
    name: 'Acme Client',
    email: 'billing@acme.test',
    phone: '+1 555 0100',
    address: '123 Main St',
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
];

vi.mock('@/hooks/useCustomers', () => ({
  useCustomers: () => ({
    customers: mockCustomers,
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

const baseInitialValues: DocumentFormValues = {
  documentNumber: 'QUO-0001',
  clientName: '',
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
  items: [{ description: '', quantity: 1, unit_price: 0, amount: 0 }],
};

function renderEditor(initialValues: DocumentFormValues = baseInitialValues, editorKey = 'create-quotation') {
  const queryClient = new QueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <DocumentEditor
          editorKey={editorKey}
          documentType="quotation"
          mode="create"
          title="Create Quotation"
          subtitle="Prepare a quote"
          company={null}
          initialValues={initialValues}
          onSave={vi.fn()}
        />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('DocumentEditor saved customer selection and item persistence', () => {
  it('populates client fields when selecting a saved customer and keeps added items across parent re-renders', () => {
    const queryClient = new QueryClient();
    const { rerender } = render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <DocumentEditor
            editorKey="create-quotation"
            documentType="quotation"
            mode="create"
            title="Create Quotation"
            subtitle="Prepare a quote"
            company={null}
            initialValues={baseInitialValues}
            onSave={vi.fn()}
          />
        </MemoryRouter>
      </QueryClientProvider>
    );

    // Select a saved customer
    fireEvent.click(screen.getByText('Select saved customer...'));
    fireEvent.click(screen.getByText('Acme Client'));

    expect(screen.getByLabelText(/Client Name/i)).toHaveValue('Acme Client');
    expect(screen.getByLabelText(/Email/i)).toHaveValue('billing@acme.test');
    expect(screen.getByLabelText(/Address/i)).toHaveValue('123 Main St');
    expect(screen.getByLabelText(/Phone/i)).toHaveValue('+1 555 0100');

    // Add a second line item
    fireEvent.click(screen.getByRole('button', { name: /Add Item/i }));
    const descInputs = screen.getAllByPlaceholderText('Description');
    expect(descInputs).toHaveLength(2);
    fireEvent.change(descInputs[1], { target: { value: 'Design Sprint' } });

    // Re-render parent with a fresh initialValues object reference for the same editorKey
    rerender(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <DocumentEditor
            editorKey="create-quotation"
            documentType="quotation"
            mode="create"
            title="Create Quotation"
            subtitle="Prepare a quote"
            company={null}
            initialValues={{ ...baseInitialValues }}
            onSave={vi.fn()}
          />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(screen.getByLabelText(/Client Name/i)).toHaveValue('Acme Client');
    const updatedDescInputs = screen.getAllByPlaceholderText('Description');
    expect(updatedDescInputs).toHaveLength(2);
    expect(updatedDescInputs[1]).toHaveValue('Design Sprint');
  });

  it('re-syncs when editorKey changes to a different document', () => {
    const queryClient = new QueryClient();
    const { rerender } = renderEditor(baseInitialValues, 'edit-quotation-1');

    fireEvent.change(screen.getByLabelText(/Client Name/i), { target: { value: 'Typed Name' } });
    expect(screen.getByLabelText(/Client Name/i)).toHaveValue('Typed Name');

    rerender(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <DocumentEditor
            editorKey="edit-quotation-2"
            documentType="quotation"
            mode="edit"
            title="Edit Quotation"
            subtitle="Update quote"
            company={null}
            initialValues={{ ...baseInitialValues, clientName: 'Loaded Second Client' }}
            onSave={vi.fn()}
          />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(screen.getByLabelText(/Client Name/i)).toHaveValue('Loaded Second Client');
  });

  it('supports fixed price discount in addition to percentage discount', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const queryClient = new QueryClient();

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <DocumentEditor
            editorKey="discount-test"
            documentType="invoice"
            mode="create"
            title="Create Invoice"
            subtitle="Test"
            company={null}
            initialValues={{
              ...baseInitialValues,
              clientName: 'Discount Client',
              items: [{ description: 'Service', quantity: 1, unit_price: 200, amount: 200 }],
            }}
            onSave={onSave}
          />
        </MemoryRouter>
      </QueryClientProvider>
    );

    // Switch discount type to fixed currency amount ($)
    const group = screen.getByRole('group', { name: /Discount type/i });
    const amountToggle = group.querySelectorAll('button')[1];
    fireEvent.click(amountToggle);

    const discountInput = screen.getByLabelText(/Discount \(\$\)/i);
    fireEvent.change(discountInput, { target: { value: '25' } });

    expect(screen.getByText('Total: $175.00')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Save Invoice/i }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        subtotal: 200,
        discountPercent: 0,
        discountAmount: 25,
        total: 175,
      })
    );
  });
});
