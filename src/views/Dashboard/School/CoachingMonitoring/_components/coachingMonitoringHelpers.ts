import { Eye, LogIn, LogOut, Users } from '@lucide/vue';
import type { Component } from 'vue';
import type { BadgeVariants } from '@/components/ui/badge';
import type { CoachingMonitoringCategory } from '@/types/School/CoachingMonitoring/coachingMonitoring';

export const COACHING_MONITORING_CATEGORY_BADGE: Record<CoachingMonitoringCategory, { variant: BadgeVariants['variant']; icon: Component }> = {
  Pengantaran: { variant: 'success', icon: LogIn },
  Monitoring: { variant: 'teal', icon: Eye },
  Pembinaan: { variant: 'navy', icon: Users },
  Penjemputan: { variant: 'success', icon: LogOut },
};
