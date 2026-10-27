import { computed } from 'vue';
import { useAuthStore } from '@/stores/auth';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';

/**
 * Jurusan yang boleh dikelola untuk template penilaian sekolah. Pengguna dengan izin `scope-school` (atau Super Admin)
 * boleh semua jurusan; kepala jurusan hanya jurusan yang dipimpinnya, dicocokkan lewat NIP profil dengan kepala jurusan
 * pada daftar jurusan (satu supervisor dapat memimpin lebih dari satu jurusan).
 */
export const useTemplateMajors = () => {
  const authStore = useAuthStore();
  const canReadClasses = computed(() => authStore.hasPermission('classes:read'));
  const { data: majorsData, isLoading: isLoadingMajors } = useSchoolMajorsListQuery(canReadClasses);

  const canManageAllMajors = computed(
    () => authStore.isSuperAdmin || authStore.hasPermission('school-assessment-templates:scope-school')
  );

  const majors = computed(() => {
    const allMajors = majorsData.value?.data?.data ?? [];
    if (canManageAllMajors.value) return allMajors;

    const nip = authStore.user?.profile?.nip ?? null;
    if (nip === null) return [];
    return allMajors.filter((major) => major.head_of_major?.employee_number === nip);
  });

  return { majors, canManageAllMajors, isLoadingMajors };
};
