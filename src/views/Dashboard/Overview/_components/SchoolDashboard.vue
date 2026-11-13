<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { SchoolDashboardData } from '@/types/Dashboard/Overview/school';
import { Activity, BookOpenCheck, ClipboardList, Clock, UserCheck, UserX } from '@lucide/vue';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import AttendanceTrendChart from './shared/AttendanceTrendChart.vue';
import DashboardActivities from './shared/DashboardActivities.vue';
import DashboardAnnouncements from './shared/DashboardAnnouncements.vue';
import DashboardKpiStrip, { type KpiItem } from './shared/DashboardKpiStrip.vue';
import MajorDistribution from './shared/MajorDistribution.vue';
import DashboardHeaderActions, { type DashboardAction } from './shared/DashboardHeaderActions.vue';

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

const headerActions = computed<DashboardAction[]>(() => [
  { label: t('menu.items.reportAttendances'), icon: ClipboardList, to: '/dashboard/school/reports/attendances', visible: authStore.hasPermission('rekap-attendances:read') },
  { label: t('menu.items.reportDailyReports'), icon: BookOpenCheck, to: '/dashboard/school/reports/daily-reports', visible: authStore.hasPermission('rekap-daily-reports:read') },
]);

const kpis = computed<KpiItem[]>(() => [
  {
    title: t('dashboard.school.attendanceRate'),
    value: `${props.data.overall_attendance_rate || 0}%`,
    note: t('dashboard.school.attendanceRateNote'),
    icon: Activity,
    tone: 'teal',
    progress: (props.data.overall_attendance_rate || 0) / 100,
  },
  { title: t('dashboard.present'), value: trendTotals.value.present, note: t('dashboard.school.last7Days'), icon: UserCheck, tone: 'success' },
  { title: t('dashboard.late'), value: trendTotals.value.late, note: t('dashboard.school.last7Days'), icon: Clock, tone: 'amber' },
  { title: t('dashboard.absent'), value: trendTotals.value.absent, note: t('dashboard.school.last7Days'), icon: UserX, tone: 'danger' },
]);
</script>

<template>
  <div class="space-y-6 animate-in fade-in zoom-in-95 duration-500">
    <PageHeader
      :title="t('dashboard.welcome', { name: authStore.user?.full_name || t('dashboard.school.defaultName') })"
      :subtitle="t('dashboard.school.subtitle')"
      :badge="isAdmin ? t('dashboard.school.badgeAdmin') : t('dashboard.school.badgeSchool')"
    >
      <template #action>
        <DashboardHeaderActions :actions="headerActions" />
      </template>
    </PageHeader>

    <slot name="filters" />

    <DashboardKpiStrip :items="kpis" />

    <!-- Kartu samping di layar lebar mengikuti tinggi kartu di sebelahnya; isinya menggulir sendiri. -->
    <div class="grid gap-6 lg:grid-cols-3">
      <AttendanceTrendChart class="lg:col-span-2" :title="t('dashboard.school.trend')" :trend="data.attendance_trend" />

      <div class="relative min-h-80">
        <DashboardAnnouncements class="h-full lg:absolute lg:inset-0" :announcements="data.announcements" />
      </div>

      <MajorDistribution class="lg:col-span-2" :title="t('dashboard.school.byMajor')" :majors="data.placements_by_major" />

      <div class="relative min-h-80">
        <DashboardActivities
          class="h-full lg:absolute lg:inset-0"
          :title="t('dashboard.school.recentTitle')"
          :empty-text="t('dashboard.school.recentEmpty')"
          :activities="data.recent_activities"
        />
      </div>
    </div>
  </div>
</template>
