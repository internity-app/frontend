import { onScopeDispose, shallowRef, toValue, watch, type MaybeRefOrGetter } from 'vue';
import { useRoute } from 'vue-router';
import { currentLocale } from '@/lib/locale';
import { formatPageTitle, resolveRouteTitle } from '@/lib/pageTitle';

interface PageTitleOverride {
  token: symbol;
  title: string;
}

const activeOverride = shallowRef<PageTitleOverride | null>(null);

export const usePageTitle = (title: MaybeRefOrGetter<string | null | undefined>) => {
  const token = Symbol('page-title');

  watch(
    () => toValue(title)?.trim() ?? '',
    (nextTitle) => {
      if (nextTitle) {
        activeOverride.value = { token, title: nextTitle };
      } else if (activeOverride.value?.token === token) {
        activeOverride.value = null;
      }
    },
    { immediate: true },
  );

  onScopeDispose(() => {
    if (activeOverride.value?.token === token) {
      activeOverride.value = null;
    }
  });
};

export const useSyncPageTitle = () => {
  const route = useRoute();

  watch(
    [() => route.fullPath, () => route.name, currentLocale, activeOverride],
    () => {
      const resolvedTitle = activeOverride.value?.title || resolveRouteTitle(route);
      document.title = formatPageTitle(resolvedTitle);
    },
    { immediate: true },
  );
};
