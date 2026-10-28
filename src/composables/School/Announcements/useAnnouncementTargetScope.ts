import { computed } from 'vue';
import { useAuthStore } from '@/stores/auth';

/**
 * Mengikuti AnnouncementService backend: tanpa `announcements:scope-school` dan memimpin jurusan,
 * pengguna (Kaprog) hanya boleh menargetkan jurusan yang dipimpinnya.
 * Profil hanya memuat satu jurusan yang dipimpin (`head_of_major_id`).
 */
export const useAnnouncementTargetScope = () => {
  const authStore = useAuthStore();

  const headedMajorId = computed(() => authStore.user?.profile?.head_of_major_id ?? null);
  const isKaprog = computed(() => !authStore.hasPermission('announcements:scope-school') && headedMajorId.value !== null);

  return { isKaprog, headedMajorId };
};
