import { CalendarDate, CalendarDateTime, parseDate, parseDateTime } from '@internationalized/date';
import type { DateValue } from '@internationalized/date';

const pad = (value: number): string => String(value).padStart(2, '0');

export const parseDateInput = (value: string | null | undefined, withTime: boolean): DateValue | undefined => {
  const text = (value ?? '').trim();
  if (!text) return undefined;

  try {
    if (withTime) {
      const normalized = text.includes('T') ? text.slice(0, 16) : `${text.slice(0, 10)}T00:00`;
      return parseDateTime(normalized);
    }
    return parseDate(text.slice(0, 10));
  } catch {
    return undefined;
  }
};

export const formatDateInput = (value: DateValue | null | undefined, withTime: boolean): string => {
  if (!value) return '';

  const date = `${String(value.year).padStart(4, '0')}-${pad(value.month)}-${pad(value.day)}`;
  if (!withTime) return date;

  const hour = 'hour' in value ? value.hour : 0;
  const minute = 'minute' in value ? value.minute : 0;
  return `${date}T${pad(hour)}:${pad(minute)}`;
};

export const mergeDateWithTime = (picked: DateValue, current: DateValue | undefined): DateValue => {
  const hour = current && 'hour' in current ? current.hour : 0;
  const minute = current && 'minute' in current ? current.minute : 0;
  return new CalendarDateTime(picked.year, picked.month, picked.day, hour, minute);
};

export const toCalendarDate = (value: DateValue): CalendarDate => new CalendarDate(value.year, value.month, value.day);
