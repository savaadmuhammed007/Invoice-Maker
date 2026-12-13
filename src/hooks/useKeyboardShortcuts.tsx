import { useEffect, useRef } from 'react';

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
  if (target.isContentEditable) return true;
  return Boolean(target.closest('[contenteditable="true"]'));
}

export interface ShortcutDefinition {
  keys: string[];
  description: string;
  category: 'Navigation' | 'Actions' | 'Editor';
}

export const APP_SHORTCUTS: ShortcutDefinition[] = [
  { keys: ['Ctrl', 'K'], description: 'Search invoices, quotes, or commands', category: 'Actions' },
  { keys: ['?'], description: 'Show keyboard shortcuts', category: 'Actions' },
  { keys: ['/'], description: 'Focus search on list pages', category: 'Actions' },
  { keys: ['G', 'D'], description: 'Go to Dashboard', category: 'Navigation' },
  { keys: ['G', 'I'], description: 'Go to All Invoices', category: 'Navigation' },
  { keys: ['G', 'Q'], description: 'Go to All Quotations', category: 'Navigation' },
  { keys: ['G', 'A'], description: 'Go to Analytics', category: 'Navigation' },
  { keys: ['G', 'S'], description: 'Go to Settings', category: 'Navigation' },
  { keys: ['C', 'I'], description: 'Create new Invoice', category: 'Navigation' },
  { keys: ['C', 'Q'], description: 'Create new Quotation', category: 'Navigation' },
  { keys: ['Ctrl', 'S'], description: 'Save invoice or quotation', category: 'Editor' },
  { keys: ['Alt', 'I'], description: 'Add a new line item', category: 'Editor' },
  { keys: ['Alt', 'P'], description: 'Print document', category: 'Editor' },
  { keys: ['Alt', 'D'], description: 'Download PDF', category: 'Editor' },
];

interface UseGlobalShortcutsOptions {
  onOpenCommandPalette: () => void;
  onOpenShortcutsHelp: () => void;
  onNavigate: (path: string) => void;
}

/**
 * Registers app-wide keyboard shortcuts including Ctrl/Cmd+K, ?, and two-key sequences (g+d, c+i, etc.).
 */
export function useGlobalShortcuts({
  onOpenCommandPalette,
  onOpenShortcutsHelp,
  onNavigate,
}: UseGlobalShortcutsOptions) {
  const pendingPrefixRef = useRef<{ key: string; expiresAt: number } | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+K / Cmd+K always opens command palette
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenCommandPalette();
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isEditableTarget(e.target)) return;

      const key = e.key.toLowerCase();
      const now = Date.now();

      if (e.key === '?' || (e.shiftKey && key === '/')) {
        e.preventDefault();
        pendingPrefixRef.current = null;
        onOpenShortcutsHelp();
        return;
      }

      const pending = pendingPrefixRef.current;
      if (pending && now <= pending.expiresAt) {
        pendingPrefixRef.current = null;
        if (pending.key === 'g') {
          const routes: Record<string, string> = {
            d: '/dashboard',
            i: '/invoices',
            q: '/quotations',
            a: '/analytics',
            s: '/settings',
          };
          if (routes[key]) {
            e.preventDefault();
            onNavigate(routes[key]);
          }
          return;
        }
        if (pending.key === 'c') {
          const createRoutes: Record<string, string> = {
            i: '/create-invoice',
            q: '/create-quotation',
          };
          if (createRoutes[key]) {
            e.preventDefault();
            onNavigate(createRoutes[key]);
          }
          return;
        }
      }

      if (key === 'g' || key === 'c') {
        pendingPrefixRef.current = { key, expiresAt: now + 900 };
      } else {
        pendingPrefixRef.current = null;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onOpenCommandPalette, onOpenShortcutsHelp, onNavigate]);
}
