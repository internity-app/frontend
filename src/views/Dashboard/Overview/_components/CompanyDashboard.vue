<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { CompanyDashboardData } from '@/types/Dashboard/Overview/company';
import { Users, FileText, CheckSquare, ClipboardList } from '@lucide/vue';
import { useAuthStore } from '@/stores/auth';
import StatCard from '@/components/ui/StatCard.vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import AttendanceTrendChart from './shared/AttendanceTrendChart.vue';
import DashboardActivities from './shared/DashboardActivities.vue';
import DashboardAnnouncements from './shared/DashboardAnnouncements.vue';

defineProps<{
  data: CompanyDashboardData;
}>();

const { t } = useI18n();
const authStore = useAuthStore();
</script>

<template>
  <div class="space-y-6 animate-in fade-in zoom-in-95 duration-500">
    <slot name="filters" />

    <PageHeader
      :title="t('dashboard.welcome', { name: authStore.user?.full_name || t('dashboard.company.defaultName') })"
      :subtitle="t('dashboard.company.subtitle')"
      :badge="t('dashboard.company.badge')"
    />

    <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <StatCard
        :title="t('dashboard.company.activeStudents')"
        :value="data.active_students_count || 0"
        :icon="Users"
        variant="teal-internity"
      />

      <StatCard
        :title="t('dashboard.company.journalVerification')"
        :value="data.pending_verification?.journals || 0"
        :icon="FileText"
        variant="amber"
      />

      <StatCard
        :title="t('dashboard.company.attendanceVerification')"
        :value="data.pending_verification?.attendances || 0"
        :icon="CheckSquare"
        variant="blue"
      />

      <StatCard
        :title="t('dashboard.company.leaveRequests')"
        :value="data.pending_verification?.leaves || 0"
        :icon="ClipboardList"
        variant="amber"
      />
    </div>

    <div class="grid gap-6 lg:grid-cols-3">
      <AttendanceTrendChart class="lg:col-span-2" :title="t('dashboard.company.trend')" :trend="data.attendance_trend" />

      <div class="relative">
        <DashboardAnnouncements class="lg:absolute lg:inset-0" :announcements="data.announcements" />
      </div>
    </div>

    <DashboardActivities
      :title="t('dashboard.company.pendingTitle')"
      :empty-text="t('dashboard.company.pendingEmpty')"
      :activities="data.recent_activities"
    />
  </div>
</template>
