import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useCompany } from '@/hooks/useCompany';
import { useInvoices, type CreateInvoiceData } from '@/hooks/useInvoices';
import { DashboardLayout } from '@/components/DashboardLayout';
import {
  DocumentEditor,
  type DocumentFormValues,
  type DocumentSubmitPayload,
} from '@/components/DocumentEditor';
import { Skeleton } from '@/components/ui/skeleton';
import type { InvoiceStatus } from '@/lib/constants';

export default function CreateInvoice() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { company, isLoading: companyLoading, isReady: companyReady } = useCompany();
  const { createInvoice, generateInvoiceNumber, invoices, isLoading: invoicesLoading } = useInvoices();

  const [initialized, setInitialized] = useState(false);
  const [initialValues, setInitialValues] = useState<DocumentFormValues>(() => ({
    documentNumber: '',
    clientName: '',
    clientEmail: '',
    clientAddress: '',
    clientPhone: '',
    issueDate: new Date().toISOString().split('T')[0],
    dueDate: '',
    status: 'draft',
    currency: 'USD',
    taxRate: 0,
    discountPercent: 0,
    notes: '',
    items: [{ description: '', quantity: 1, unit_price: 0, amount: 0 }],
  }));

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

  useEffect(() => {
    // Only generate invoice number once both company and invoices are loaded
    if (!initialized && company && !invoicesLoading && invoices !== undefined) {
      setInitialValues((prev) => ({
        ...prev,
        documentNumber: generateInvoiceNumber(),
        currency: company.default_currency || 'USD',
        taxRate: Number(company.default_tax_rate) || 0,
      }));
      setInitialized(true);
    }
  }, [initialized, company, invoices, invoicesLoading, generateInvoiceNumber]);

  const handleSave = async (payload: DocumentSubmitPayload) => {
    const invoiceData: CreateInvoiceData = {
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

    const created = await createInvoice.mutateAsync(invoiceData);
    if (created?.id) {
      navigate(`/invoices/${created.id}/edit`, { replace: true });
    }
  };

  if (authLoading || companyLoading || !initialized) {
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
        editorKey="create-invoice"
        documentType="invoice"
        mode="create"
        title="Create Invoice"
        subtitle="Fill in the details and preview your invoice in real-time."
        company={company}
        initialValues={initialValues}
        onSave={handleSave}
      />
    </DashboardLayout>
  );
}
