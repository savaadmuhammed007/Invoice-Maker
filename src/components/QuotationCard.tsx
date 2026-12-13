import { format } from 'date-fns';
import {
  MoreHorizontal,
  Eye,
  Trash2,
  Download,
  Pencil,
  CheckCircle,
  ArrowRightLeft,
  ClipboardCheck,
  Mail,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { StatusBadge } from './StatusBadge';
import { getCurrencySymbol, type QuotationStatus } from '@/lib/constants';
import type { Quotation } from '@/hooks/useQuotations';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';

interface QuotationCardProps {
  quotation: Quotation;
  onView: (quotation: Quotation) => void;
  onDelete: (quotation: Quotation) => void;
  onDownload: (quotation: Quotation) => void;
  onSendEmail?: (quotation: Quotation) => void;
  onStatusChange: (quotation: Quotation, status: QuotationStatus) => void;
  onConvertToInvoice: (quotation: Quotation) => void;
}

export function QuotationCard({
  quotation,
  onView,
  onDelete,
  onDownload,
  onSendEmail,
  onStatusChange,
  onConvertToInvoice,
}: QuotationCardProps) {
  const navigate = useNavigate();
  const currencySymbol = getCurrencySymbol(quotation.currency);
  const isConverted = quotation.status === 'converted';
  const isAccepted = quotation.status === 'accepted';

  const handleEdit = () => {
    navigate(`/quotations/${quotation.id}/edit`);
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onView(quotation)}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onView(quotation);
        }
      }}
      className="group invoice-card animate-card-enter cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-400 transition-transform duration-200 group-hover:scale-105">
            <ClipboardCheck className="h-4 w-4" />
          </div>
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h3 className="font-semibold text-foreground">{quotation.quotation_number}</h3>
              <StatusBadge status={quotation.status} />
            </div>
            <p className="text-sm text-muted-foreground truncate">{quotation.client_name}</p>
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
            <DropdownMenuItem onClick={() => onView(quotation)}>
              <Eye className="mr-2 h-4 w-4" />
              View
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleEdit}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onDownload(quotation)}>
              <Download className="mr-2 h-4 w-4" />
              Download PDF
            </DropdownMenuItem>
            {onSendEmail && (
              <DropdownMenuItem onClick={() => onSendEmail(quotation)}>
                <Mail className="mr-2 h-4 w-4" />
                Send Email
              </DropdownMenuItem>
            )}
            {!isConverted && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => onStatusChange(quotation, isAccepted ? 'sent' : 'accepted')}
                >
                  <CheckCircle className="mr-2 h-4 w-4" />
                  {isAccepted ? 'Mark as Sent' : 'Mark as Accepted'}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onConvertToInvoice(quotation)}>
                  <ArrowRightLeft className="mr-2 h-4 w-4" />
                  Convert to Invoice
                </DropdownMenuItem>
              </>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => onDelete(quotation)}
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
            {format(new Date(quotation.issue_date), 'MMM dd, yyyy')}
          </p>
        </div>

        {quotation.valid_until && (
          <div className="space-y-1 text-right">
            <p className="text-xs text-muted-foreground">Valid Until</p>
            <p className="text-sm font-medium">
              {format(new Date(quotation.valid_until), 'MMM dd, yyyy')}
            </p>
          </div>
        )}
      </div>

      <div className="mt-4 pt-4 border-t border-border">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Total</span>
          <span className="text-lg font-semibold text-foreground tabular-nums">
            {currencySymbol}{Number(quotation.total).toFixed(2)}
          </span>
        </div>
      </div>
    </div>
  );
}
