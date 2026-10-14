<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Bell } from 'lucide-vue-next';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatDate } from '@/lib/date';
import type { Announcement } from '@/types/Dashboard/Dashboard';

defineProps<{
  announcements?: Announcement[];
}>();

const { t } = useI18n();
</script>

<template>
  <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
    <div class="p-6 border-b border-slate-100 flex items-center justify-between">
      <h3 class="text-lg font-bold text-navy-internity flex items-center gap-2">
        <Bell :size="20" class="text-teal-internity" />
        {{ t('dashboard.announcements.title') }}
      </h3>
    </div>
    <div v-if="announcements && announcements.length > 0">
      <Table>
        <TableHeader>
          <TableRow class="bg-slate-50 hover:bg-slate-50">
            <TableHead class="px-6 py-4 text-xs font-medium uppercase tracking-wider text-slate-500">{{ t('dashboard.announcements.headingTitle') }}</TableHead>
            <TableHead class="px-6 py-4 text-xs font-medium uppercase tracking-wider text-slate-500">{{ t('dashboard.announcements.headingContent') }}</TableHead>
            <TableHead class="px-6 py-4 text-xs font-medium uppercase tracking-wider text-slate-500">{{ t('dashboard.announcements.headingDate') }}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody class="text-sm">
          <TableRow v-for="announcement in announcements" :key="announcement.id" class="border-slate-100 hover:bg-slate-50">
            <TableCell class="px-6 py-4 font-semibold text-slate-700 whitespace-nowrap">{{ announcement.title }}</TableCell>
            <TableCell class="px-6 py-4 text-slate-600">
              <div class="line-clamp-1 max-w-md">{{ announcement.content }}</div>
            </TableCell>
            <TableCell class="px-6 py-4 text-slate-500 whitespace-nowrap">{{ formatDate(announcement.created_at) }}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
    <div v-else class="p-8 text-center text-slate-500 text-sm flex flex-col items-center justify-center">
      <Bell :size="32" class="text-slate-300 mb-3" />
      {{ t('dashboard.announcements.empty') }}
    </div>
  </div>
</template>
