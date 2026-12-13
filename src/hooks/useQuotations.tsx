import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useCompany } from './useCompany';
import { useInvoices, type InvoiceItem } from './useInvoices';
import { toast } from 'sonner';
import type { QuotationStatus } from '@/lib/constants';

export interface QuotationItem {
  id?: string;
  quotation_id?: string;
  description: string;
  quantity: number;
  unit_price: number;
  amount: number;
  sort_order?: number;
}

export interface Quotation {
  id: string;
  company_id: string;
  quotation_number: string;
  client_name: string;
  client_email: string | null;
  client_address: string | null;
  client_phone: string | null;
  issue_date: string;
  valid_until: string | null;
  status: QuotationStatus;
  subtotal: number;
  tax_rate: number;
  tax_amount: number;
  discount_percent: number;
  discount_amount: number;
  total: number;
  currency: string;
  notes: string | null;
  converted_invoice_id: string | null;
  created_at: string;
  updated_at: string;
  items?: QuotationItem[];
}

export interface CreateQuotationData {
  quotation_number: string;
  client_name: string;
  client_email?: string;
  client_address?: string;
  client_phone?: string;
  issue_date: string;
  valid_until?: string;
  status: QuotationStatus;
  subtotal: number;
  tax_rate: number;
  tax_amount: number;
  discount_percent: number;
  discount_amount: number;
  total: number;
  currency: string;
  notes?: string;
  items: QuotationItem[];
}

export interface UpdateQuotationData extends CreateQuotationData {
  id: string;
}

function isMissingQuotationsTableError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; message?: string; status?: number };
  const msg = (err.message || '').toLowerCase();
  return (
    err.code === 'PGRST205' ||
    err.code === '42P01' ||
    err.status === 404 ||
    (msg.includes('quotations') &&
      (msg.includes('schema cache') ||
        msg.includes('does not exist') ||
        msg.includes('not find the table')))
  );
}

const getStorageKey = (companyId: string) => `invopilot_quotations_${companyId}`;

function readLocalQuotations(companyId: string): Quotation[] {
  try {
    const raw = localStorage.getItem(getStorageKey(companyId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalQuotations(companyId: string, quotations: Quotation[]) {
  localStorage.setItem(getStorageKey(companyId), JSON.stringify(quotations));
}

export function useQuotations() {
  const { company } = useCompany();
  const { generateInvoiceNumber } = useInvoices();
  const queryClient = useQueryClient();
  const [isUsingLocalStorage, setIsUsingLocalStorage] = useState(false);

  const { data: quotations, isLoading, error } = useQuery({
    queryKey: ['quotations', company?.id],
    queryFn: async () => {
      if (!company?.id) return [];

      const { data, error: fetchError } = await supabase
        .from('quotations')
        .select('*')
        .eq('company_id', company.id)
        .order('created_at', { ascending: false });

      if (fetchError) {
        if (isMissingQuotationsTableError(fetchError)) {
          setIsUsingLocalStorage(true);
          return readLocalQuotations(company.id);
        }
        throw fetchError;
      }

      setIsUsingLocalStorage(false);
      return data as Quotation[];
    },
    enabled: !!company?.id,
  });

  const createQuotation = useMutation({
    mutationFn: async (quotationData: CreateQuotationData) => {
      if (!company?.id) throw new Error('No company found');

      const { items, ...quotationFields } = quotationData;

      const { data: quotation, error: quotationError } = await supabase
        .from('quotations')
        .insert([{ ...quotationFields, company_id: company.id }])
        .select()
        .single();

      if (quotationError) {
        if (isMissingQuotationsTableError(quotationError)) {
          setIsUsingLocalStorage(true);
          const now = new Date().toISOString();
          const newId = crypto.randomUUID();
          const newQuotation: Quotation = {
            id: newId,
            company_id: company.id,
            quotation_number: quotationFields.quotation_number,
            client_name: quotationFields.client_name,
            client_email: quotationFields.client_email || null,
            client_address: quotationFields.client_address || null,
            client_phone: quotationFields.client_phone || null,
            issue_date: quotationFields.issue_date,
            valid_until: quotationFields.valid_until || null,
            status: quotationFields.status,
            subtotal: quotationFields.subtotal,
            tax_rate: quotationFields.tax_rate,
            tax_amount: quotationFields.tax_amount,
            discount_percent: quotationFields.discount_percent,
            discount_amount: quotationFields.discount_amount,
            total: quotationFields.total,
            currency: quotationFields.currency,
            notes: quotationFields.notes || null,
            converted_invoice_id: null,
            created_at: now,
            updated_at: now,
            items: (items || []).map((item, idx) => ({
              ...item,
              id: crypto.randomUUID(),
              quotation_id: newId,
              sort_order: idx,
            })),
          };
          const existing = readLocalQuotations(company.id);
          writeLocalQuotations(company.id, [newQuotation, ...existing]);
          return newQuotation;
        }
        throw quotationError;
      }

      if (items && items.length > 0) {
        const itemsWithQuotationId = items.map((item, index) => ({
          description: item.description,
          quantity: item.quantity,
          unit_price: item.unit_price,
          amount: item.amount,
          quotation_id: quotation.id,
          sort_order: index,
        }));

        const { error: itemsError } = await supabase
          .from('quotation_items')
          .insert(itemsWithQuotationId);

        if (itemsError) throw itemsError;
      }

      return quotation as Quotation;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      toast.success('Quotation created successfully!');
    },
    onError: (err) => {
      toast.error('Failed to create quotation: ' + err.message);
    },
  });

  const updateQuotation = useMutation({
    mutationFn: async (quotationData: UpdateQuotationData) => {
      const { id, items, ...quotationFields } = quotationData;

      const { data: quotation, error: quotationError } = await supabase
        .from('quotations')
        .update(quotationFields)
        .eq('id', id)
        .select()
        .single();

      if (quotationError) {
        if (isMissingQuotationsTableError(quotationError) && company?.id) {
          setIsUsingLocalStorage(true);
          const existing = readLocalQuotations(company.id);
          const now = new Date().toISOString();
          let updatedRecord: Quotation | null = null;
          const next = existing.map((q) => {
            if (q.id !== id) return q;
            updatedRecord = {
              ...q,
              ...quotationFields,
              client_email: quotationFields.client_email || null,
              client_address: quotationFields.client_address || null,
              client_phone: quotationFields.client_phone || null,
              valid_until: quotationFields.valid_until || null,
              notes: quotationFields.notes || null,
              updated_at: now,
              items: (items || []).map((item, idx) => ({
                ...item,
                id: item.id || crypto.randomUUID(),
                quotation_id: id,
                sort_order: idx,
              })),
            };
            return updatedRecord;
          });
          writeLocalQuotations(company.id, next);
          if (!updatedRecord) throw new Error('Quotation not found');
          return updatedRecord;
        }
        throw quotationError;
      }

      const { error: deleteError } = await supabase
        .from('quotation_items')
        .delete()
        .eq('quotation_id', id);

      if (deleteError) throw deleteError;

      if (items && items.length > 0) {
        const itemsWithQuotationId = items.map((item, index) => ({
          description: item.description,
          quantity: item.quantity,
          unit_price: item.unit_price,
          amount: item.amount,
          quotation_id: id,
          sort_order: index,
        }));

        const { error: itemsError } = await supabase
          .from('quotation_items')
          .insert(itemsWithQuotationId);

        if (itemsError) throw itemsError;
      }

      return quotation as Quotation;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      toast.success('Quotation updated successfully!');
    },
    onError: (err) => {
      toast.error('Failed to update quotation: ' + err.message);
    },
  });

  const updateQuotationStatus = useMutation({
    mutationFn: async ({
      id,
      status,
      converted_invoice_id,
    }: {
      id: string;
      status: QuotationStatus;
      converted_invoice_id?: string;
    }) => {
      const updatePayload: { status: QuotationStatus; converted_invoice_id?: string } = { status };
      if (converted_invoice_id) {
        updatePayload.converted_invoice_id = converted_invoice_id;
      }

      const { data, error: updateError } = await supabase
        .from('quotations')
        .update(updatePayload)
        .eq('id', id)
        .select()
        .single();

      if (updateError) {
        if (isMissingQuotationsTableError(updateError) && company?.id) {
          setIsUsingLocalStorage(true);
          const existing = readLocalQuotations(company.id);
          let updated: Quotation | null = null;
          const next = existing.map((q) => {
            if (q.id !== id) return q;
            updated = {
              ...q,
              ...updatePayload,
              updated_at: new Date().toISOString(),
            };
            return updated;
          });
          writeLocalQuotations(company.id, next);
          if (!updated) throw new Error('Quotation not found');
          return updated;
        }
        throw updateError;
      }

      return data as Quotation;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      toast.success('Quotation status updated!');
    },
    onError: (err) => {
      toast.error('Failed to update quotation: ' + err.message);
    },
  });

  const deleteQuotation = useMutation({
    mutationFn: async (id: string) => {
      const { error: deleteError } = await supabase
        .from('quotations')
        .delete()
        .eq('id', id);

      if (deleteError) {
        if (isMissingQuotationsTableError(deleteError) && company?.id) {
          setIsUsingLocalStorage(true);
          const existing = readLocalQuotations(company.id);
          writeLocalQuotations(
            company.id,
            existing.filter((q) => q.id !== id)
          );
          return;
        }
        throw deleteError;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      toast.success('Quotation deleted!');
    },
    onError: (err) => {
      toast.error('Failed to delete quotation: ' + err.message);
    },
  });

  const getQuotationWithItems = useCallback(
    async (quotationId: string): Promise<Quotation | null> => {
      const { data: quotation, error: quotationError } = await supabase
        .from('quotations')
        .select('*')
        .eq('id', quotationId)
        .single();

      if (quotationError) {
        if (isMissingQuotationsTableError(quotationError) && company?.id) {
          setIsUsingLocalStorage(true);
          const found = readLocalQuotations(company.id).find((q) => q.id === quotationId);
          if (!found) {
            toast.error('Failed to load quotation');
            return null;
          }
          return found;
        }
        toast.error('Failed to load quotation');
        return null;
      }

      const { data: items, error: itemsError } = await supabase
        .from('quotation_items')
        .select('*')
        .eq('quotation_id', quotationId)
        .order('sort_order');

      if (itemsError) {
        toast.error('Failed to load quotation items');
        return null;
      }

      return { ...quotation, items } as Quotation;
    },
    [company?.id]
  );

  const convertToInvoice = useMutation({
    mutationFn: async (quotationId: string) => {
      if (!company?.id) throw new Error('No company found');

      const fullQuotation = await getQuotationWithItems(quotationId);
      if (!fullQuotation) throw new Error('Quotation not found');

      const invoiceNumber = generateInvoiceNumber();
      const today = new Date().toISOString().split('T')[0];

      const { data: invoice, error: invoiceError } = await supabase
        .from('invoices')
        .insert([
          {
            company_id: company.id,
            invoice_number: invoiceNumber,
            client_name: fullQuotation.client_name,
            client_email: fullQuotation.client_email,
            client_address: fullQuotation.client_address,
            client_phone: fullQuotation.client_phone,
            issue_date: today,
            due_date: null,
            status: 'draft',
            subtotal: fullQuotation.subtotal,
            tax_rate: fullQuotation.tax_rate,
            tax_amount: fullQuotation.tax_amount,
            discount_percent: fullQuotation.discount_percent,
            discount_amount: fullQuotation.discount_amount,
            total: fullQuotation.total,
            currency: fullQuotation.currency,
            notes: fullQuotation.notes,
          },
        ])
        .select()
        .single();

      if (invoiceError) throw invoiceError;

      const quotationItems = fullQuotation.items || [];
      if (quotationItems.length > 0) {
        const invoiceItems: Omit<InvoiceItem, 'id'>[] = quotationItems.map((item, index) => ({
          invoice_id: invoice.id,
          description: item.description,
          quantity: Number(item.quantity),
          unit_price: Number(item.unit_price),
          amount: Number(item.amount),
          sort_order: index,
        }));

        const { error: itemsError } = await supabase
          .from('invoice_items')
          .insert(invoiceItems);

        if (itemsError) throw itemsError;
      }

      await updateQuotationStatus.mutateAsync({
        id: quotationId,
        status: 'converted',
        converted_invoice_id: invoice.id,
      });

      return invoice;
    },
    onSuccess: (invoice) => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['quotations'] });
      toast.success(`Converted to invoice ${invoice.invoice_number}!`);
    },
    onError: (err) => {
      toast.error('Failed to convert quotation: ' + err.message);
    },
  });

  const generateQuotationNumber = useCallback((): string => {
    const prefix = 'QUO';
    const startNumber = 1;

    if (!quotations || quotations.length === 0) {
      return `${prefix}-${String(startNumber).padStart(4, '0')}`;
    }

    const quotationNumbers = quotations
      .filter((q) => q.quotation_number.startsWith(`${prefix}-`))
      .map((q) => {
        const parts = q.quotation_number.split('-');
        const num = parseInt(parts[parts.length - 1], 10);
        return isNaN(num) ? 0 : num;
      });

    const maxNumber = quotationNumbers.length > 0 ? Math.max(...quotationNumbers) : startNumber - 1;
    const nextNumber = Math.max(maxNumber + 1, startNumber);

    return `${prefix}-${String(nextNumber).padStart(4, '0')}`;
  }, [quotations]);

  return {
    quotations,
    isLoading,
    error,
    isUsingLocalStorage,
    createQuotation,
    updateQuotation,
    updateQuotationStatus,
    deleteQuotation,
    getQuotationWithItems,
    convertToInvoice,
    generateQuotationNumber,
  };
}
