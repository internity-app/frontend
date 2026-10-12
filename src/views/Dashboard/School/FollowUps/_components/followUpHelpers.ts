import { ClipboardCheck, Dumbbell, Lightbulb, StickyNote } from 'lucide-vue-next';
import type { Component } from 'vue';
import type { BadgeVariants } from '@/components/ui/badge';
import type { FollowUpCategory } from '@/types/School/FollowUps/followUp';

export const FOLLOW_UP_CATEGORY_BADGE: Record<FollowUpCategory, { variant: BadgeVariants['variant']; icon: Component }> = {
  Recommendation: { variant: 'teal', icon: Lightbulb },
  Coaching: { variant: 'navy', icon: Dumbbell },
  Note: { variant: 'secondary', icon: StickyNote },
  Evaluation: { variant: 'navyOutline', icon: ClipboardCheck },
};
