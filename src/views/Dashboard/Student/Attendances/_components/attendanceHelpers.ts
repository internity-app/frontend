import { Building2, House, MapPin } from 'lucide-vue-next';
import type { Component } from 'vue';
import { intlLocale } from '@/lib/locale';
import type { BadgeVariants } from '@/components/ui/badge';
import type { AttendanceLocation } from '@/types/Student/Attendances/attendance';

export const LOCATION_BADGE: Record<AttendanceLocation, { variant: BadgeVariants['variant']; icon: Component }> = {
  Office: { variant: 'navy', icon: Building2 },
  Field: { variant: 'teal', icon: MapPin },
  Remote: { variant: 'tealOutline', icon: House },
};

export const formatAttendanceTime =(value: string | null | undefined): string =>
  value ? new Date(value).toLocaleTimeString(intlLocale(), { hour: '2-digit', minute: '2-digit' }) : '-';

export const formatAttendanceDate = (value: string | null | undefined): string =>
  value ? new Date(value).toLocaleDateString(intlLocale(), { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }) : '-';

export const mapsUrl = (latitude: string | number | null, longitude: string | number | null): string | null =>
  latitude !== null && longitude !== null && latitude !== '' && longitude !== ''
    ? `https://www.google.com/maps?q=${latitude},${longitude}`
    : null;
