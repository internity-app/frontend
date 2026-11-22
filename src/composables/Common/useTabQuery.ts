import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';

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
