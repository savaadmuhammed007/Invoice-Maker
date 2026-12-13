import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ThemeProvider } from 'next-themes';
import { TooltipProvider } from '@/components/ui/tooltip';
import Landing from '@/pages/Landing';
import { CURRENCIES } from '@/lib/constants';

function renderLanding() {
  return render(
    <ThemeProvider attribute="class" defaultTheme="light">
      <TooltipProvider>
        <MemoryRouter>
          <Landing />
        </MemoryRouter>
      </TooltipProvider>
    </ThemeProvider>
  );
}

describe('Landing page', () => {
  it('displays accurate currency/template counts and interactive demo tabs', () => {
    renderLanding();

    expect(screen.getByText(`${CURRENCIES.length}`)).toBeInTheDocument();
    expect(screen.getByText(`${CURRENCIES.length} Searchable Currencies`)).toBeInTheDocument();
    expect(screen.getByText('6 Styles')).toBeInTheDocument();

    // Switch studio demo to Quotation & Swiss Minimal
    fireEvent.click(screen.getByRole('button', { name: 'Quotation' }));
    expect(screen.getByText('QUOTATION')).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button', { name: /Swiss Minimal/i })[0]);
    expect(screen.getByText('Document No.')).toBeInTheDocument();

    // Switch to Analytics View and Ctrl+K Search tabs
    fireEvent.click(screen.getByRole('button', { name: 'Analytics View' }));
    expect(screen.getByText('Quotation Conversion Funnel')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Ctrl+K Search' }));
    expect(screen.getByText('Matching Invoices & Quotations')).toBeInTheDocument();
  });

  it('opens the interactive DemoModal when clicking Interactive Demo', () => {
    renderLanding();

    fireEvent.click(screen.getByRole('button', { name: /Interactive Demo/i }));
    expect(screen.getByText('Interactive Invoice & Quotation Demo')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Download Sample PDF/i })).toBeInTheDocument();
  });
});
