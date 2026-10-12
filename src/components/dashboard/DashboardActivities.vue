<script setup lang="ts">
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { DashboardActivityType, RecentActivity } from '@/types/Dashboard/Dashboard';

defineProps<{
  title: string;
  emptyText: string;
  activities?: RecentActivity[];
}>();

const TYPE_LABELS: Record<DashboardActivityType, string> = {
  journal: 'Jurnal',
  attendance: 'Absensi',
  leave: 'Izin',
};

const TYPE_VARIANTS: Record<DashboardActivityType, BadgeVariants['variant']> = {
  journal: 'navy',
  attendance: 'teal',
  leave: 'warning',
};
</script>

<template>
  <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
    <div class="p-6 border-b border-slate-100">
      <h3 class="text-lg font-bold text-navy-internity">{{ title }}</h3>
    </div>

    <Table>
      <TableHeader>
        <TableRow>
          <TableHead class="text-center">No</TableHead>
          <TableHead>Jenis</TableHead>
          <TableHead>Siswa</TableHead>
          <TableHead>Aktivitas</TableHead>
          <TableHead>Waktu</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow v-for="(activity, index) in activities" :key="`${activity.type}-${activity.id}`">
          <TableCell class="text-center">{{ index + 1 }}</TableCell>
          <TableCell>
            <Badge :variant="TYPE_VARIANTS[activity.type] ?? 'secondary'">
              {{ TYPE_LABELS[activity.type] ?? activity.type }}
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
