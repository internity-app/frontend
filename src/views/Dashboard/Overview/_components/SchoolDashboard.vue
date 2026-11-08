<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { SchoolDashboardData } from '@/types/Dashboard/Overview/school';
import { Activity, Building2, Clock, UserCheck, UserX } from '@lucide/vue';
import { useAuthStore } from '@/stores/auth';
import StatCard from '@/components/ui/StatCard.vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import BaseChart from '@/components/ui/chart/BaseChart.vue';
import { barOption, CHART_COLORS } from '@/lib/chart';
import AttendanceTrendChart from './shared/AttendanceTrendChart.vue';
import DashboardActivities from './shared/DashboardActivities.vue';
import DashboardAnnouncements from './shared/DashboardAnnouncements.vue';

const props = defineProps<{
  data: SchoolDashboardData;
}>();

const { t } = useI18n();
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
    categories: placements.map(p => `${p.major_name} (${p.placement_count})`),
    series: [{ name: t('dashboard.school.studentsDataset'), data: placements.map(p => p.placement_count), color: CHART_COLORS.teal }],
    solidGrid: true,
    solidBars: true,
    barMaxWidth: 72,
    strongCategoryLabels: true,
  });
});

</script>

<template>
  <div class="space-y-6 animate-in fade-in zoom-in-95 duration-500">
    <slot name="filters" />

    <PageHeader
      :title="t('dashboard.welcome', { name: authStore.user?.full_name || t('dashboard.school.defaultName') })"
      :subtitle="t('dashboard.school.subtitle')"
      :badge="isAdmin ? t('dashboard.school.badgeAdmin') : t('dashboard.school.badgeSchool')"
    />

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
      <AttendanceTrendChart class="lg:col-span-2" :title="t('dashboard.school.trend')" :trend="data.attendance_trend" />

      <div class="relative">
        <DashboardAnnouncements class="lg:absolute lg:inset-0" :announcements="data.announcements" />
      </div>

      <div class="bg-white p-6 rounded-2xl border border-slate-200 lg:col-span-2">
        <h3 class="text-xl font-bold text-navy-internity mb-6 flex items-center gap-2">
          <Building2 :size="20" class="text-teal-internity" />
          {{ t('dashboard.school.byMajor') }}
        </h3>
        <div class="h-60 w-full">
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
