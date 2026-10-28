import { computed } from 'vue';
import { useAuthStore } from '@/stores/auth';

/**
 * Mengikuti AnnouncementService backend: tanpa `announcements:scope-school` dan memimpin jurusan,
 * pengguna (Kaprog) hanya boleh menargetkan jurusan yang dipimpinnya (`profile.head_of_major_ids`).
 */
export const useAnnouncementTargetScope = () => {
  const authStore = useAuthStore();

  const headedMajorIds = computed(() => authStore.user?.profile?.head_of_major_ids ?? []);
  const isKaprog = computed(() => !authStore.hasPermission('announcements:scope-school') && headedMajorIds.value.length > 0);

  return { isKaprog, headedMajorIds };
};
