import { computed, ref } from 'vue';
import { useStudentPlacementsQuery } from '@/hooks/Student/Placements/studentPlacement.queries';
import { getPlacementLocation } from '@/lib/display';
import type { Placement, PlacementStatus } from '@/types/School/Placements/placement';
import type { StudentPlacementFilters } from '@/types/Student/Placements/studentPlacement';

/** Penempatan yang paling awal dimulai di depan, sama dengan penempatan bawaan dashboard di backend. */
const byEarliestStart = (a: Placement, b: Placement) => (a.start_date ?? '').localeCompare(b.start_date ?? '') || a.id - b.id;

export interface OwnPlacementOption {
  placementId: number;
  studentName: string;
  companyId: number | null;
  companyName: string;
  status: PlacementStatus;
  periodId: number | null;
  periodName: string | null;
}

/**
 * Penempatan milik akun yang login dari `GET v1/student/placements` (siswa: miliknya, wali: anak-anaknya),
 * disaring ke status yang diminta. Backend memilih sendiri bila hanya satu penempatan yang cocok,
 * dan menjawab 422 bila lebih dari satu tanpa `internship_placement_id`.
 */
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
  label: string;
}

/**
 * Seluruh penempatan siswa yang login pada status yang diminta (bawaan: aktif), dipakai untuk memilih penempatan saat siswa punya lebih dari satu.
 */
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
          label: location.subtitle ? `${location.title} - ${location.subtitle}` : location.title,
        };
      })
  );

  return { ...query, options };
};
