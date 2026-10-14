import { intlLocale } from '@/lib/locale';
import type { BadgeVariants } from '@/components/ui/badge';
import type { WeeklyApproval, WeeklyApprovalStatus } from '@/types/Student/WeeklyApprovals/weeklyApproval';

export const getWeeklyStatusVariant = (status: WeeklyApprovalStatus | null): BadgeVariants['variant'] => {
  switch (status) {
    case 'Approved': return 'success';
    case 'Rejected': return 'destructive';
    case 'Pending':
    default: return 'warning';
  }
};

const formatShortDate = (date: Date) =>
  date.toLocaleDateString(intlLocale(), { day: '2-digit', month: 'short', year: 'numeric' });

const parseDate = (value: string) => {
  const [y, m, d] = value.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const getWeekRangeLabel = (approval: WeeklyApproval): string => {
  const placement = approval.internship_placement;
  if (!placement?.start_date) return '';

  const start = parseDate(placement.start_date);
  start.setDate(start.getDate() + (approval.week_number - 1) * 7);

  const end = new Date(start);
  end.setDate(end.getDate() + 6);

  if (placement.end_date) {
    const placementEnd = parseDate(placement.end_date);
    if (end > placementEnd) end.setTime(placementEnd.getTime());
  }

  return `${formatShortDate(start)} - ${formatShortDate(end)}`;
};

export const formatWeeklyDateTime = (value: string | null): string =>
  value
    ? new Date(value).toLocaleString(intlLocale(), { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '-';

export const needsCompanySignature = (approval: WeeklyApproval): boolean =>
  approval.internship_placement?.placement_type === 'Industry' || approval.internship_placement?.placement_type === undefined;

export const isFullyApproved = (approval: WeeklyApproval): boolean =>
  approval.school_status === 'Approved' && (!needsCompanySignature(approval) || approval.company_status === 'Approved');
