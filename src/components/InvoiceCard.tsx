import { format } from 'date-fns';
import { MoreHorizontal, Eye, Trash2, Download, Pencil, CheckCircle, XCircle, Receipt, Mail } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { StatusBadge } from './StatusBadge';
import { getCurrencySymbol } from '@/lib/constants';
import type { Invoice } from '@/hooks/useInvoices';
import type { InvoiceStatus } from '@/lib/constants';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';

interface InvoiceCardProps {
  invoice: Invoice;
  onView: (invoice: Invoice) => void;
  onDelete: (invoice: Invoice) => void;
  onDownload: (invoice: Invoice) => void;
  onSendEmail?: (invoice: Invoice) => void;
  onStatusChange: (invoice: Invoice, status: InvoiceStatus) => void;
}

export function InvoiceCard({ invoice, onView, onDelete, onDownload, onSendEmail, onStatusChange }: InvoiceCardProps) {
  const navigate = useNavigate();
  const currencySymbol = getCurrencySymbol(invoice.currency);
  const isPaid = invoice.status === 'paid';

  const handleEdit = () => {
    navigate(`/invoices/${invoice.id}/edit`);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onView(invoice)}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onView(invoice);
        }
      }}
      className="group invoice-card animate-card-enter cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-transform duration-200 group-hover:scale-105">
            <Receipt className="h-4 w-4" />
          </div>
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h3 className="font-semibold text-foreground">{invoice.invoice_number}</h3>
              <StatusBadge status={invoice.status} />
            </div>
            <p className="text-sm text-muted-foreground truncate">{invoice.client_name}</p>
          </div>
        </div>
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={(e) => e.stopPropagation()}
            >
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
            <DropdownMenuItem onClick={() => onView(invoice)}>
              <Eye className="mr-2 h-4 w-4" />
              View
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleEdit}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onDownload(invoice)}>
              <Download className="mr-2 h-4 w-4" />
              Download PDF
            </DropdownMenuItem>
            {onSendEmail && (
              <DropdownMenuItem onClick={() => onSendEmail(invoice)}>
                <Mail className="mr-2 h-4 w-4" />
                Send Email
              </DropdownMenuItem>
            )}

            <DropdownMenuItem onClick={() => onStatusChange(invoice, isPaid ? 'unpaid' : 'paid')}>
              {isPaid ? (
                <><XCircle className="mr-2 h-4 w-4" />Mark as Unpaid</>
              ) : (
                <><CheckCircle className="mr-2 h-4 w-4" />Mark as Paid</>
              )}
            </DropdownMenuItem>
            <DropdownMenuItem 
              onClick={() => onDelete(invoice)}
              className="text-destructive focus:text-destructive"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="mt-4 flex items-end justify-between">
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">Issue Date</p>
          <p className="text-sm font-medium">
            {format(new Date(invoice.issue_date), 'MMM dd, yyyy')}
          </p>
        </div>
        
        {invoice.due_date && (
          <div className="space-y-1 text-right">
            <p className="text-xs text-muted-foreground">Due Date</p>
            <p className="text-sm font-medium">
              {format(new Date(invoice.due_date), 'MMM dd, yyyy')}
            </p>
          </div>
        )}
      </div>

      <div className="mt-4 pt-4 border-t border-border">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Total</span>
          <span className="text-lg font-semibold text-foreground tabular-nums">
            {currencySymbol}{Number(invoice.total).toFixed(2)}
          </span>
        </div>
      </div>
    </div>
  );
}
