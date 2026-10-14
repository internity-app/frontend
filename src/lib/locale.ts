import { ref } from 'vue';
import type { AppLocale } from '@/types/Authentication/Auth';

export const SUPPORTED_LOCALES: readonly AppLocale[] = ['id', 'en'];
export const DEFAULT_LOCALE: AppLocale = 'id';

const STORAGE_KEY = 'internity_locale';

const INTL_LOCALES: Record<AppLocale, string> = {
  id: 'id-ID',
  en: 'en-US',
};

export const isAppLocale = (value: unknown): value is AppLocale =>
  typeof value === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(value);

const readStoredLocale = (): AppLocale => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (isAppLocale(stored)) return stored;
  } catch {
    return DEFAULT_LOCALE;
  }
  return DEFAULT_LOCALE;
};

export const currentLocale = ref<AppLocale>(readStoredLocale());

document.documentElement.lang = currentLocale.value;

export const setAppLocale = (locale: AppLocale) => {
  if (currentLocale.value === locale) return;
  currentLocale.value = locale;
  document.documentElement.lang = locale;
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    return;
  }
};

export const intlLocale = (): string => INTL_LOCALES[currentLocale.value];
