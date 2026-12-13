import { useCallback, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Keyboard, FilePlus2, FileBadge2, Search } from 'lucide-react';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { AppSidebar } from './AppSidebar';
import { ThemeToggle } from './ThemeToggle';
import { CommandPalette, ShortcutsDialog } from './CommandPalette';
import { useGlobalShortcuts } from '@/hooks/useKeyboardShortcuts';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const navigate = useNavigate();
  const [commandOpen, setCommandOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const handleOpenCommand = useCallback(() => setCommandOpen((prev) => !prev), []);
  const handleOpenShortcuts = useCallback(() => setShortcutsOpen(true), []);
  const handleNavigate = useCallback((path: string) => navigate(path), [navigate]);

  useGlobalShortcuts({
    onOpenCommandPalette: handleOpenCommand,
    onOpenShortcutsHelp: handleOpenShortcuts,
    onNavigate: handleNavigate,
  });

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <div className="no-print">
          <AppSidebar />
        </div>
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 flex items-center justify-between gap-3 border-b border-border px-3 sm:px-6 bg-card/85 backdrop-blur supports-[backdrop-filter]:bg-card/70 sticky top-0 z-40 no-print">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <SidebarTrigger />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCommandOpen(true)}
                className="h-9 w-44 sm:w-64 justify-between text-muted-foreground font-normal bg-background/70 hover:bg-accent/50"
              >
                <span className="flex items-center gap-2 truncate">
                  <Search className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate text-xs sm:text-sm">Search or jump...</span>
                </span>
                <kbd className="hidden sm:inline-flex h-5 items-center gap-0.5 rounded border border-border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
                  Ctrl K
                </kbd>
              </Button>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <Link to="/create-quotation" className="hidden md:inline-flex">
                <Button variant="ghost" size="sm" className="group h-8 gap-1.5 text-xs transition-all active:scale-95">
                  <FileBadge2 className="h-3.5 w-3.5 transition-transform duration-200 group-hover:scale-110" />
                  Quote
                </Button>
              </Link>
              <Link to="/create-invoice" className="hidden md:inline-flex">
                <Button size="sm" className="group h-8 gap-1.5 text-xs transition-all active:scale-95">
                  <FilePlus2 className="h-3.5 w-3.5 transition-transform duration-200 group-hover:scale-110" />
                  Invoice
                </Button>
              </Link>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="group h-8 w-8 text-muted-foreground hover:text-foreground transition-colors"
                    onClick={() => setShortcutsOpen(true)}
                    aria-label="Keyboard shortcuts"
                  >
                    <Keyboard className="h-4 w-4 transition-transform duration-200 group-hover:scale-110" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Keyboard shortcuts (?)</TooltipContent>
              </Tooltip>
              <ThemeToggle />
            </div>
          </header>
          <main className="flex-1 p-3 sm:p-6 bg-background overflow-auto">
            {children}
          </main>
        </div>
      </div>

      <CommandPalette
        open={commandOpen}
        onOpenChange={setCommandOpen}
        onOpenShortcuts={() => setShortcutsOpen(true)}
      />
      <ShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
    </SidebarProvider>
  );
}
