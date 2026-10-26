import { AlarmClock, CircleCheck, CircleX, ClipboardList, Clock, HeartPulse, LogOut, Repeat, SunMedium } from 'lucide-vue-next';
import type { Component } from 'vue';
import { formatClock, formatDate } from '@/lib/date';
import type { BadgeVariants } from '@/components/ui/badge';
import type { Leave, LeaveApprovalStatus, LeaveType } from '@/types/Student/Leaves/leave';

export const LEAVE_TYPE_BADGE: Record<LeaveType, { variant: BadgeVariants['variant']; icon: Component }> = {
  Sick: { variant: 'destructive', icon: HeartPulse },
  Permission: { variant: 'navy', icon: ClipboardList },
  HalfDay: { variant: 'teal', icon: SunMedium },
  LateArrival: { variant: 'tealOutline', icon: AlarmClock },
  EarlyLeave: { variant: 'navyOutline', icon: LogOut },
  Compensation: { variant: 'success', icon: Repeat },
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

export const formatLeavePeriod = (leave: Leave): string => {
  const sameDay = leave.start_date === leave.end_date;
  const dates = sameDay ? formatDate(leave.start_date) : `${formatDate(leave.start_date)} - ${formatDate(leave.end_date)}`;
  const times = leave.start_time && leave.end_time
    ? ` (${formatClock(leave.start_time)} - ${formatClock(leave.end_time)})`
    : leave.start_time || leave.end_time
      ? ` (${formatClock(leave.start_time || leave.end_time)})`
      : '';
  return `${dates}${times}`;
};

export const needsCompanyApproval = (leave: Leave): boolean => leave.internship_placement?.placement_type === 'Industry';

export const isLeaveAwaitingVerification = (leave: Leave, isCompanyReviewer: boolean): boolean =>
  isCompanyReviewer
    ? needsCompanyApproval(leave) && leave.company_approval_status === 'Pending'
    : leave.school_approval_status === 'Pending';

export const isLeaveFullyApproved = (leave: Leave): boolean =>
  leave.school_approval_status === 'Approved' && (!needsCompanyApproval(leave) || leave.company_approval_status === 'Approved');

export const isLeaveEditable = (leave: Leave): boolean =>
  leave.school_approval_status === 'Pending' && (!needsCompanyApproval(leave) || leave.company_approval_status === 'Pending');
