const LOCALE = 'id-ID';
const EMPTY_LABEL = '-';

const toDate = (value: string): Date => new Date(value.replace(' ', 'T'));

export const formatDate = (value: string | null | undefined): string =>
  value ? toDate(value).toLocaleDateString(LOCALE, { day: '2-digit', month: 'short', year: 'numeric' }) : EMPTY_LABEL;

export const formatDateLong = (value: string | null | undefined): string =>
  value ? toDate(value).toLocaleDateString(LOCALE, { day: '2-digit', month: 'long', year: 'numeric' }) : EMPTY_LABEL;
