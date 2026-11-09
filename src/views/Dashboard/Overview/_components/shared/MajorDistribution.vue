<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { GraduationCap } from '@lucide/vue';
import DashboardCardHeader from './DashboardCardHeader.vue';

const props = defineProps<{
  title: string;
  majors?: Array<{ major_name: string; placement_count: number }>;
}>();

const { t } = useI18n();

const SEGMENT_COLORS = ['bg-teal-internity', 'bg-teal-dark-internity', 'bg-teal-deep-internity', 'bg-teal-soft-internity', 'bg-navy-internity', 'bg-navy-soft-internity'];

const total = computed(() => (props.majors ?? []).reduce((sum, major) => sum + major.placement_count, 0));

const segments = computed(() => (props.majors ?? [])
  .filter((major) => major.placement_count > 0)
  .map((major, index) => ({
    name: major.major_name,
    count: major.placement_count,
    percent: total.value ? Math.round((major.placement_count / total.value) * 1000) / 10 : 0,
    color: SEGMENT_COLORS[index % SEGMENT_COLORS.length],
  })));
</script>

<template>
  <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
    <DashboardCardHeader
      :icon="GraduationCap"
      :title="title"
      :subtitle="segments.length ? t('dashboard.school.byMajorSummary', { total, count: segments.length }) : undefined"
    />

    <template v-if="segments.length">
      <div class="mt-5 flex h-5 w-full gap-1 overflow-hidden rounded-full">
        <span
          v-for="segment in segments"
          :key="segment.name"
          :class="['h-full first:rounded-l-full last:rounded-r-full', segment.color]"
          :style="{ width: `${segment.percent}%` }"
          :title="`${segment.name}: ${segment.count}`"
        />
      </div>

      <ul class="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <li v-for="segment in segments" :key="segment.name" class="min-w-0">
          <p class="flex items-start gap-2 text-sm font-semibold leading-snug text-navy-internity">
            <span :class="['mt-1 size-2.5 shrink-0 rounded-sm', segment.color]" />
            {{ segment.name }}
          </p>
          <p class="mt-2 flex items-baseline gap-1.5">
            <span class="text-xl font-bold tracking-tight text-navy-internity">{{ segment.count }}</span>
            <span class="text-xs text-slate-500">{{ t('dashboard.school.majorShare', { percent: segment.percent }) }}</span>
          </p>
        </li>
      </ul>
    </template>

    <p v-else class="mt-5 rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
      {{ t('dashboard.school.byMajorEmpty') }}
    </p>
  </div>
</template>
