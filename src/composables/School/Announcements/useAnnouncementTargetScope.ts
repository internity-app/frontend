import { computed } from 'vue';
import { useAuthStore } from '@/lib/stores/auth';

export const useAnnouncementTargetScope = () => {
  const authStore = useAuthStore();

  const headedMajorIds = computed(() => authStore.user?.profile?.head_of_major_ids ?? []);
  const isKaprog = computed(() => !authStore.hasPermission('announcements:scope-school') && headedMajorIds.value.length > 0);

  return { isKaprog, headedMajorIds };
};
