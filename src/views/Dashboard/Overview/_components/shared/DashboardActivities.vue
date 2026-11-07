<script setup lang="ts">
import type { Component } from 'vue';
import { useI18n } from 'vue-i18n';
import { Activity, BookOpen, CalendarCheck, ClipboardList } from '@lucide/vue';
import type { DashboardActivity, DashboardActivityType } from '@/types/Dashboard/Overview/common';

defineProps<{
  title: string;
  emptyText: string;
  activities?: DashboardActivity[];
}>();

const { t } = useI18n();

const TYPE_STYLES: Record<DashboardActivityType, { icon: Component; class: string }> = {
  journal: { icon: BookOpen, class: 'bg-navy-soft-internity text-navy-internity' },
  attendance: { icon: CalendarCheck, class: 'bg-teal-soft-internity text-teal-dark-hover-internity' },
  leave: { icon: ClipboardList, class: 'bg-amber-100 text-amber-800' },
};

const styleOf = (type: DashboardActivityType) => TYPE_STYLES[type] ?? { icon: Activity, class: 'bg-slate-100 text-slate-600' };
const typeLabel = (type: DashboardActivityType) => (type in TYPE_STYLES ? t(`dashboard.activities.types.${type}`) : type);
</script>

<template>
  <div class="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
    <div class="flex shrink-0 items-center gap-2 border-b border-slate-100 px-5 py-4">
      <Activity :size="18" class="text-teal-internity" />
      <h3 class="text-base font-bold text-navy-internity">{{ title }}</h3>
    </div>

    <ul v-if="activities?.length" class="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto">
      <li v-for="activity in activities" :key="`${activity.type}-${activity.id}`" class="flex items-start gap-3 px-5 py-3.5 transition-colors hover:bg-slate-50">
        <span :class="['flex size-9 shrink-0 items-center justify-center rounded-full', styleOf(activity.type).class]">
          <component :is="styleOf(activity.type).icon" class="size-4" />
        </span>
        <div class="min-w-0 flex-1">
          <p class="truncate text-sm font-semibold text-navy-internity">{{ activity.user || '-' }}</p>
          <p class="line-clamp-2 text-sm text-slate-600">{{ activity.action }}</p>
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
