<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Megaphone } from '@lucide/vue';
import { formatDate } from '@/lib/date';
import { intlLocale } from '@/lib/locale';
import { Badge } from '@/components/ui/badge';
import type { DashboardAnnouncement } from '@/types/Dashboard/Overview/common';
import DashboardCardHeader from './DashboardCardHeader.vue';

defineProps<{
  announcements?: DashboardAnnouncement[];
}>();

const { t } = useI18n();

const dayOf = (value: string) => new Date(value).getDate();
const monthOf = (value: string) => new Date(value).toLocaleDateString(intlLocale(), { month: 'short' });
</script>

<template>
  <div class="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
    <div class="flex shrink-0 items-center justify-between gap-3 px-5 pt-5 pb-4">
      <DashboardCardHeader :icon="Megaphone" :title="t('dashboard.announcements.title')" />
      <Badge v-if="announcements?.length" variant="teal">{{ announcements.length }}</Badge>
    </div>

    <ul v-if="announcements?.length" class="flex min-h-0 flex-1 flex-col divide-y divide-slate-100 overflow-y-auto border-t border-slate-100">
      <li
        v-for="announcement in announcements"
        :key="announcement.id"
        class="flex items-start gap-4 px-5 py-4 transition-colors hover:bg-slate-50"
      >
        <div
          class="flex shrink-0 flex-col items-center justify-center rounded-xl bg-teal-internity/10 px-3 py-2 text-teal-dark-internity"
          :title="formatDate(announcement.created_at)"
        >
          <span class="text-lg font-bold leading-none">{{ dayOf(announcement.created_at) }}</span>
          <span class="mt-1 text-xs font-semibold uppercase leading-none">{{ monthOf(announcement.created_at) }}</span>
        </div>

        <div class="min-w-0 flex-1 space-y-1">
          <p class="text-sm font-bold leading-snug text-navy-internity md:text-base">{{ announcement.title }}</p>
          <p class="line-clamp-2 text-sm leading-relaxed text-slate-600">{{ announcement.content }}</p>
        </div>
      </li>
    </ul>

    <div v-else class="flex flex-1 flex-col items-center justify-center gap-2 border-t border-slate-100 p-8 text-center text-sm text-slate-500">
      <Megaphone :size="28" class="text-slate-300" />
      {{ t('dashboard.announcements.empty') }}
    </div>
  </div>
</template>
