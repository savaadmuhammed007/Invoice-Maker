import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useCompany } from '@/hooks/useCompany';
import { useInvoices, type UpdateInvoiceData } from '@/hooks/useInvoices';
import { DashboardLayout } from '@/components/DashboardLayout';
import {
  DocumentEditor,
  type DocumentFormValues,
  type DocumentSubmitPayload,
} from '@/components/DocumentEditor';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import type { InvoiceStatus } from '@/lib/constants';

export default function EditInvoice() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { company, isLoading: companyLoading, isReady: companyReady } = useCompany();
  const { updateInvoice, getInvoiceWithItems } = useInvoices();

  const [loading, setLoading] = useState(true);
  const loadedIdRef = useRef<string | null>(null);
  const [initialValues, setInitialValues] = useState<DocumentFormValues>({
    documentNumber: '',
    clientName: '',
    clientEmail: '',
    clientAddress: '',
    clientPhone: '',
    issueDate: '',
    dueDate: '',
    status: 'draft',
    currency: 'USD',
    taxRate: 0,
    discountPercent: 0,
    notes: '',
    items: [{ description: '', quantity: 1, unit_price: 0, amount: 0 }],
  });

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (companyReady && !company) {
      navigate('/settings');
    }
  }, [company, companyReady, navigate]);

  // Load invoice data
  useEffect(() => {
    const loadInvoice = async () => {
      if (!id || loadedIdRef.current === id) return;
      loadedIdRef.current = id;

      setLoading(true);
      const invoice = await getInvoiceWithItems(id);

      if (invoice) {
        setInitialValues({
          documentNumber: invoice.invoice_number,
          clientName: invoice.client_name,
          clientEmail: invoice.client_email || '',
          clientAddress: invoice.client_address || '',
          clientPhone: invoice.client_phone || '',
          issueDate: invoice.issue_date,
          dueDate: invoice.due_date || '',
          status: invoice.status,
          currency: invoice.currency || 'USD',
          taxRate: Number(invoice.tax_rate) || 0,
          discountPercent: Number(invoice.discount_percent) || 0,
          discountAmount: Number(invoice.discount_amount) || 0,
          notes: invoice.notes || '',
          items:
            invoice.items && invoice.items.length > 0
              ? invoice.items.map((item) => ({
                  id: item.id,
                  description: item.description,
                  quantity: Number(item.quantity),
                  unit_price: Number(item.unit_price),
                  amount: Number(item.amount),
                }))
              : [{ description: '', quantity: 1, unit_price: 0, amount: 0 }],
        });
      } else {
        toast.error('Invoice not found');
        navigate('/invoices');
      }

      setLoading(false);
    };

    if (id && user) {
      loadInvoice();
    }
  }, [id, user, getInvoiceWithItems, navigate]);

  const handleSave = async (payload: DocumentSubmitPayload) => {
    if (!id) return;

    const invoiceData: UpdateInvoiceData = {
      id,
      invoice_number: payload.documentNumber,
      client_name: payload.clientName,
      client_email: payload.clientEmail || undefined,
      client_address: payload.clientAddress || undefined,
      client_phone: payload.clientPhone || undefined,
      issue_date: payload.issueDate,
      due_date: payload.dueDate || undefined,
      status: payload.status as InvoiceStatus,
      subtotal: payload.subtotal,
      tax_rate: payload.taxRate,
      tax_amount: payload.taxAmount,
      discount_percent: payload.discountPercent,
      discount_amount: payload.discountAmount,
      total: payload.total,
      currency: payload.currency,
      notes: payload.notes || undefined,
      items: payload.items,
    };

    await updateInvoice.mutateAsync(invoiceData);
    navigate('/invoices');
  };

  if (authLoading || companyLoading || loading) {
    return (
      <DashboardLayout>
        <div className="space-y-6">
          <Skeleton className="h-8 w-48" />
          <div className="grid lg:grid-cols-2 gap-6">
            <Skeleton className="h-[600px]" />
            <Skeleton className="h-[600px]" />
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <DocumentEditor
        editorKey={`edit-invoice-${id}`}
        documentType="invoice"
        mode="edit"
        title="Edit Invoice"
        subtitle="Update invoice details and save changes."
        backUrl="/invoices"
        company={company}
        initialValues={initialValues}
        onSave={handleSave}
      />
    </DashboardLayout>
  );
}
