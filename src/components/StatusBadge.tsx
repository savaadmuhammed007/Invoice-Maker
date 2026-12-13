import { cn } from '@/lib/utils';
import type { DocumentStatus } from '@/lib/constants';

interface StatusBadgeProps {
  status: DocumentStatus;
  className?: string;
}

const statusConfig: Record<DocumentStatus, { label: string; className: string }> = {
  draft: { label: 'Draft', className: 'status-draft' },
  sent: { label: 'Sent', className: 'status-sent' },
  paid: { label: 'Paid', className: 'status-paid' },
  unpaid: { label: 'Unpaid', className: 'status-unpaid' },
  overdue: { label: 'Overdue', className: 'status-overdue' },
  accepted: { label: 'Accepted', className: 'status-paid' },
  declined: { label: 'Declined', className: 'status-overdue' },
  expired: { label: 'Expired', className: 'status-unpaid' },
  converted: { label: 'Converted', className: 'status-converted' },
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = statusConfig[status] ?? { label: status, className: 'status-draft' };
  
  return (
    <span className={cn('status-badge', config.className, className)}>
      {config.label}
    </span>
  );
}
