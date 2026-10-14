import type { BadgeVariants } from '@/components/ui/badge';
import { intlLocale } from '@/lib/locale';
import { i18n } from '@/plugins/i18n';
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

export const getDailyReportPlacementLabel = (report: DailyReport): string => {
  switch (report.placement_type) {
    case 'Entrepreneurship': return i18n.global.t('schoolReports.dailyReports.placement.entrepreneurship');
    case 'School': return i18n.global.t('schoolReports.dailyReports.placement.school');
    case 'Industry':
    default: return report.company_name || '-';
  }
};

export const formatReportDate = (value: string | null): string =>
  value ? new Date(value).toLocaleDateString(intlLocale(), { day: '2-digit', month: 'long', year: 'numeric' }) : '-';

export const formatReportDateTime = (value: string | null): string =>
  value
    ? new Date(value).toLocaleString(intlLocale(), { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '-';

export const formatReportTime = (value: string | null): string => (value ? value.slice(0, 5) : '-');
