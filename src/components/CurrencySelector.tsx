import { useState } from 'react';
import { Check, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { CURRENCIES } from '@/lib/constants';

interface CurrencySelectorProps {
  value: string;
  onValueChange: (value: string) => void;
  id?: string;
  disabled?: boolean;
}

/**
 * Searchable currency combobox supporting search by currency code, name, or symbol.
 */
export function CurrencySelector({
  value,
  onValueChange,
  id,
  disabled,
}: CurrencySelectorProps) {
  const [open, setOpen] = useState(false);

  const selectedCurrency = CURRENCIES.find((c) => c.code === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className="w-full justify-between font-normal"
        >
          <span className="truncate">
            {selectedCurrency
              ? `${selectedCurrency.symbol} - ${selectedCurrency.name} (${selectedCurrency.code})`
              : 'Select currency...'}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[--radix-popover-trigger-width] min-w-[280px] p-0"
        align="start"
      >
        <Command>
          <CommandInput placeholder="Search currency (code, name, symbol)..." />
          <CommandList>
            <CommandEmpty>No currency found.</CommandEmpty>
            <CommandGroup>
              {CURRENCIES.map((currency) => (
                <CommandItem
                  key={currency.code}
                  value={`${currency.code} ${currency.name} ${currency.symbol}`}
                  onSelect={() => {
                    onValueChange(currency.code);
                    setOpen(false);
                  }}
                >
                  <Check
                    className={cn(
                      'mr-2 h-4 w-4 shrink-0',
                      value === currency.code ? 'opacity-100' : 'opacity-0'
                    )}
                  />
                  <span className="mr-2 font-mono text-xs text-muted-foreground w-9 shrink-0">
                    {currency.code}
                  </span>
                  <span className="truncate">
                    {currency.symbol} - {currency.name}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
