import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useCompany } from './useCompany';
import {
  DEFAULT_COLOR_THEME_ID,
  DEFAULT_TEMPLATE_ID,
  TEMPLATE_COLOR_THEMES,
  getInvoiceTemplate,
  getStoredColorTheme,
  getStoredInvoiceTemplate,
  isInvoiceTemplateId,
  isTemplateColorId,
  setStoredColorTheme,
  setStoredInvoiceTemplate,
  type InvoiceTemplateId,
  type TemplateColorId,
} from '@/lib/invoiceTemplates';
import { toast } from 'sonner';

export function useInvoiceTemplate() {
  const { company } = useCompany();
  const queryClient = useQueryClient();

  const { data: templateId = DEFAULT_TEMPLATE_ID } = useQuery({
    queryKey: ['invoice-template', company?.id ?? 'default'],
    queryFn: async (): Promise<InvoiceTemplateId> => {
      const dbTemplate = (company as { invoice_template?: string } | null)?.invoice_template;
      if (isInvoiceTemplateId(dbTemplate)) {
        setStoredInvoiceTemplate(dbTemplate, company?.id);
        return dbTemplate;
      }
      return getStoredInvoiceTemplate(company?.id);
    },
    initialData: () => getStoredInvoiceTemplate(company?.id),
  });

  const { data: colorThemeId = DEFAULT_COLOR_THEME_ID } = useQuery({
    queryKey: ['invoice-template-color', company?.id ?? 'default'],
    queryFn: async (): Promise<TemplateColorId> => {
      const dbColor = (company as { invoice_color_theme?: string } | null)?.invoice_color_theme;
      if (isTemplateColorId(dbColor)) {
        setStoredColorTheme(dbColor, company?.id);
        return dbColor;
      }
      return getStoredColorTheme(company?.id);
    },
    initialData: () => getStoredColorTheme(company?.id),
  });

  const selectTemplate = useMutation({
    mutationFn: async (nextTemplateId: InvoiceTemplateId) => {
      setStoredInvoiceTemplate(nextTemplateId, company?.id);

      if (company?.id) {
        const { error } = await supabase
          .from('companies')
          .update({ invoice_template: nextTemplateId } as never)
          .eq('id', company.id);

        if (error) {
          const msg = (error.message || '').toLowerCase();
          const isMissingColumn =
            error.code === 'PGRST204' ||
            error.code === '42703' ||
            msg.includes('invoice_template');
          if (!isMissingColumn) {
            throw error;
          }
        }
      }

      return nextTemplateId;
    },
    onSuccess: (nextTemplateId) => {
      queryClient.setQueryData(
        ['invoice-template', company?.id ?? 'default'],
        nextTemplateId
      );
      const template = getInvoiceTemplate(nextTemplateId);
      toast.success(`Template set to "${template.name}"`);
    },
    onError: (err) => {
      toast.error('Failed to update template: ' + err.message);
    },
  });

  const selectColorTheme = useMutation({
    mutationFn: async (nextColorId: TemplateColorId) => {
      setStoredColorTheme(nextColorId, company?.id);

      if (company?.id) {
        const { error } = await supabase
          .from('companies')
          .update({ invoice_color_theme: nextColorId } as never)
          .eq('id', company.id);

        if (error) {
          const msg = (error.message || '').toLowerCase();
          const isMissingColumn =
            error.code === 'PGRST204' ||
            error.code === '42703' ||
            msg.includes('invoice_color_theme');
          if (!isMissingColumn) {
            throw error;
          }
        }
      }

      return nextColorId;
    },
    onSuccess: (nextColorId) => {
      queryClient.setQueryData(
        ['invoice-template-color', company?.id ?? 'default'],
        nextColorId
      );
      const color = TEMPLATE_COLOR_THEMES.find((c) => c.id === nextColorId);
      toast.success(`Color theme set to "${color?.name || nextColorId}"`);
    },
    onError: (err) => {
      toast.error('Failed to update color theme: ' + err.message);
    },
  });

  return {
    templateId,
    template: getInvoiceTemplate(templateId),
    colorThemeId,
    setTemplate: selectTemplate.mutateAsync,
    setColorTheme: selectColorTheme.mutateAsync,
    isUpdating: selectTemplate.isPending || selectColorTheme.isPending,
  };
}
