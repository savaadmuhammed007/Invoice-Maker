-- Add optional invoice_template and invoice_color_theme preferences to companies table
ALTER TABLE public.companies
ADD COLUMN IF NOT EXISTS invoice_template TEXT DEFAULT 'classic-indigo',
ADD COLUMN IF NOT EXISTS invoice_color_theme TEXT DEFAULT 'auto';
