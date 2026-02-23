import React from 'react';
import { DailyReport } from '@/lib/api';
import { CheckCircle, Clock, UserCheck, ShieldCheck, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  report: DailyReport;
}

interface Step {
  label: string;
  detail?: string;
  icon: React.ElementType;
  status: 'done' | 'active' | 'upcoming' | 'rejected';
}

const ReportStatusTimeline: React.FC<Props> = ({ report }) => {
  const s = report.status;
  const isRejected = s === 'rejected';

  const steps: Step[] = [
    {
      label: 'Submitted',
      detail: report.date,
      icon: Clock,
      status: 'done',
    },
    {
      label: 'Supervisor Review',
      detail: report.confirmed_by
        ? `Confirmed by ${report.confirmed_by}`
        : isRejected && report.reject_comment
          ? `Rejected: ${report.reject_comment}`
          : undefined,
      icon: UserCheck,
      status: isRejected
        ? 'rejected'
        : s === 'pending'
          ? 'active'
          : 'done',
    },
    {
      label: 'Admin Approval',
      detail: report.approved_by
        ? `Approved by ${report.approved_by}`
        : report.admin_comment
          ? report.admin_comment
          : undefined,
      icon: ShieldCheck,
      status: isRejected
        ? 'upcoming'
        : s === 'supervisor_confirmed'
          ? 'active'
          : s === 'admin_approved' || s === 'closed'
            ? 'done'
            : 'upcoming',
    },
    {
      label: 'Closed',
      icon: CheckCircle,
      status: s === 'closed' ? 'done' : 'upcoming',
    },
  ];

  const colorMap = {
    done: 'bg-primary text-primary-foreground',
    active: 'bg-warning text-warning-foreground ring-2 ring-warning/40',
    upcoming: 'bg-muted text-muted-foreground',
    rejected: 'bg-destructive text-destructive-foreground',
  };

  const lineColor = {
    done: 'bg-primary',
    active: 'bg-warning',
    upcoming: 'bg-border',
    rejected: 'bg-destructive',
  };

  return (
    <div className="flex items-start gap-0 w-full py-2">
      {steps.map((step, i) => (
        <React.Fragment key={step.label}>
          <div className="flex flex-col items-center text-center min-w-[72px] flex-1">
            <div className={cn('w-8 h-8 rounded-full flex items-center justify-center transition-all', colorMap[step.status])}>
              <step.icon className="w-4 h-4" />
            </div>
            <p className="text-xs font-medium mt-1.5 leading-tight">{step.label}</p>
            {step.detail && (
              <p className="text-[10px] text-muted-foreground mt-0.5 max-w-[100px] truncate" title={step.detail}>
                {step.detail}
              </p>
            )}
          </div>
          {i < steps.length - 1 && (
            <div className={cn('h-0.5 flex-1 self-center mt-4 rounded-full', lineColor[step.status])} />
          )}
        </React.Fragment>
      ))}
    </div>
  );
};

export default ReportStatusTimeline;
