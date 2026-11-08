import type { BadgeVariants } from '@/components/ui/badge';

export type PartnershipStatus = 'Active' | 'Pending' | 'Expired' | 'Suspended';

export const PARTNERSHIP_STATUS_VARIANTS: Record<PartnershipStatus, BadgeVariants['variant']> = {
  Active: 'success',
  Pending: 'warning',
  Expired: 'outline',
  Suspended: 'destructive',
};

export interface Partnership {
  id: number;
  school: { id: number; name: string };
  status: PartnershipStatus;
  allocated_quota: number | null;
  mou_number: string | null;
  mou_starts_at: string | null;
  mou_ends_at: string | null;
  notes: string | null;
  created_at: string | null;
}

export interface PartnershipFilters {
  page?: number;
  per_page?: number;
}
