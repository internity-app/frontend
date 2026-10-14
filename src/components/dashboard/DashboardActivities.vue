<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { DashboardActivityType, RecentActivity } from '@/types/Dashboard/Dashboard';

defineProps<{
  title: string;
  emptyText: string;
  activities?: RecentActivity[];
}>();

const { t } = useI18n();

const TYPE_VARIANTS: Record<DashboardActivityType, BadgeVariants['variant']> = {
  journal: 'navy',
  attendance: 'teal',
  leave: 'warning',
};

const typeLabel = (type: DashboardActivityType) => (type in TYPE_VARIANTS ? t(`dashboard.activities.types.${type}`) : type);
</script>

<template>
  <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
    <div class="p-6 border-b border-slate-100">
      <h3 class="text-lg font-bold text-navy-internity">{{ title }}</h3>
    </div>

    <Table>
      <TableHeader>
        <TableRow>
          <TableHead class="text-center">{{ t('dashboard.activities.number') }}</TableHead>
          <TableHead>{{ t('dashboard.activities.type') }}</TableHead>
          <TableHead>{{ t('dashboard.activities.student') }}</TableHead>
          <TableHead>{{ t('dashboard.activities.activity') }}</TableHead>
          <TableHead>{{ t('dashboard.activities.time') }}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow v-for="(activity, index) in activities" :key="`${activity.type}-${activity.id}`">
          <TableCell class="text-center">{{ index + 1 }}</TableCell>
          <TableCell>
            <Badge :variant="TYPE_VARIANTS[activity.type] ?? 'secondary'">
              {{ typeLabel(activity.type) }}
            </Badge>
          </TableCell>
          <TableCell class="font-semibold text-navy-internity">{{ activity.user || '-' }}</TableCell>
          <TableCell class="text-slate-700">{{ activity.action }}</TableCell>
          <TableCell class="text-slate-500">{{ activity.time }}</TableCell>
        </TableRow>
        <TableEmpty v-if="!activities?.length" :colspan="5">{{ emptyText }}</TableEmpty>
      </TableBody>
    </Table>
  </div>
</template>
