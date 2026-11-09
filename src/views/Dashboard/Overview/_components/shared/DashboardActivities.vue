<script setup lang="ts">
import type { Component } from 'vue';
import { useI18n } from 'vue-i18n';
import { Activity, BookOpen, CalendarCheck, ClipboardList } from '@lucide/vue';
import type { DashboardActivity, DashboardActivityType } from '@/types/Dashboard/Overview/common';
import DashboardCardHeader from './DashboardCardHeader.vue';

defineProps<{
  title: string;
  emptyText: string;
  activities?: DashboardActivity[];
}>();

const { t } = useI18n();

const TYPE_STYLES: Record<DashboardActivityType, { icon: Component; tile: string }> = {
  journal: { icon: BookOpen, tile: 'bg-teal-internity/10 text-teal-internity' },
  attendance: { icon: CalendarCheck, tile: 'bg-green-100 text-green-700' },
  leave: { icon: ClipboardList, tile: 'bg-amber-100 text-amber-700' },
};

const styleOf = (type: DashboardActivityType) => TYPE_STYLES[type] ?? { icon: Activity, tile: 'bg-slate-100 text-slate-600' };
const typeLabel = (type: DashboardActivityType) => (type in TYPE_STYLES ? t(`dashboard.activities.types.${type}`) : type);
</script>

<template>
  <div class="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
    <div class="shrink-0 px-5 pt-5 pb-3">
      <DashboardCardHeader :icon="Activity" :title="title" />
    </div>

    <ul v-if="activities?.length" class="min-h-0 flex-1 overflow-y-auto px-5 pb-4">
      <li v-for="activity in activities" :key="`${activity.type}-${activity.id}`" class="flex items-start gap-3 py-2.5">
        <span :class="['flex size-9 shrink-0 items-center justify-center rounded-xl', styleOf(activity.type).tile]">
          <component :is="styleOf(activity.type).icon" class="size-4" />
        </span>
        <div class="min-w-0 flex-1">
          <p class="line-clamp-2 text-sm text-slate-600">
            <span class="font-semibold text-navy-internity">{{ activity.user || '-' }}</span>
            {{ activity.action }}
          </p>
          <p class="mt-0.5 text-xs text-slate-400">{{ typeLabel(activity.type) }} · {{ activity.time }}</p>
        </div>
      </li>
    </ul>

    <div v-else class="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center text-sm text-slate-500">
      <Activity :size="28" class="text-slate-300" />
      {{ emptyText }}
    </div>
  </div>
</template>
