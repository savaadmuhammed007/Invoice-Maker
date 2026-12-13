import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useCompany } from '@/hooks/useCompany';
import { useQuotations, type CreateQuotationData } from '@/hooks/useQuotations';
import { DashboardLayout } from '@/components/DashboardLayout';
import {
  DocumentEditor,
  type DocumentFormValues,
  type DocumentSubmitPayload,
} from '@/components/DocumentEditor';
import { Skeleton } from '@/components/ui/skeleton';
import type { QuotationStatus } from '@/lib/constants';

export default function CreateQuotation() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { company, isLoading: companyLoading, isReady: companyReady } = useCompany();
  const { createQuotation, generateQuotationNumber, quotations, isLoading: quotationsLoading } =
    useQuotations();

  const [initialized, setInitialized] = useState(false);
  const [initialValues, setInitialValues] = useState<DocumentFormValues>(() => ({
    documentNumber: 'QUO-0001',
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
    if (!initialized && company && !quotationsLoading && quotations !== undefined) {
      setInitialValues((prev) => ({
        ...prev,
        documentNumber: generateQuotationNumber(),
        currency: company.default_currency || 'USD',
        taxRate: Number(company.default_tax_rate) || 0,
      }));
      setInitialized(true);
    }
  }, [initialized, company, quotations, quotationsLoading, generateQuotationNumber]);

  const handleSave = async (payload: DocumentSubmitPayload) => {
    const quotationData: CreateQuotationData = {
      quotation_number: payload.documentNumber,
      client_name: payload.clientName,
      client_email: payload.clientEmail || undefined,
      client_address: payload.clientAddress || undefined,
      client_phone: payload.clientPhone || undefined,
      issue_date: payload.issueDate,
      valid_until: payload.dueDate || undefined,
      status: payload.status as QuotationStatus,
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

    const created = await createQuotation.mutateAsync(quotationData);
    if (created?.id) {
      navigate(`/quotations/${created.id}/edit`, { replace: true });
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
        editorKey="create-quotation"
        documentType="quotation"
        mode="create"
        title="Create Quotation"
        subtitle="Prepare a price quote and preview it in real-time."
        company={company}
        initialValues={initialValues}
        onSave={handleSave}
      />
    </DashboardLayout>
  );
}
