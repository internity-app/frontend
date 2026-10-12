<script setup lang="ts">
import { Bell } from 'lucide-vue-next';
import type { Announcement } from '@/types/Dashboard/Dashboard';

defineProps<{
  announcements?: Announcement[];
}>();
</script>

<template>
  <!-- Announcements Table -->
  <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
    <div class="p-6 border-b border-slate-100 flex items-center justify-between">
      <h3 class="text-lg font-bold text-navy-internity flex items-center gap-2">
        <Bell :size="20" class="text-teal-internity" />
        Pengumuman
      </h3>
    </div>
    <div v-if="announcements && announcements.length > 0" class="overflow-x-auto">
      <table class="w-full text-left border-collapse">
        <thead>
          <tr class="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
            <th class="px-6 py-4 font-medium">JUDUL</th>
            <th class="px-6 py-4 font-medium">ISI</th>
            <th class="px-6 py-4 font-medium">TANGGAL</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 text-sm">
          <tr v-for="announcement in announcements" :key="announcement.id" class="hover:bg-slate-50 transition-colors">
            <td class="px-6 py-4 font-semibold text-slate-700 whitespace-nowrap">{{ announcement.title }}</td>
            <td class="px-6 py-4 text-slate-600">
              <div class="line-clamp-1 max-w-md">{{ announcement.content }}</div>
            </td>
            <td class="px-6 py-4 text-slate-500 whitespace-nowrap">{{ new Date(announcement.created_at).toLocaleDateString('id-ID') }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <div v-else class="p-8 text-center text-slate-500 text-sm flex flex-col items-center justify-center">
      <Bell :size="32" class="text-slate-300 mb-3" />
      Tidak ada pengumuman
    </div>
  </div>
</template>
