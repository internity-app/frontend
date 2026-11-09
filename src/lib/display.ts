import type { BadgeVariants } from '@/components/ui/badge';
import { i18n } from '@/plugins/i18n';
import type { Placement, PlacementStatus } from '@/types/School/Placements/placement';

const MS_PER_DAY = 86400000;

/** Keterangan siswa untuk opsi AsyncSelect: NIS, kelas, dan jurusan masing-masing satu baris, yang kosong dilewati. */
export const studentOptionDetails = (student: { nis?: string | null; className?: string | null; majorName?: string | null }) => [
  { label: i18n.global.t('ui.studentIdentity.nis'), value: student.nis ?? '' },
  { label: i18n.global.t('ui.studentIdentity.class'), value: student.className ?? '' },
  { label: i18n.global.t('ui.studentIdentity.major'), value: student.majorName ?? '' },
].filter((detail) => detail.value !== '');

export const getScoreVariant = (score: number | null): BadgeVariants['variant'] => {
  if (score === null) return 'outline';
  if (score >= 85) return 'success';
  if (score >= 70) return 'teal';
  if (score >= 55) return 'warning';
  return 'destructive';
};

const ROLE_TYPE_VARIANTS: Record<string, BadgeVariants['variant']> = {
  admin: 'navy',
  school: 'teal',
  company: 'warning',
  student: 'success',
  guardian: 'success',
};

export const getRoleTypeVariant = (roleType: string | null | undefined): BadgeVariants['variant'] =>
  ROLE_TYPE_VARIANTS[roleType?.toLowerCase() ?? ''] ?? 'secondary';

export const getRoleTypeLabel = (roleType: string | null | undefined): string => {
  const key = `common.roleType.${roleType?.toLowerCase() ?? ''}`;
  return i18n.global.te(key) ? i18n.global.t(key) : roleType ?? '-';
};

export const getPlacementStatusVariant = (status: PlacementStatus): BadgeVariants['variant'] => {
  switch (status) {
    case 'Active': return 'success';
    case 'Pending': return 'warning';
    case 'Completed': return 'teal';
    case 'Cancelled': return 'destructive';
    case 'Dropped': return 'destructive';
    case 'Draft':
    default: return 'secondary';
  }
};

/** Satu-satunya sumber nama status PKL di UI; nilai dari backend (Active, Pending, ...) tidak ditampilkan langsung. */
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
    default:
      return { title: placement.company?.name || '-', subtitle: '' };
  }
};

/** Dua huruf awal untuk avatar placeholder, mis. "Budi Santoso" menjadi "BS". */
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
