import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from 'next-themes';
import { TooltipProvider } from '@/components/ui/tooltip';
import FreeInvoice, { GUEST_INVOICE_USED_KEY } from '@/pages/FreeInvoice';

const mockDownloadPdf = vi.fn().mockResolvedValue(undefined);
vi.mock('@/lib/generateInvoicePdf', () => ({
  downloadInvoicePdf: (...args: unknown[]) => mockDownloadPdf(...args),
}));

beforeAll(() => {
  global.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView = vi.fn();
});

function renderFreeInvoice() {
  return render(
    <ThemeProvider attribute="class" defaultTheme="light">
      <TooltipProvider>
        <MemoryRouter>
          <FreeInvoice />
        </MemoryRouter>
      </TooltipProvider>
    </ThemeProvider>
  );
}

describe('FreeInvoice guest mode', () => {
  beforeEach(() => {
    localStorage.clear();
    mockDownloadPdf.mockClear();
  });

  it('allows creating and downloading 1 free invoice without sign-in, then locks further exports', async () => {
    renderFreeInvoice();

    expect(screen.getByText('Create Your Free Invoice')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Company \/ Your Name/i), {
      target: { value: 'Guest Studio' },
    });
    fireEvent.change(screen.getByLabelText(/Client Name/i), {
      target: { value: 'First Client' },
    });
    fireEvent.change(screen.getByPlaceholderText('Description'), {
      target: { value: 'Logo Design' },
    });
    fireEvent.change(screen.getByPlaceholderText('Price'), {
      target: { value: '300' },
    });

    const downloadBtn = screen.getByRole('button', { name: /Download Free PDF/i });
    fireEvent.click(downloadBtn);

    await waitFor(() => expect(mockDownloadPdf).toHaveBeenCalledTimes(1));
    expect(localStorage.getItem(GUEST_INVOICE_USED_KEY)).toBe('true');
    expect(screen.getByText('Your 1 free invoice has been exported!')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Free Limit Used/i })).toBeDisabled();
  });

  it('shows the sign-up gate on revisit when the 1 free guest invoice was already used', () => {
    localStorage.setItem(GUEST_INVOICE_USED_KEY, 'true');
    renderFreeInvoice();

    expect(screen.getByText('Free Guest Invoice Used')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign Up Free for Unlimited/i })).toBeInTheDocument();
  });
});
