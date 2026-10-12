<script setup lang="ts">
import { Bell } from 'lucide-vue-next';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { Announcement } from '@/types/Dashboard/Dashboard';

defineProps<{
  announcements?: Announcement[];
}>();
</script>

<template>
  <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
    <div class="p-6 border-b border-slate-100 flex items-center justify-between">
      <h3 class="text-lg font-bold text-navy-internity flex items-center gap-2">
        <Bell :size="20" class="text-teal-internity" />
        Pengumuman
      </h3>
    </div>
    <div v-if="announcements && announcements.length > 0">
      <Table>
        <TableHeader>
          <TableRow class="bg-slate-50 hover:bg-slate-50">
            <TableHead class="px-6 py-4 text-xs font-medium uppercase tracking-wider text-slate-500">JUDUL</TableHead>
            <TableHead class="px-6 py-4 text-xs font-medium uppercase tracking-wider text-slate-500">ISI</TableHead>
            <TableHead class="px-6 py-4 text-xs font-medium uppercase tracking-wider text-slate-500">TANGGAL</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody class="text-sm">
          <TableRow v-for="announcement in announcements" :key="announcement.id" class="border-slate-100 hover:bg-slate-50">
            <TableCell class="px-6 py-4 font-semibold text-slate-700 whitespace-nowrap">{{ announcement.title }}</TableCell>
            <TableCell class="px-6 py-4 text-slate-600">
              <div class="line-clamp-1 max-w-md">{{ announcement.content }}</div>
            </TableCell>
            <TableCell class="px-6 py-4 text-slate-500 whitespace-nowrap">{{ new Date(announcement.created_at).toLocaleDateString('id-ID') }}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
    <div v-else class="p-8 text-center text-slate-500 text-sm flex flex-col items-center justify-center">
      <Bell :size="32" class="text-slate-300 mb-3" />
      Tidak ada pengumuman
    </div>
  </div>
</template>
