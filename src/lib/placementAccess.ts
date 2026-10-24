import type { PlacementType } from '@/types/School/Placements/placement';

interface PlacementAccessActor {
  isCompanyUser: boolean;
  isSuperAdmin: boolean;
}

/**
 * Industry placements are handled by the company side, School and Entrepreneurship placements by the school side.
 * Mirrors the backend rule for verifying and manually recording attendance; an unknown type is not hidden.
 */
export const canHandlePlacementType = (type: PlacementType | null | undefined, actor: PlacementAccessActor): boolean => {
  if (!type || actor.isSuperAdmin) return true;
  return actor.isCompanyUser ? type === 'Industry' : type !== 'Industry';
};
