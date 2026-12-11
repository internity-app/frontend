import { createI18n } from 'vue-i18n';
import { watch } from 'vue';
import { currentLocale, DEFAULT_LOCALE } from '@/lib/locale';
import { queryClient } from '@/lib/plugins/vue-query';
import type { AppLocale } from '@/types/Authentication/Auth';

/** Each language is one chunk (every JSON in src/locales/<lang>/ via its index.ts), loaded only when it becomes active. */
const localeLoaders: Record<AppLocale, () => Promise<{ default: Record<string, unknown> }>> = {
  id: () => import('@/locales/id'),
  en: () => import('@/locales/en'),
};

export const i18n = createI18n({
  legacy: false,
  locale: currentLocale.value,
  fallbackLocale: DEFAULT_LOCALE,
  messages: {},
});

export const loadLocaleMessages = async (locale: AppLocale) => {
  if (i18n.global.availableLocales.includes(locale)) return;
  const { default: messages } = await localeLoaders[locale]();
  i18n.global.setLocaleMessage(locale, messages);
};

watch(currentLocale, async (locale) => {
  await loadLocaleMessages(locale);
  i18n.global.locale.value = locale;
  queryClient.invalidateQueries();
});
