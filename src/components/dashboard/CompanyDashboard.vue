<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { CompanyDashboardData } from '@/types/Dashboard/Dashboard';
import { Users, FileText, CheckSquare, Activity, ClipboardList } from 'lucide-vue-next';
import { Chart as ChartJS, Title, Tooltip, Legend, LineElement, PointElement, CategoryScale, LinearScale } from 'chart.js';
import { Line } from 'vue-chartjs';
import { useAuthStore } from '@/stores/auth';
import StatCard from '@/components/ui/StatCard.vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import DashboardActivities from './DashboardActivities.vue';
import DashboardAnnouncements from './DashboardAnnouncements.vue';
import { trendDayLabel } from './trendLabel';

ChartJS.register(Title, Tooltip, Legend, LineElement, PointElement, CategoryScale, LinearScale);

const props = defineProps<{
  data: CompanyDashboardData;
}>();

const { t, te } = useI18n();
const authStore = useAuthStore();

const trendChartData = computed(() => {
  const trends = props.data.attendance_trend || [];
  return {
    labels: trends.map(item => trendDayLabel(item.day, t, te)),
    datasets: [
      { label: t('dashboard.present'), backgroundColor: '#0F8389', borderColor: '#0F8389', data: trends.map(item => item.present), tension: 0.4 },
      { label: t('dashboard.late'), backgroundColor: '#F59E0B', borderColor: '#F59E0B', data: trends.map(item => item.late), tension: 0.4 },
      { label: t('dashboard.absent'), backgroundColor: '#EF4444', borderColor: '#EF4444', data: trends.map(item => item.absent), tension: 0.4 },
    ]
  };
});

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { position: 'top' as const }
  },
  scales: {
    y: { beginAtZero: true, ticks: { stepSize: 1 } }
  }
};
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

    <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
      <h3 class="text-lg font-bold text-navy-internity mb-6 flex items-center gap-2">
        <Activity :size="20" class="text-teal-internity" />
        {{ t('dashboard.company.trend') }}
      </h3>
      <div class="h-72 w-full">
        <Line :data="trendChartData" :options="chartOptions" />
      </div>
    </div>

    <div class="grid lg:grid-cols-2 gap-6 items-start">
      <DashboardActivities
        :title="t('dashboard.company.pendingTitle')"
        :empty-text="t('dashboard.company.pendingEmpty')"
        :activities="data.recent_activities"
      />

      <DashboardAnnouncements :announcements="data.announcements" />
    </div>
  </div>
</template>
