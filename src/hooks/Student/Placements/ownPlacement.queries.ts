import { computed, ref } from 'vue';
import { useStudentPlacementsQuery } from '@/hooks/Student/Placements/studentPlacement.queries';
import { getPlacementLocation } from '@/lib/display';
import type { Placement, PlacementStatus } from '@/types/School/Placements/placement';
import type { StudentPlacementFilters } from '@/types/Student/Placements/studentPlacement';

const byEarliestStart = (a: Placement, b: Placement) => (a.start_date ?? '').localeCompare(b.start_date ?? '') || a.id - b.id;

interface OwnPlacementOption {
  placementId: number;
  studentName: string;
  companyId: number | null;
  companyName: string;
  status: PlacementStatus;
  periodId: number | null;
  periodName: string | null;
}

export const useOwnPlacementOptionsQuery = (statuses: PlacementStatus[] = ['Active']) => {
  const filters = ref<StudentPlacementFilters>({ per_page: 50 });
  const query = useStudentPlacementsQuery(filters);

  const options = computed<OwnPlacementOption[]>(() =>
    (query.data.value?.data?.data ?? [])
      .filter((placement) => statuses.includes(placement.status))
      .sort(byEarliestStart)
      .map((placement) => ({
        placementId: placement.id,
        studentName: placement.student?.full_name ?? '',
        companyId: placement.company?.id ?? null,
        companyName: getPlacementLocation(placement).title,
        status: placement.status,
        periodId: placement.internship_period?.id ?? null,
        periodName: placement.internship_period?.name ?? null,
      }))
  );

  const placementForCompany = (companyId: number | null | undefined) => {
    const matches = options.value.filter((option) => option.companyId === companyId);
    return matches.find((option) => option.status === 'Active') ?? matches[0];
  };

  return { ...query, options, placementForCompany };
};

export interface ActivePlacementOption {
  placementId: number;
  studentId: number | null;
  status: PlacementStatus;
  label: string;
}

export const useOwnActivePlacementsQuery = (statuses: PlacementStatus[] = ['Active']) => {
  const filters = ref<StudentPlacementFilters>({ per_page: 50 });
  const query = useStudentPlacementsQuery(filters);

  const options = computed<ActivePlacementOption[]>(() =>
    (query.data.value?.data?.data ?? [])
      .filter((placement) => statuses.includes(placement.status))
      .sort(byEarliestStart)
      .map((placement) => {
        const location = getPlacementLocation(placement);
        return {
          placementId: placement.id,
          studentId: placement.student?.id ?? null,
          status: placement.status,
          label: location.subtitle ? `${location.title} - ${location.subtitle}` : location.title,
        };
      })
  );

  return { ...query, options };
};
