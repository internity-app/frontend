import type { BadgeVariants } from '@/components/ui/badge';
import type { StudentPlacement } from '@/types/Dashboard/Overview/student';
import { ATTENDANCE_STATUS_VARIANTS, type AttendanceStatus } from '@/types/Student/Attendances/attendance';

type Translate = (key: string) => string;
type HasTranslation = (key: string) => boolean;

/** Label status presensi yang mudah dipahami siswa; nilai backend yang tidak dikenal tetap ditampilkan apa adanya. */
export const attendanceStatusLabel = (status: string | null | undefined, t: Translate, te: HasTranslation): string => {
  const key = `dashboard.attendanceStatus.${status || 'none'}`;
  return te(key) ? t(key) : (status ?? '-');
};

export const placementTypeLabel = (type: string | null | undefined, t: Translate, te: HasTranslation): string => {
  if (!type) return '-';
  const key = `dashboard.placementTypes.${type}`;
  return te(key) ? t(key) : type;
};

/**
 * Penempatan non-industri tidak memiliki perusahaan atau cabang, jadi nama dan lokasi diambil dari jenis penempatannya.
 */
export const placementDisplay = (placement: StudentPlacement, t: Translate, te: HasTranslation): { name: string; location: string } => {
  switch (placement.placement_type) {
    case 'School':
      return { name: placement.school_name ?? '-', location: placementTypeLabel(placement.placement_type, t, te) };
    default:
      return { name: placement.company_name ?? '-', location: placement.branch_name ?? '-' };
  }
};

/**
 * Backend mengirim `day` berupa singkatan hari bahasa Inggris (Mon..Sun); nilai tak dikenal ditampilkan apa adanya.
 */
export const trendDayLabel = (day: string, t: Translate, te: HasTranslation): string => {
  const key = `dashboard.days.${day}`;
  return te(key) ? t(key) : day;
};

export const attendanceStatusVariant = (status?: string | null): BadgeVariants['variant'] =>
  status ? ATTENDANCE_STATUS_VARIANTS[status as AttendanceStatus] ?? 'secondary' : 'warning';
