import type { BadgeVariants } from '@/components/ui/badge';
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
