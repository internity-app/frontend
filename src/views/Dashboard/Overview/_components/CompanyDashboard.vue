<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { CompanyDashboardData } from '@/types/Dashboard/Overview/company';
import { Users, FileText, CheckSquare, ClipboardList, BookOpenCheck } from '@lucide/vue';
import { useAuthStore } from '@/lib/stores/auth';
import PageHeader from '@/components/shared/PageHeader.vue';
import AttendanceTrendChart from './shared/AttendanceTrendChart.vue';
import DashboardActivities from './shared/DashboardActivities.vue';
import DashboardAnnouncements from './shared/DashboardAnnouncements.vue';
import DashboardKpiStrip, { type KpiItem } from './shared/DashboardKpiStrip.vue';
import DashboardHeaderActions, { type DashboardAction } from './shared/DashboardHeaderActions.vue';

const props = defineProps<{
  data: CompanyDashboardData;
}>();

const { t } = useI18n();
const authStore = useAuthStore();

const headerActions = computed<DashboardAction[]>(() => [
  { label: t('menu.items.companyReportAttendances'), icon: ClipboardList, to: '/dashboard/company/reports/attendances', visible: authStore.hasRoleType('Company') && authStore.hasPermission('rekap-attendances:read') },
  { label: t('menu.items.companyReportDailyReports'), icon: BookOpenCheck, to: '/dashboard/company/reports/daily-reports', visible: authStore.hasRoleType('Company') && authStore.hasPermission('rekap-daily-reports:read') },
]);

const pendingKpi = (title: string, value: number, icon: KpiItem['icon'], to: string, permission: string): KpiItem => ({
  title,
  value,
  icon,
  tone: value > 0 ? 'amber' : 'success',
  note: t(value > 0 ? 'dashboard.company.needsReview' : 'dashboard.company.allClear'),
  to: authStore.hasPermission(permission) ? to : undefined,
});

const kpis = computed<KpiItem[]>(() => [
  { title: t('dashboard.company.activeStudents'), value: props.data.active_students_count || 0, icon: Users, tone: 'teal' },
  pendingKpi(t('dashboard.company.journalVerification'), props.data.pending_verification?.journals || 0, FileText, '/dashboard/student/daily-reports', 'daily-reports:read'),
  pendingKpi(t('dashboard.company.attendanceVerification'), props.data.pending_verification?.attendances || 0, CheckSquare, '/dashboard/student/attendances', 'attendances:read'),
  pendingKpi(t('dashboard.company.leaveRequests'), props.data.pending_verification?.leaves || 0, ClipboardList, '/dashboard/student/leaves', 'leaves:read'),
]);
</script>

<template>
  <div class="space-y-6 animate-in fade-in duration-300">
    <PageHeader
      :title="t('dashboard.welcome', { name: authStore.user?.full_name || t('dashboard.company.defaultName') })"
      :subtitle="t('dashboard.company.subtitle')"
      :badge="t('dashboard.company.badge')"
    >
      <template #action>
        <DashboardHeaderActions :actions="headerActions" />
      </template>
    </PageHeader>

    <DashboardAnnouncements :announcements="data.announcements" />

    <slot name="filters" />

    <DashboardKpiStrip :items="kpis" />

    <div class="grid gap-6 lg:grid-cols-3">
      <AttendanceTrendChart class="lg:col-span-2" :title="t('dashboard.company.trend')" :trend="data.attendance_trend" />

      <div class="relative min-h-80">
        <DashboardActivities
          class="h-full lg:absolute lg:inset-0"
          :title="t('dashboard.company.pendingTitle')"
          :empty-text="t('dashboard.company.pendingEmpty')"
          :activities="data.recent_activities"
        />
      </div>
    </div>
  </div>
</template>
