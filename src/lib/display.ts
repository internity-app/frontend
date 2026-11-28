import {
  AlarmClock,
  Building2,
  CircleCheck,
  CircleX,
  ClipboardList,
  Clock,
  Eye,
  HeartPulse,
  House,
  LogIn,
  LogOut,
  MapPin,
  Repeat,
  SunMedium,
  Users,
} from '@lucide/vue';
import type { Component } from 'vue';
import type { BadgeVariants } from '@/components/ui/badge';
import { formatClock, formatDate } from '@/lib/date';
import { intlLocale } from '@/lib/locale';
import { i18n } from '@/lib/plugins/i18n';
import type { CoachingMonitoringCategory } from '@/types/School/CoachingMonitoring/coachingMonitoring';
import type { Placement, PlacementStatus } from '@/types/School/Placements/placement';
import type { DailyReport, DailyReportStatus } from '@/types/School/Reports/DailyReports/dailyReport';
import type { AttendanceLocation } from '@/types/Student/Attendances/attendance';
import type { Leave, LeaveApprovalStatus, LeaveType } from '@/types/Student/Leaves/leave';

const MS_PER_DAY = 86400000;

export const getScoreVariant = (score: number | null): BadgeVariants['variant'] => {
  if (score === null) return 'outline';
  if (score >= 85) return 'success';
  if (score >= 70) return 'teal';
  if (score >= 55) return 'warning';
  return 'destructive';
};

export const formatScore = (value: number | null | undefined): string =>
  value === null || value === undefined ? '-' : value.toLocaleString(intlLocale(), { maximumFractionDigits: 2 });

const ROLE_TYPE_VARIANTS: Record<string, BadgeVariants['variant']> = {
  admin: 'navy',
  school: 'teal',
  company: 'warning',
  student: 'success',
  guardian: 'success',
};

export const getRoleTypeVariant = (roleType: string | null | undefined): BadgeVariants['variant'] =>
  ROLE_TYPE_VARIANTS[roleType?.toLowerCase() ?? ''] ?? 'outline';

export const getRoleTypeLabel = (roleType: string | null | undefined): string => {
  const key = `common.roleType.${roleType?.toLowerCase() ?? ''}`;
  return i18n.global.te(key) ? i18n.global.t(key) : roleType ?? '-';
};

export const getAttendanceLabel = (section: string, value: string): string => {
  const key = `studentAttendance.attendances.${section}.${value}`;
  return i18n.global.te(key) ? i18n.global.t(key) : value;
};

export const getCoachingCategoryLabel = (value: string): string => {
  const key = `schoolFeedback.coachingMonitoring.category.${value}`;
  return i18n.global.te(key) ? i18n.global.t(key) : value;
};

export const getGuardianRelationshipLabel =(relationship: string | null | undefined): string => {
  if (!relationship) return '-';
  const key = `schoolPeople.guardians.relationship.${relationship}`;
  return i18n.global.te(key) ? i18n.global.t(key) : relationship;
};

export const getPlacementStatusVariant =(status: PlacementStatus): BadgeVariants['variant'] => {
  switch (status) {
    case 'Active': return 'success';
    case 'Pending': return 'warning';
    case 'Completed': return 'teal';
    case 'Cancelled': return 'destructive';
    case 'Dropped': return 'destructive';
    case 'Draft':
    default: return 'navyOutline';
  }
};

export const getPlacementStatusLabel = (status: PlacementStatus | string): string => {
  const key = `common.placementStatus.${status}`;
  return i18n.global.te(key) ? i18n.global.t(key) : status;
};

export const getPlacementLocation = (placement: Placement): { title: string; subtitle: string } => {
  const { t } = i18n.global;

  switch (placement.placement_type) {
    case 'Industry':
      return {
        title: placement.company?.name || '-',
        subtitle: placement.company_branch?.name
          ? t('schoolPlacement.placements.location.branch', { name: placement.company_branch.name })
          : t('schoolPlacement.placements.location.industry')
      };
    case 'School':
      return {
        title: placement.school_name || t('schoolPlacement.placements.location.schoolTitle'),
        subtitle: t('schoolPlacement.placements.location.schoolSubtitle')
      };
  }
};

export const getInitials = (name: string | null | undefined): string => {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  return (words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[words.length - 1][0]).toUpperCase();
};

export const getDurationDays = (start: string | null, end: string | null): number | null => {
  if (!start || !end) return null;
  const diff = Math.round((new Date(end).getTime() - new Date(start).getTime()) / MS_PER_DAY) + 1;
  return diff > 0 ? diff : null;
};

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

export const LOCATION_BADGE: Record<AttendanceLocation, { variant: BadgeVariants['variant']; icon: Component }> = {
  Office: { variant: 'navy', icon: Building2 },
  Field: { variant: 'teal', icon: MapPin },
  Remote: { variant: 'tealOutline', icon: House },
};

export const COACHING_MONITORING_CATEGORY_BADGE: Record<CoachingMonitoringCategory, { variant: BadgeVariants['variant']; icon: Component }> = {
  Pengantaran: { variant: 'success', icon: LogIn },
  Monitoring: { variant: 'teal', icon: Eye },
  Pembinaan: { variant: 'navy', icon: Users },
  Penjemputan: { variant: 'warning', icon: LogOut },
};

export const getDailyReportStatusVariant = (status: DailyReportStatus | null): BadgeVariants['variant'] => {
  switch (status) {
    case 'Approved': return 'success';
    case 'Submitted': return 'warning';
    case 'Revision': return 'tealOutline';
    case 'Rejected': return 'destructive';
    default: return 'navyOutline';
  }
};

export const getDailyReportPlacementLabel = (report: DailyReport): string => {
  switch (report.placement_type) {
    case 'School': return i18n.global.t('schoolReports.dailyReports.placement.school');
    case 'Industry':
    default: return report.company_name || '-';
  }
};
