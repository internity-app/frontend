<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { SchoolDashboardData } from '@/types/Dashboard/Dashboard';
import { Activity, Building2, Clock, UserCheck, UserX } from 'lucide-vue-next';
import { useAuthStore } from '@/stores/auth';
import StatCard from '@/components/ui/StatCard.vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import BaseChart from '@/components/ui/chart/BaseChart.vue';
import { barOption, lineOption, CHART_COLORS } from '@/lib/chart';
import DashboardActivities from './DashboardActivities.vue';
import DashboardAnnouncements from './DashboardAnnouncements.vue';
import { trendDayLabel } from './trendLabel';

const props = defineProps<{
  data: SchoolDashboardData;
}>();

const { t, te } = useI18n();
const authStore = useAuthStore();

const isAdmin = computed(() => props.data.role === 'admin');

const trendTotals = computed(() =>
  (props.data.attendance_trend ?? []).reduce(
    (acc, day) => ({ present: acc.present + day.present, late: acc.late + day.late, absent: acc.absent + day.absent }),
    { present: 0, late: 0, absent: 0 }
  )
);

const placementChartOption = computed(() => {
  const placements = props.data.placements_by_major || [];
  return barOption({
    categories: placements.map(p => p.major_name),
    series: [{ name: t('dashboard.school.studentsDataset'), data: placements.map(p => p.placement_count), color: CHART_COLORS.teal }],
    valueLabels: true,
  });
});

const trendChartOption = computed(() => {
  const trends = props.data.attendance_trend || [];
  return lineOption({
    categories: trends.map(item => trendDayLabel(item.day, t, te)),
    series: [
      { name: t('dashboard.present'), data: trends.map(item => item.present), color: CHART_COLORS.teal },
      { name: t('dashboard.late'), data: trends.map(item => item.late), color: CHART_COLORS.amber },
      { name: t('dashboard.absent'), data: trends.map(item => item.absent), color: CHART_COLORS.red },
    ],
  });
});
</script>

<template>
  <div class="space-y-6 animate-in fade-in zoom-in-95 duration-500">
    <PageHeader
      :title="t('dashboard.welcome', { name: authStore.user?.full_name || t('dashboard.school.defaultName') })"
      :subtitle="t('dashboard.school.subtitle')"
      :badge="isAdmin ? t('dashboard.school.badgeAdmin') : t('dashboard.school.badgeSchool')"
    />

    <slot name="filters" />

    <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <StatCard
        :title="t('dashboard.school.attendanceRate')"
        :value="`${data.overall_attendance_rate || 0}%`"
        :icon="Activity"
        :scopeNote="t('dashboard.school.attendanceRateNote')"
        variant="teal-internity"
      />

      <StatCard
        :title="t('dashboard.present')"
        :value="trendTotals.present"
        :icon="UserCheck"
        :scopeNote="t('dashboard.school.last7Days')"
        variant="success"
      />

      <StatCard
        :title="t('dashboard.late')"
        :value="trendTotals.late"
        :icon="Clock"
        :scopeNote="t('dashboard.school.last7Days')"
        variant="amber"
      />

      <StatCard
        :title="t('dashboard.absent')"
        :value="trendTotals.absent"
        :icon="UserX"
        :scopeNote="t('dashboard.school.last7Days')"
        variant="danger"
      />
    </div>

    <!-- Kartu samping di layar lebar mengikuti tinggi kartu grafik; isinya menggulir sendiri. -->
    <div class="grid gap-6 lg:grid-cols-3">
      <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm lg:col-span-2">
        <h3 class="text-lg font-bold text-navy-internity mb-6 flex items-center gap-2">
          <Activity :size="20" class="text-teal-internity" />
          {{ t('dashboard.school.trend') }}
        </h3>
        <div class="h-72 w-full">
          <BaseChart
            :option="trendChartOption"
            :empty="trendTotals.present + trendTotals.late + trendTotals.absent === 0"
            :empty-text="t('dashboard.trendEmpty')"
          />
        </div>
      </div>

      <div class="relative">
        <DashboardAnnouncements class="lg:absolute lg:inset-0" :announcements="data.announcements" />
      </div>

      <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm lg:col-span-2">
        <h3 class="text-lg font-bold text-navy-internity mb-6 flex items-center gap-2">
          <Building2 :size="20" class="text-teal-internity" />
          {{ t('dashboard.school.byMajor') }}
        </h3>
        <div class="h-72 w-full">
          <BaseChart :option="placementChartOption" />
        </div>
      </div>

      <div class="relative">
        <DashboardActivities
          class="lg:absolute lg:inset-0"
          :title="t('dashboard.school.recentTitle')"
          :empty-text="t('dashboard.school.recentEmpty')"
          :activities="data.recent_activities"
        />
      </div>
    </div>
  </div>
</template>
