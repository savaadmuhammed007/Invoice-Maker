import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useCompany } from '@/hooks/useCompany';
import { useQuotations, type UpdateQuotationData } from '@/hooks/useQuotations';
import { DashboardLayout } from '@/components/DashboardLayout';
import {
  DocumentEditor,
  type DocumentFormValues,
  type DocumentSubmitPayload,
} from '@/components/DocumentEditor';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowRightLeft, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import type { QuotationStatus } from '@/lib/constants';

export default function EditQuotation() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { company, isLoading: companyLoading, isReady: companyReady } = useCompany();
  const { updateQuotation, getQuotationWithItems, convertToInvoice } = useQuotations();

  const [loading, setLoading] = useState(true);
  const [convertedInvoiceId, setConvertedInvoiceId] = useState<string | null>(null);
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

  useEffect(() => {
    const loadQuotation = async () => {
      if (!id || !company?.id || loadedIdRef.current === id) return;
      loadedIdRef.current = id;

      setLoading(true);
      const quotation = await getQuotationWithItems(id);

      if (quotation) {
        setConvertedInvoiceId(quotation.converted_invoice_id);
        setInitialValues({
          documentNumber: quotation.quotation_number,
          clientName: quotation.client_name,
          clientEmail: quotation.client_email || '',
          clientAddress: quotation.client_address || '',
          clientPhone: quotation.client_phone || '',
          issueDate: quotation.issue_date,
          dueDate: quotation.valid_until || '',
          status: quotation.status,
          currency: quotation.currency || 'USD',
          taxRate: Number(quotation.tax_rate) || 0,
          discountPercent: Number(quotation.discount_percent) || 0,
          discountAmount: Number(quotation.discount_amount) || 0,
          notes: quotation.notes || '',
          items:
            quotation.items && quotation.items.length > 0
              ? quotation.items.map((item) => ({
                  id: item.id,
                  description: item.description,
                  quantity: Number(item.quantity),
                  unit_price: Number(item.unit_price),
                  amount: Number(item.amount),
                }))
              : [{ description: '', quantity: 1, unit_price: 0, amount: 0 }],
        });
      } else {
        toast.error('Quotation not found');
        navigate('/quotations');
      }

      setLoading(false);
    };

    if (id && user && companyReady && company?.id) {
      loadQuotation();
    }
  }, [id, user, companyReady, company?.id, getQuotationWithItems, navigate]);

  const handleSave = async (payload: DocumentSubmitPayload) => {
    if (!id) return;

    const quotationData: UpdateQuotationData = {
      id,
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

    await updateQuotation.mutateAsync(quotationData);
    navigate('/quotations');
  };

  const handleConvertToInvoice = async () => {
    if (!id) return;
    const invoice = await convertToInvoice.mutateAsync(id);
    if (invoice?.id) {
      navigate(`/invoices/${invoice.id}/edit`);
    }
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
        editorKey={`edit-quotation-${id}`}
        documentType="quotation"
        mode="edit"
        title="Edit Quotation"
        subtitle="Update quotation details or convert it to an invoice."
        backUrl="/quotations"
        company={company}
        initialValues={initialValues}
        onSave={handleSave}
        extraHeaderActions={
          initialValues.status !== 'converted' ? (
            <Button
              variant="secondary"
              onClick={handleConvertToInvoice}
              disabled={convertToInvoice.isPending}
            >
              {convertToInvoice.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <ArrowRightLeft className="mr-2 h-4 w-4" />
              )}
              Convert to Invoice
            </Button>
          ) : convertedInvoiceId ? (
            <Button
              variant="secondary"
              onClick={() => navigate(`/invoices/${convertedInvoiceId}/edit`)}
            >
              View Invoice
            </Button>
          ) : null
        }
      />
    </DashboardLayout>
  );
}
