import type { BadgeVariants } from '@/components/ui/badge';
import { i18n } from '@/plugins/i18n';

const ROLE_TYPE_VARIANTS: Record<string, BadgeVariants['variant']> = {
  admin: 'navy',
  school: 'teal',
  company: 'warning',
  student: 'success',
  guardian: 'tealOutline',
};


export const getRoleTypeVariant = (roleType: string | null | undefined): BadgeVariants['variant'] =>
  ROLE_TYPE_VARIANTS[roleType?.toLowerCase() ?? ''] ?? 'secondary';

export const getRoleTypeLabel = (roleType: string | null | undefined): string => {
  const key = `common.roleType.${roleType?.toLowerCase() ?? ''}`;
  return i18n.global.te(key) ? i18n.global.t(key) : roleType ?? '-';
};
