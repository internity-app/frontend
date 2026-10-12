import type { BadgeVariants } from '@/components/ui/badge';
import type { DailyReport, DailyReportStatus } from '@/types/School/Reports/DailyReports/dailyReport';

export const getDailyReportStatusVariant = (status: DailyReportStatus | null): BadgeVariants['variant'] => {
  switch (status) {
    case 'Approved': return 'success';
    case 'Submitted': return 'warning';
    case 'Revision': return 'tealOutline';
    case 'Rejected': return 'destructive';
    case 'Draft':
    default: return 'secondary';
  }
};

// Mengikuti PlacementType di backend: Industry -> perusahaan, Entrepreneurship -> Wirausaha, School -> Sekolah
export const getDailyReportPlacementLabel = (report: DailyReport): string => {
  switch (report.placement_type) {
    case 'Entrepreneurship': return 'Wirausaha';
    case 'School': return 'Sekolah';
    case 'Industry':
    default: return report.company_name || '-';
  }
};

export const formatReportDate = (value: string | null): string =>
  value ? new Date(value).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }) : '-';

export const formatReportDateTime = (value: string | null): string =>
  value
    ? new Date(value).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '-';

// start_time/end_time dari backend berformat HH:mm:ss
export const formatReportTime = (value: string | null): string => (value ? value.slice(0, 5) : '-');
