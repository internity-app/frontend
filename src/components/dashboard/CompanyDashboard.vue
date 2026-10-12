<script setup lang="ts">
import { computed } from 'vue';
import type { CompanyDashboardData } from '@/types/Dashboard/Dashboard';
import { Users, FileText, CheckSquare, Activity, ClipboardList } from 'lucide-vue-next';
import { Chart as ChartJS, Title, Tooltip, Legend, LineElement, PointElement, CategoryScale, LinearScale } from 'chart.js';
import { Line } from 'vue-chartjs';
import { useAuthStore } from '@/stores/auth';
import StatCard from '@/components/ui/StatCard.vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import DashboardActivities from './DashboardActivities.vue';

ChartJS.register(Title, Tooltip, Legend, LineElement, PointElement, CategoryScale, LinearScale);

const props = defineProps<{
  data: CompanyDashboardData;
}>();

const authStore = useAuthStore();

const trendChartData = computed(() => {
  const trends = props.data.attendance_trend || [];
  return {
    labels: trends.map(t => t.day),
    datasets: [
      { label: 'Hadir', backgroundColor: '#0F8389', borderColor: '#0F8389', data: trends.map(t => t.present), tension: 0.4 },
      { label: 'Terlambat', backgroundColor: '#F59E0B', borderColor: '#F59E0B', data: trends.map(t => t.late), tension: 0.4 },
      { label: 'Tidak Hadir', backgroundColor: '#EF4444', borderColor: '#EF4444', data: trends.map(t => t.absent), tension: 0.4 },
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
      :title="`Selamat Datang, ${authStore.user?.full_name || 'Industri'}!`"
      subtitle="Pantau aktivitas siswa PKL dan verifikasi dokumen"
      badge="Dashboard Industri"
    />

    <slot name="filters" />

    <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <StatCard
        title="Siswa PKL Aktif"
        :value="data.active_students_count || 0"
        :icon="Users"
        variant="teal-internity"
      />

      <StatCard
        title="Verifikasi Jurnal"
        :value="data.pending_verification?.journals || 0"
        :icon="FileText"
        variant="amber"
      />

      <StatCard
        title="Verifikasi Absen"
        :value="data.pending_verification?.attendances || 0"
        :icon="CheckSquare"
        variant="blue"
      />

      <StatCard
        title="Pengajuan Izin"
        :value="data.pending_verification?.leaves || 0"
        :icon="ClipboardList"
        variant="navy-internity"
      />
    </div>

    <div class="grid lg:grid-cols-3 gap-6">
      <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm lg:col-span-2">
        <h3 class="text-lg font-bold text-navy-internity mb-6 flex items-center gap-2">
          <Activity :size="20" class="text-teal-internity" />
          Tren Kehadiran (7 Hari Terakhir)
        </h3>
        <div class="h-72 w-full">
          <Line :data="trendChartData" :options="chartOptions" />
        </div>
      </div>

      <DashboardActivities
        title="Menunggu Verifikasi"
        empty-text="Tidak ada yang menunggu verifikasi."
        :activities="data.recent_activities"
      />
    </div>
  </div>
</template>
