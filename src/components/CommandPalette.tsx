import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from 'next-themes';
import {
  LayoutDashboard,
  FileText,
  Plus,
  ClipboardList,
  FilePlus,
  BarChart3,
  Settings,
  SunMoon,
  Keyboard,
} from 'lucide-react';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from '@/components/ui/command';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { StatusBadge } from '@/components/StatusBadge';
import { getCurrencySymbol } from '@/lib/constants';
import { useInvoices } from '@/hooks/useInvoices';
import { useQuotations } from '@/hooks/useQuotations';
import { APP_SHORTCUTS } from '@/hooks/useKeyboardShortcuts';

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenShortcuts: () => void;
}

export function CommandPalette({
  open,
  onOpenChange,
  onOpenShortcuts,
}: CommandPaletteProps) {
  const navigate = useNavigate();
  const { resolvedTheme, setTheme } = useTheme();
  const { invoices } = useInvoices();
  const { quotations } = useQuotations();
  const [search, setSearch] = useState('');

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setSearch('');
    }
    onOpenChange(nextOpen);
  };

  const go = (path: string) => {
    handleOpenChange(false);
    navigate(path);
  };

  const query = search.trim().toLowerCase();

  const visibleInvoices = useMemo(() => {
    const list = invoices || [];
    if (!query) return list.slice(0, 5);
    return list
      .filter(
        (inv) =>
          inv.invoice_number.toLowerCase().includes(query) ||
          inv.client_name.toLowerCase().includes(query) ||
          (inv.client_email || '').toLowerCase().includes(query) ||
          inv.status.toLowerCase().includes(query)
      )
      .slice(0, 15);
  }, [invoices, query]);

  const visibleQuotations = useMemo(() => {
    const list = quotations || [];
    if (!query) return list.slice(0, 5);
    return list
      .filter(
        (q) =>
          q.quotation_number.toLowerCase().includes(query) ||
          q.client_name.toLowerCase().includes(query) ||
          (q.client_email || '').toLowerCase().includes(query) ||
          q.status.toLowerCase().includes(query)
      )
      .slice(0, 15);
  }, [quotations, query]);

  return (
    <CommandDialog open={open} onOpenChange={handleOpenChange}>
      <CommandInput
        placeholder="Search invoices, quotations, or commands..."
        value={search}
        onValueChange={setSearch}
      />
      <CommandList>
        <CommandEmpty>No matching invoices, quotations, or commands found.</CommandEmpty>

        {visibleInvoices.length > 0 && (
          <>
            <CommandGroup heading={query ? 'Matching Invoices' : 'Recent Invoices'}>
              {visibleInvoices.map((inv) => (
                <CommandItem
                  key={`inv-${inv.id}`}
                  value={`invoice ${inv.invoice_number} ${inv.client_name} ${inv.client_email || ''} ${inv.status}`}
                  onSelect={() => go(`/invoices/${inv.id}/edit`)}
                  className="flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <span className="font-medium shrink-0">{inv.invoice_number}</span>
                    <span className="text-muted-foreground truncate">{inv.client_name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-medium tabular-nums text-muted-foreground">
                      {getCurrencySymbol(inv.currency)}{Number(inv.total).toFixed(2)}
                    </span>
                    <StatusBadge status={inv.status} />
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        {visibleQuotations.length > 0 && (
          <>
            <CommandGroup heading={query ? 'Matching Quotations' : 'Recent Quotations'}>
              {visibleQuotations.map((q) => (
                <CommandItem
                  key={`quo-${q.id}`}
                  value={`quotation ${q.quotation_number} ${q.client_name} ${q.client_email || ''} ${q.status}`}
                  onSelect={() => go(`/quotations/${q.id}/edit`)}
                  className="flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <ClipboardList className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <span className="font-medium shrink-0">{q.quotation_number}</span>
                    <span className="text-muted-foreground truncate">{q.client_name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-medium tabular-nums text-muted-foreground">
                      {getCurrencySymbol(q.currency)}{Number(q.total).toFixed(2)}
                    </span>
                    <StatusBadge status={q.status} />
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
          </>
        )}

        <CommandGroup heading="Create">
          <CommandItem onSelect={() => go('/create-invoice')}>
            <Plus className="mr-2 h-4 w-4" />
            <span>New Invoice</span>
            <CommandShortcut>C I</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => go('/create-quotation')}>
            <FilePlus className="mr-2 h-4 w-4" />
            <span>New Quotation</span>
            <CommandShortcut>C Q</CommandShortcut>
          </CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Navigate">
          <CommandItem onSelect={() => go('/dashboard')}>
            <LayoutDashboard className="mr-2 h-4 w-4" />
            <span>Dashboard</span>
            <CommandShortcut>G D</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => go('/invoices')}>
            <FileText className="mr-2 h-4 w-4" />
            <span>All Invoices</span>
            <CommandShortcut>G I</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => go('/quotations')}>
            <ClipboardList className="mr-2 h-4 w-4" />
            <span>All Quotations</span>
            <CommandShortcut>G Q</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => go('/analytics')}>
            <BarChart3 className="mr-2 h-4 w-4" />
            <span>Analytics</span>
            <CommandShortcut>G A</CommandShortcut>
          </CommandItem>
          <CommandItem onSelect={() => go('/settings')}>
            <Settings className="mr-2 h-4 w-4" />
            <span>Company Settings</span>
            <CommandShortcut>G S</CommandShortcut>
          </CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading="Preferences & Help">
          <CommandItem
            onSelect={() => {
              setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
              handleOpenChange(false);
            }}
          >
            <SunMoon className="mr-2 h-4 w-4" />
            <span>Toggle Light / Dark Theme</span>
          </CommandItem>
          <CommandItem
            onSelect={() => {
              handleOpenChange(false);
              onOpenShortcuts();
            }}
          >
            <Keyboard className="mr-2 h-4 w-4" />
            <span>Keyboard Shortcuts</span>
            <CommandShortcut>?</CommandShortcut>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}

interface ShortcutsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ShortcutsDialog({ open, onOpenChange }: ShortcutsDialogProps) {
  const categories = ['Actions', 'Navigation', 'Editor'] as const;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Keyboard className="h-5 w-5 text-primary" />
            Keyboard Shortcuts
          </DialogTitle>
          <DialogDescription>
            Use these shortcuts to navigate and edit faster across InvoPilot.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 pt-2 max-h-[65vh] overflow-y-auto pr-1">
          {categories.map((category) => (
            <div key={category} className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {category}
              </h3>
              <div className="divide-y divide-border rounded-lg border border-border bg-muted/20">
                {APP_SHORTCUTS.filter((s) => s.category === category).map((shortcut) => (
                  <div
                    key={shortcut.description}
                    className="flex items-center justify-between px-3 py-2 text-sm"
                  >
                    <span className="text-foreground">{shortcut.description}</span>
                    <div className="flex items-center gap-1">
                      {shortcut.keys.map((k, idx) => (
                        <span key={k + idx} className="flex items-center gap-1">
                          <kbd className="inline-flex h-6 min-w-[24px] items-center justify-center rounded border border-border bg-background px-1.5 font-mono text-[11px] font-medium text-foreground shadow-sm">
                            {k}
                          </kbd>
                          {idx < shortcut.keys.length - 1 && (
                            <span className="text-[11px] text-muted-foreground">+</span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
