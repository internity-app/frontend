import { Eye, Users } from 'lucide-vue-next';
import type { Component } from 'vue';
import type { BadgeVariants } from '@/components/ui/badge';
import type { CoachingMonitoringCategory } from '@/types/School/CoachingMonitoring/coachingMonitoring';

export const COACHING_MONITORING_CATEGORY_BADGE: Record<CoachingMonitoringCategory, { variant: BadgeVariants['variant']; icon: Component }> = {
  Monitoring: { variant: 'teal', icon: Eye },
  Pembinaan: { variant: 'navy', icon: Users },
};
