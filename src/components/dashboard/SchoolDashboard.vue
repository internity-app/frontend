<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { SchoolDashboardData } from '@/types/Dashboard/Dashboard';
import { Activity, GraduationCap, MapPin, Building2 } from 'lucide-vue-next';
import { Chart as ChartJS, Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale, PointElement, LineElement } from 'chart.js';
import { Bar, Line } from 'vue-chartjs';
import { useAuthStore } from '@/stores/auth';
import StatCard from '@/components/ui/StatCard.vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import DashboardActivities from './DashboardActivities.vue';

ChartJS.register(Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale, PointElement, LineElement);

const props = defineProps<{
  data: SchoolDashboardData;
}>();

const { t } = useI18n();
const authStore = useAuthStore();

const isAdmin = computed(() => props.data.role === 'admin');

const activePlacements = computed(() => (props.data.placements_by_major ?? []).reduce((acc, curr) => acc + curr.placement_count, 0));

const placementChartData = computed(() => {
  const placements = props.data.placements_by_major || [];
  return {
    labels: placements.map(p => p.major_name),
    datasets: [
      {
        label: t('dashboard.school.studentsDataset'),
        backgroundColor: '#0F8389',
        data: placements.map(p => p.placement_count),
      }
    ]
  };
});

const trendChartData = computed(() => {
  const trends = props.data.attendance_trend || [];
  return {
    labels: trends.map(item => item.day),
    datasets: [
      { label: t('dashboard.present'), backgroundColor: '#0F8389', borderColor: '#0F8389', data: trends.map(item => item.present), tension: 0.4 },
      { label: t('dashboard.late'), backgroundColor: '#F59E0B', borderColor: '#F59E0B', data: trends.map(item => item.late), tension: 0.4 },
      { label: t('dashboard.absent'), backgroundColor: '#EF4444', borderColor: '#EF4444', data: trends.map(item => item.absent), tension: 0.4 },
    ]
  };
});

const barOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
};

const lineOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { position: 'top' as const } },
  scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } }
};
</script>

<template>
  <div class="space-y-6 animate-in fade-in zoom-in-95 duration-500">
    <PageHeader
      :title="t('dashboard.welcome', { name: authStore.user?.full_name || t('dashboard.school.defaultName') })"
      :subtitle="t('dashboard.school.subtitle')"
      :badge="isAdmin ? t('dashboard.school.badgeAdmin') : t('dashboard.school.badgeSchool')"
    />

    <slot name="filters" />

    <div class="grid gap-4 md:grid-cols-3">
      <StatCard
        :title="t('dashboard.school.attendanceRate')"
        :value="`${data.overall_attendance_rate || 0}%`"
        :icon="Activity"
        variant="teal-internity"
      />

      <StatCard
        :title="t('dashboard.school.supervision')"
        :value="data.supervision?.assigned_placements || 0"
        :icon="MapPin"
        variant="success"
      />

      <StatCard
        :title="t('dashboard.school.activeStudents')"
        :value="activePlacements"
        :icon="GraduationCap"
        variant="blue"
      />
    </div>

    <div class="grid lg:grid-cols-2 gap-6">
      <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h3 class="text-lg font-bold text-navy-internity mb-6 flex items-center gap-2">
          <Building2 :size="20" class="text-teal-internity" />
          {{ t('dashboard.school.byMajor') }}
        </h3>
        <div class="h-72 w-full">
          <Bar :data="placementChartData" :options="barOptions" />
        </div>
      </div>

      <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h3 class="text-lg font-bold text-navy-internity mb-6 flex items-center gap-2">
          <Activity :size="20" class="text-teal-internity" />
          {{ t('dashboard.school.trend') }}
        </h3>
        <div class="h-72 w-full">
          <Line :data="trendChartData" :options="lineOptions" />
        </div>
      </div>
    </div>

    <DashboardActivities
      :title="t('dashboard.school.recentTitle')"
      :empty-text="t('dashboard.school.recentEmpty')"
      :activities="data.recent_activities"
    />
  </div>
</template>
