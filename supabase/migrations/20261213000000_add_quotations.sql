-- Create quotation status enum
CREATE TYPE public.quotation_status AS ENUM ('draft', 'sent', 'accepted', 'declined', 'expired', 'converted');

-- Create quotations table
CREATE TABLE public.quotations (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
    quotation_number TEXT NOT NULL,
    client_name TEXT NOT NULL,
    client_email TEXT,
    client_address TEXT,
    client_phone TEXT,
    issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
    valid_until DATE,
    status public.quotation_status NOT NULL DEFAULT 'draft',
    subtotal DECIMAL(12,2) NOT NULL DEFAULT 0,
    tax_rate DECIMAL(5,2) DEFAULT 0,
    tax_amount DECIMAL(12,2) DEFAULT 0,
    discount_percent DECIMAL(5,2) DEFAULT 0,
    discount_amount DECIMAL(12,2) DEFAULT 0,
    total DECIMAL(12,2) NOT NULL DEFAULT 0,
    currency TEXT DEFAULT 'USD',
    notes TEXT,
    converted_invoice_id UUID REFERENCES public.invoices(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create quotation items table
CREATE TABLE public.quotation_items (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    quotation_id UUID NOT NULL REFERENCES public.quotations(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    quantity DECIMAL(10,2) NOT NULL DEFAULT 1,
    unit_price DECIMAL(12,2) NOT NULL DEFAULT 0,
    amount DECIMAL(12,2) NOT NULL DEFAULT 0,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.quotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotation_items ENABLE ROW LEVEL SECURITY;

-- RLS policies for quotations (through company ownership)
CREATE POLICY "Users can view their own quotations" ON public.quotations
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.companies
            WHERE companies.id = quotations.company_id
            AND companies.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can create quotations for their company" ON public.quotations
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.companies
            WHERE companies.id = company_id
            AND companies.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update their own quotations" ON public.quotations
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.companies
            WHERE companies.id = quotations.company_id
            AND companies.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete their own quotations" ON public.quotations
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.companies
            WHERE companies.id = quotations.company_id
            AND companies.user_id = auth.uid()
        )
    );

-- RLS policies for quotation items (through quotation ownership)
CREATE POLICY "Users can view their own quotation items" ON public.quotation_items
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.quotations
            JOIN public.companies ON companies.id = quotations.company_id
            WHERE quotations.id = quotation_items.quotation_id
            AND companies.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can create quotation items for their quotations" ON public.quotation_items
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.quotations
            JOIN public.companies ON companies.id = quotations.company_id
            WHERE quotations.id = quotation_id
            AND companies.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update their own quotation items" ON public.quotation_items
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.quotations
            JOIN public.companies ON companies.id = quotations.company_id
            WHERE quotations.id = quotation_items.quotation_id
            AND companies.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete their own quotation items" ON public.quotation_items
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.quotations
            JOIN public.companies ON companies.id = quotations.company_id
            WHERE quotations.id = quotation_items.quotation_id
            AND companies.user_id = auth.uid()
        )
    );

-- Add trigger for updated_at
CREATE TRIGGER update_quotations_updated_at
    BEFORE UPDATE ON public.quotations
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
