<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Bell } from '@lucide/vue';
import { formatDate } from '@/lib/date';
import type { DashboardAnnouncement } from '@/types/Dashboard/Overview/common';

defineProps<{
  announcements?: DashboardAnnouncement[];
}>();

const { t } = useI18n();
</script>

<template>
  <div class="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white">
    <div class="flex shrink-0 items-center gap-2 border-b border-slate-100 px-5 py-4">
      <Bell :size="18" class="text-teal-internity" />
      <h3 class="text-xl font-bold text-navy-internity">{{ t('dashboard.announcements.title') }}</h3>
    </div>

    <ul v-if="announcements?.length" class="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto">
      <li v-for="announcement in announcements" :key="announcement.id" class="flex flex-col gap-1 px-5 py-3 transition-colors hover:bg-slate-50">
        <p class="truncate text-base font-semibold text-navy-internity">{{ announcement.title }}</p>
        <p class="line-clamp-2 text-sm text-slate-600">{{ announcement.content }}</p>
        <p class="text-xs text-slate-400">{{ formatDate(announcement.created_at) }}</p>
      </li>
    </ul>

    <div v-else class="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center text-sm text-slate-500">
      <Bell :size="28" class="text-slate-300" />
      {{ t('dashboard.announcements.empty') }}
    </div>
  </div>
</template>
