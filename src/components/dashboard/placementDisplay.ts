import type { StudentPlacement } from '@/types/Dashboard/Dashboard';

type Translate = (key: string) => string;
type HasTranslation = (key: string) => boolean;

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
    case 'Entrepreneurship':
      return { name: placementTypeLabel(placement.placement_type, t, te), location: '-' };
    default:
      return { name: placement.company_name ?? '-', location: placement.branch_name ?? '-' };
  }
};
