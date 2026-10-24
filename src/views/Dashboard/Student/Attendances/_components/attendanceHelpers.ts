import { Building2, House, MapPin } from 'lucide-vue-next';
import type { Component } from 'vue';
import type { BadgeVariants } from '@/components/ui/badge';
import type { AttendanceLocation } from '@/types/Student/Attendances/attendance';

export const LOCATION_BADGE: Record<AttendanceLocation, { variant: BadgeVariants['variant']; icon: Component }> = {
  Office: { variant: 'navy', icon: Building2 },
  Field: { variant: 'teal', icon: MapPin },
  Remote: { variant: 'tealOutline', icon: House },
};

export const mapsUrl = (latitude: string | number | null, longitude: string | number | null): string | null =>
  latitude !== null && longitude !== null && latitude !== '' && longitude !== ''
    ? `https://www.google.com/maps?q=${latitude},${longitude}`
    : null;
