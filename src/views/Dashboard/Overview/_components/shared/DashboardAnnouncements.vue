<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Megaphone } from '@lucide/vue';
import { formatDate } from '@/lib/date';
import type { DashboardAnnouncement } from '@/types/Dashboard/Overview/common';
import DashboardCardHeader from './DashboardCardHeader.vue';

defineProps<{
  announcements?: DashboardAnnouncement[];
}>();

const { t } = useI18n();
</script>

<template>
  <div class="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
    <div class="shrink-0 px-5 pt-5 pb-4">
      <DashboardCardHeader :icon="Megaphone" :title="t('dashboard.announcements.title')" />
    </div>

    <ul v-if="announcements?.length" class="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-5 pb-5">
      <li
        v-for="announcement in announcements"
        :key="announcement.id"
        class="flex flex-col gap-1 rounded-xl border-l-4 border-teal-internity bg-slate-50 px-4 py-3"
      >
        <div class="flex items-start justify-between gap-3">
          <p class="truncate text-sm font-semibold text-navy-internity">{{ announcement.title }}</p>
          <p class="shrink-0 text-xs text-slate-400">{{ formatDate(announcement.created_at) }}</p>
        </div>
        <p class="line-clamp-2 text-xs leading-relaxed text-slate-600 md:text-sm">{{ announcement.content }}</p>
      </li>
    </ul>

    <div v-else class="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center text-sm text-slate-500">
      <Megaphone :size="28" class="text-slate-300" />
      {{ t('dashboard.announcements.empty') }}
    </div>
  </div>
</template>
