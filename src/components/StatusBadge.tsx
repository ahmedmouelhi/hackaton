import { cn } from '@/lib/utils';
import type { Status } from '@/types';

const statusConfig: Record<string, { bg: string; text: string; dot: string; label: string }> = {
  ready: { bg: 'bg-[#DCFCE7]', text: 'text-[#166534]', dot: 'bg-[#22c55e]', label: 'Ready' },
  in_repair: { bg: 'bg-[#FFEDD5]', text: 'text-[#9A3412]', dot: 'bg-[#f97316]', label: 'In Repair' },
  waiting_parts: { bg: 'bg-[#FFEDD5]', text: 'text-[#9A3412]', dot: 'bg-[#f97316]', label: 'Waiting Parts' },
  inprogress: { bg: 'bg-[#FFEDD5]', text: 'text-[#9A3412]', dot: 'bg-[#f97316]', label: 'In Progress' },
  urgent: { bg: 'bg-[#FEE2E2]', text: 'text-[#991B1B]', dot: 'bg-[#ef4444]', label: 'Urgent' },
  received: { bg: 'bg-[#DBEAFE]', text: 'text-[#1E40AF]', dot: 'bg-[#3b82f6]', label: 'Received' },
  in_diagnosis: { bg: 'bg-[#F3E8FF]', text: 'text-[#6B21A8]', dot: 'bg-[#a855f7]', label: 'In Diagnosis' },
  delivered: { bg: 'bg-[#DCFCE7]', text: 'text-[#166534]', dot: 'bg-[#22c55e]', label: 'Delivered' },
};

interface StatusBadgeProps {
  status: Status | string;
  className?: string;
}

export default function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = statusConfig[status] || statusConfig.received;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-3 py-1 rounded-pill text-xs font-medium',
        config.bg,
        config.text,
        className,
      )}
    >
      <span
        className={cn(
          'w-1.5 h-1.5 rounded-full animate-pulse-dot',
          config.dot,
        )}
      />
      {config.label}
    </span>
  );
}
