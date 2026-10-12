import type { BadgeVariants } from '@/components/ui/badge';

export const getScoreVariant = (score: number | null): BadgeVariants['variant'] => {
  if (score === null) return 'outline';
  if (score >= 85) return 'success';
  if (score >= 70) return 'teal';
  if (score >= 55) return 'warning';
  return 'destructive';
};
