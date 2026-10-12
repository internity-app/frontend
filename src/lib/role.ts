import type { BadgeVariants } from '@/components/ui/badge';

const ROLE_TYPE_VARIANTS: Record<string, BadgeVariants['variant']> = {
  admin: 'navy',
  school: 'teal',
  company: 'warning',
  student: 'success',
  guardian: 'tealOutline',
};

const ROLE_TYPE_LABELS: Record<string, string> = {
  admin: 'Admin',
  school: 'Sekolah',
  company: 'Perusahaan',
  student: 'Siswa',
  guardian: 'Wali',
};

export const getRoleTypeVariant = (roleType: string | null | undefined): BadgeVariants['variant'] =>
  ROLE_TYPE_VARIANTS[roleType?.toLowerCase() ?? ''] ?? 'secondary';

export const getRoleTypeLabel = (roleType: string | null | undefined): string =>
  ROLE_TYPE_LABELS[roleType?.toLowerCase() ?? ''] ?? roleType ?? '-';
