import { intlLocale } from '@/lib/locale';

const EMPTY_LABEL = '-';

const toDate = (value: string): Date => new Date(value.replace(' ', 'T'));

export const formatDate = (value: string | null | undefined): string =>
  value ? toDate(value).toLocaleDateString(intlLocale(), { day: '2-digit', month: 'short', year: 'numeric' }) : EMPTY_LABEL;

export const formatDateTime = (value: string | null | undefined): string =>
  value ? toDate(value).toLocaleString(intlLocale(), { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';

export const formatTime = (value: string | null | undefined): string =>
  value ? toDate(value).toLocaleTimeString(intlLocale(), { hour: '2-digit', minute: '2-digit' }) : '';

export const formatDateLong = (value: string | null | undefined): string =>
  value ? toDate(value).toLocaleDateString(intlLocale(), { day: '2-digit', month: 'long', year: 'numeric' }) : EMPTY_LABEL;

export const formatDateTimeShort = (value: string | null | undefined): string =>
  value
    ? toDate(value).toLocaleString(intlLocale(), { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : EMPTY_LABEL;

export const formatDateTimeNumeric = (value: string | null | undefined): string =>
  value
    ? toDate(value).toLocaleString(intlLocale(), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : EMPTY_LABEL;

export const formatDateWithWeekday = (value: string | null | undefined, weekday: 'short' | 'long' = 'short'): string =>
  value
    ? toDate(value).toLocaleDateString(intlLocale(), { weekday, day: '2-digit', month: weekday === 'long' ? 'long' : 'short', year: 'numeric' })
    : EMPTY_LABEL;

export const formatClock = (value: string | null | undefined, fallback: string = EMPTY_LABEL): string =>
  value ? value.slice(0, 5) : fallback;

export const toLocalDate = (date: Date = new Date()): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const toLocalDatetime = (value: string): string => {
  const d = new Date(value);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
