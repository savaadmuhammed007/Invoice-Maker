import { describe, it, expect, vi, beforeAll } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CurrencySelector } from '@/components/CurrencySelector';

beforeAll(() => {
  global.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView = vi.fn();
});

describe('CurrencySelector', () => {
  it('displays the currently selected currency', () => {
    render(<CurrencySelector value="USD" onValueChange={vi.fn()} />);
    expect(screen.getByRole('combobox')).toHaveTextContent('$ - US Dollar (USD)');
  });

  it('allows searching currencies by code or name and selecting one', () => {
    const onValueChange = vi.fn();
    render(<CurrencySelector value="USD" onValueChange={onValueChange} />);

    fireEvent.click(screen.getByRole('combobox'));

    const searchInput = screen.getByPlaceholderText(/search currency/i);
    fireEvent.change(searchInput, { target: { value: 'INR' } });

    const inrOption = screen.getByText(/Indian Rupee/i);
    expect(inrOption).toBeInTheDocument();
    expect(screen.queryByText(/Euro/i)).not.toBeInTheDocument();

    fireEvent.click(inrOption);
    expect(onValueChange).toHaveBeenCalledWith('INR');
  });

  it('shows empty state when no currency matches search query', () => {
    render(<CurrencySelector value="USD" onValueChange={vi.fn()} />);

    fireEvent.click(screen.getByRole('combobox'));
    const searchInput = screen.getByPlaceholderText(/search currency/i);
    fireEvent.change(searchInput, { target: { value: 'NONEXISTENTCURRENCY' } });

    expect(screen.getByText('No currency found.')).toBeInTheDocument();
  });
});
