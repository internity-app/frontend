<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { CompanyDashboardData } from '@/types/Dashboard/Dashboard';
import { Users, FileText, CheckSquare, Activity, ClipboardList } from 'lucide-vue-next';
import { useAuthStore } from '@/stores/auth';
import StatCard from '@/components/ui/StatCard.vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import BaseChart from '@/components/ui/chart/BaseChart.vue';
import { lineOption, CHART_COLORS } from '@/lib/chart';
import DashboardActivities from './DashboardActivities.vue';
import DashboardAnnouncements from './DashboardAnnouncements.vue';
import { trendDayLabel } from './trendLabel';

const props = defineProps<{
  data: CompanyDashboardData;
}>();

const { t, te } = useI18n();
const authStore = useAuthStore();

const isTrendEmpty = computed(() =>
  (props.data.attendance_trend ?? []).every((day) => day.present + day.late + day.absent === 0)
);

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
      :title="t('dashboard.welcome', { name: authStore.user?.full_name || t('dashboard.company.defaultName') })"
      :subtitle="t('dashboard.company.subtitle')"
      :badge="t('dashboard.company.badge')"
    />

    <slot name="filters" />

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
      <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm lg:col-span-2">
        <h3 class="text-lg font-bold text-navy-internity mb-6 flex items-center gap-2">
          <Activity :size="20" class="text-teal-internity" />
          {{ t('dashboard.company.trend') }}
        </h3>
        <div class="h-72 w-full">
          <BaseChart :option="trendChartOption" :empty="isTrendEmpty" :empty-text="t('dashboard.trendEmpty')" />
        </div>
      </div>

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
