import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';

/**
 * Tab aktif disimpan di query `?tab=` supaya tetap sama saat halaman dimuat ulang atau tautannya dibagikan.
 * Nilai tab yang tidak dikenal memakai `fallback`, dan tab bawaan tidak ditulis di URL.
 */
export const useTabQuery = <T extends string>(allowed: () => readonly T[], fallback: () => T = () => allowed()[0]) => {
  const route = useRoute();
  const router = useRouter();

  return computed<T>({
    get: () => {
      const tab = route.query.tab;
      return typeof tab === 'string' && (allowed() as readonly string[]).includes(tab) ? (tab as T) : fallback();
    },
    set: (tab) => {
      const query = { ...route.query };
      if (tab === fallback()) delete query.tab;
      else query.tab = tab;
      router.replace({ query });
    },
  });
};
