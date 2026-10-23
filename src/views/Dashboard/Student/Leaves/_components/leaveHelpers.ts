import { AlarmClock, BadgeCheck, CircleCheck, CircleX, ClipboardList, Clock, HeartPulse, LogOut, Repeat, Siren, SunMedium } from 'lucide-vue-next';
import type { Component } from 'vue';
import { intlLocale } from '@/lib/locale';
import type { BadgeVariants } from '@/components/ui/badge';
import type { Leave, LeaveApprovalStatus, LeaveType } from '@/types/Student/Leaves/leave';

export const LEAVE_TYPE_BADGE: Record<LeaveType, { variant: BadgeVariants['variant']; icon: Component }> = {
  Sick: { variant: 'destructive', icon: HeartPulse },
  Permission: { variant: 'navy', icon: ClipboardList },
  Emergency: { variant: 'warning', icon: Siren },
  HalfDay: { variant: 'teal', icon: SunMedium },
  LateArrival: { variant: 'tealOutline', icon: AlarmClock },
  EarlyLeave: { variant: 'navyOutline', icon: LogOut },
  Compensation: { variant: 'success', icon: Repeat },
  Dispensation: { variant: 'secondary', icon: BadgeCheck },
};

export const LEAVE_STATUS_ICON: Record<LeaveApprovalStatus, Component> = {
  Pending: Clock,
  Approved: CircleCheck,
  Rejected: CircleX,
};

export const getLeaveStatusVariant = (status: LeaveApprovalStatus | null): BadgeVariants['variant'] => {
  switch (status) {
    case 'Approved': return 'success';
    case 'Rejected': return 'destructive';
    case 'Pending':
    default: return 'warning';
  }
};

export const formatLeaveDate = (value: string | null): string =>
  value ? new Date(value).toLocaleDateString(intlLocale(), { day: '2-digit', month: 'short', year: 'numeric' }) : '-';

export const formatLeaveDateTime = (value: string | null): string =>
  value
    ? new Date(value).toLocaleString(intlLocale(), { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '-';

export const formatLeaveTime = (value: string | null): string => (value ? value.slice(0, 5) : '');

export const formatLeavePeriod = (leave: Leave): string => {
  const sameDay = leave.start_date === leave.end_date;
  const dates = sameDay ? formatLeaveDate(leave.start_date) : `${formatLeaveDate(leave.start_date)} - ${formatLeaveDate(leave.end_date)}`;
  const times = leave.start_time && leave.end_time ? ` (${formatLeaveTime(leave.start_time)} - ${formatLeaveTime(leave.end_time)})` : '';
  return `${dates}${times}`;
};

export const needsCompanyApproval = (leave: Leave): boolean => leave.internship_placement?.placement_type === 'Industry';

export const isLeaveAwaitingVerification = (leave: Leave, isCompanyReviewer: boolean): boolean =>
  isCompanyReviewer
    ? needsCompanyApproval(leave) && leave.company_approval_status === 'Pending'
    : leave.school_approval_status === 'Pending';

export const isLeaveEditable = (leave: Leave): boolean =>
  leave.school_approval_status === 'Pending' && (!needsCompanyApproval(leave) || leave.company_approval_status === 'Pending');
