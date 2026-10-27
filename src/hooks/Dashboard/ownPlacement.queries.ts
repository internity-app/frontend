import { computed, ref } from 'vue';
import { useStudentPlacementsQuery } from '@/hooks/Student/Placements/studentPlacement.queries';
import { getPlacementLocation } from '@/lib/placement';
import type { PlacementStatus } from '@/types/School/Placements/placement';
import type { StudentPlacementFilters } from '@/types/Student/Placements/studentPlacement';

export interface OwnPlacementOption {
  placementId: number;
  studentName: string;
  companyName: string;
  periodId: number | null;
  periodName: string | null;
}

/**
 * Penempatan milik akun yang login dari `GET v1/student/placements` (siswa: miliknya, wali: anak-anaknya),
 * disaring ke status yang diminta. Dibutuhkan karena backend mewajibkan `internship_placement_id`
 * saat mengirim data siswa, jawaban survei, dan kuesioner.
 */
export const useOwnPlacementOptionsQuery = (statuses: PlacementStatus[] = ['Active']) => {
  const filters = ref<StudentPlacementFilters>({ per_page: 50 });
  const query = useStudentPlacementsQuery(filters);

  const options = computed<OwnPlacementOption[]>(() =>
    (query.data.value?.data?.data ?? [])
      .filter((placement) => statuses.includes(placement.status))
      .map((placement) => ({
        placementId: placement.id,
        studentName: placement.student?.full_name ?? '',
        companyName: getPlacementLocation(placement).title,
        periodId: placement.internship_period?.id ?? null,
        periodName: placement.internship_period?.name ?? null,
      }))
  );

  return { ...query, options };
};

export interface ActivePlacementOption {
  placementId: number;
  label: string;
}

/**
 * Seluruh penempatan aktif siswa yang login, dipakai untuk memilih penempatan saat siswa punya lebih dari satu.
 */
export const useOwnActivePlacementsQuery = () => {
  const filters = ref<StudentPlacementFilters>({ per_page: 50 });
  const query = useStudentPlacementsQuery(filters);

  const options = computed<ActivePlacementOption[]>(() =>
    (query.data.value?.data?.data ?? [])
      .filter((placement) => placement.status === 'Active')
      .map((placement) => {
        const location = getPlacementLocation(placement);
        return {
          placementId: placement.id,
          label: location.subtitle ? `${location.title} - ${location.subtitle}` : location.title,
        };
      })
  );

  return { ...query, options };
};
