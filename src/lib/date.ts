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
