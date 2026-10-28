import { computed } from 'vue';
import { useAuthStore } from '@/stores/auth';
import { GLOBAL_SEARCH_CATEGORY_PERMISSIONS } from '@/types/Search/search';
import type { GlobalSearchCategory } from '@/types/Search/search';

/**
 * Pencarian global hanya berguna bagi pengguna yang punya izin baca minimal satu kategori;
 * kategori lain akan selalu kosong karena backend melewatinya.
 */
export const useGlobalSearchAccess = () => {
  const authStore = useAuthStore();

  const categories = computed<GlobalSearchCategory[]>(() =>
    (Object.keys(GLOBAL_SEARCH_CATEGORY_PERMISSIONS) as Array<keyof typeof GLOBAL_SEARCH_CATEGORY_PERMISSIONS>)
      .filter((category) => authStore.hasPermission(GLOBAL_SEARCH_CATEGORY_PERMISSIONS[category]))
  );

  const canSearch = computed(() => authStore.hasPermission('auth:read') && categories.value.length > 0);
  const availableCategories = computed<GlobalSearchCategory[]>(() => (canSearch.value ? ['all', ...categories.value] : []));

  return { canSearch, availableCategories };
};
