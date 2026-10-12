import type { BadgeVariants } from '@/components/ui/badge';
import type { Leave, LeaveApprovalStatus } from '@/types/Student/Leaves/leave';

export const getLeaveStatusVariant = (status: LeaveApprovalStatus | null): BadgeVariants['variant'] => {
  switch (status) {
    case 'Approved': return 'success';
    case 'Rejected': return 'destructive';
    case 'Pending':
    default: return 'warning';
  }
};

export const formatLeaveDate = (value: string | null): string =>
  value ? new Date(value).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';

export const formatLeaveDateTime = (value: string | null): string =>
  value
    ? new Date(value).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '-';

// start_time/end_time dari backend berformat HH:mm:ss
export const formatLeaveTime = (value: string | null): string => (value ? value.slice(0, 5) : '');

export const formatLeavePeriod = (leave: Leave): string => {
  const sameDay = leave.start_date === leave.end_date;
  const dates = sameDay ? formatLeaveDate(leave.start_date) : `${formatLeaveDate(leave.start_date)} - ${formatLeaveDate(leave.end_date)}`;
  const times = leave.start_time && leave.end_time ? ` (${formatLeaveTime(leave.start_time)} - ${formatLeaveTime(leave.end_time)})` : '';
  return `${dates}${times}`;
};

// Pada penempatan non-industri hanya persetujuan sekolah yang berlaku (mengikuti LeaveService)
export const needsCompanyApproval = (leave: Leave): boolean => leave.internship_placement?.placement_type === 'Industry';

// Pengajuan hanya dapat diubah/dibatalkan selama belum diproses (LeaveService::updateLeave / deleteLeave)
export const isLeaveEditable = (leave: Leave): boolean =>
  leave.school_approval_status === 'Pending' && (!needsCompanyApproval(leave) || leave.company_approval_status === 'Pending');
