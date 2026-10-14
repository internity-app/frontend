import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useDashboardQuery } from '@/hooks/Dashboard/dashboard.queries';
import { placementDisplay } from '@/components/dashboard/placementDisplay';
import type { DashboardParams } from '@/types/Dashboard/Dashboard';

export interface OwnPlacementOption {
  placementId: number;
  studentName: string;
  companyName: string;
}

/**
 * Penempatan aktif milik akun yang login, diambil dari data dashboard (query yang sama, jadi memakai cache).
 * Siswa memiliki satu penempatan; wali memiliki satu per anak. Dibutuhkan karena backend mewajibkan
 * `internship_placement_id` saat mengirim jawaban survei dan kuesioner.
 */
export const useOwnPlacementOptionsQuery = () => {
  const { t, te } = useI18n();
  const params = ref<DashboardParams>({});
  const query = useDashboardQuery(params);

  const options = computed<OwnPlacementOption[]>(() => {
    const data = query.data.value?.data;
    if (!data) return [];

    if (data.role === 'student') {
      return data.placement
        ? [{ placementId: data.placement.id, studentName: data.student_name ?? '', companyName: placementDisplay(data.placement, t, te).name }]
        : [];
    }

    if (data.role === 'guardian') {
      return data.students.flatMap((student) =>
        student.placement
          ? [{ placementId: student.placement.id, studentName: student.student_name ?? '', companyName: placementDisplay(student.placement, t, te).name }]
          : []
      );
    }

    return [];
  });

  return { ...query, options };
};
