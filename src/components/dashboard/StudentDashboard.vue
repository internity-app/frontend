<script setup lang="ts">
import { computed } from 'vue';
import type { StudentDashboardData } from '@/types/Dashboard/Dashboard';
import { Building2, ClipboardList, Clock, Activity, FileCheck2, AlertCircle, CalendarClock, BookOpen, UserCheck } from 'lucide-vue-next';
import { Chart as ChartJS, Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale } from 'chart.js';
import { Bar } from 'vue-chartjs';
import StatCard from '@/components/ui/StatCard.vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import DashboardAnnouncements from './DashboardAnnouncements.vue';

ChartJS.register(Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale);

const props = defineProps<{
  data: StudentDashboardData;
}>();

const attendanceVariant = (status?: string | null): BadgeVariants['variant'] => {
  switch (status) {
    case 'present': return 'teal';
    case 'absent': return 'destructive';
    case 'late': return 'warning';
    default: return 'secondary';
  }
};

const attendanceChartData = computed(() => {
  const summary = props.data.attendance_summary;
  return {
    labels: ['Hadir', 'Terlambat', 'Sakit', 'Izin', 'Alfa', 'Dispensasi', 'Kompensasi'],
    datasets: [
      {
        label: 'Kehadiran',
        backgroundColor: ['#0F8389', '#F59E0B', '#3B82F6', '#6366F1', '#EF4444', '#8B5CF6', '#10B981'],
        data: [
          summary?.present || 0,
          summary?.late || 0,
          summary?.sick || 0,
          summary?.permission || 0,
          summary?.alfa || 0,
          summary?.dispensation || 0,
          summary?.compensation || 0,
        ]
      }
    ]
  }
});

const journalChartData = computed(() => {
  const summary = props.data.journal_summary;
  return {
    labels: ['Total', 'Disetujui', 'Menunggu', 'Revisi', 'Ditolak'],
    datasets: [
      {
        label: 'Jurnal',
        backgroundColor: ['#6366F1', '#10B981', '#F59E0B', '#3B82F6', '#EF4444'],
        data: [
          summary?.total_submitted || 0,
          summary?.approved || 0,
          summary?.pending || 0,
          summary?.revision || 0,
          summary?.rejected || 0,
        ]
      }
    ]
  }
});

const barChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false }
  },
  scales: {
    y: { beginAtZero: true, ticks: { stepSize: 1 } }
  }
};

const formatTime = (time: string | undefined) => {
  if (!time) return '-';
  return time.substring(0, 5);
};
</script>

<template>
  <div class="space-y-6 animate-in fade-in zoom-in-95 duration-500">
    <!-- Header info -->
    <PageHeader
      :title="`Selamat Datang, ${data.student_name}!`"
      subtitle="Selamat bekerja dan belajar hari ini! Tetap semangat."
      badge="Dashboard Siswa"
    />

    <slot name="filters" />

    <!-- Quick Stats Cards -->
    <div class="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        title="Total Jurnal"
        :value="data.journal_summary?.total_submitted || 0"
        :icon="BookOpen"
        scopeNote="Terkirim"
        variant="navy-internity"
      />
      <StatCard
        title="Jurnal Disetujui"
        :value="data.journal_summary?.approved || 0"
        :icon="FileCheck2"
        scopeNote="Laporan valid"
        variant="success"
      />
      <StatCard
        title="Total Hadir"
        :value="data.attendance_summary?.present || 0"
        :icon="UserCheck"
        scopeNote="Hari efektif"
        variant="teal-internity"
      />
      <StatCard
        title="Terlambat"
        :value="data.attendance_summary?.late || 0"
        :icon="Clock"
        scopeNote="Perlu perhatian"
        variant="amber"
      />
    </div>

    <div class="grid lg:grid-cols-2 gap-6">
      <!-- Placement Card -->
      <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col h-full">
        <div class="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100">
          <div class="h-10 w-10 bg-teal-50 text-teal-600 rounded-xl flex items-center justify-center">
            <Building2 :size="20" />
          </div>
          <h3 class="text-lg font-bold text-navy-internity">Informasi Penempatan Magang</h3>
        </div>
        
        <div v-if="data.placement" class="grid grid-cols-2 gap-y-6 gap-x-4">
          <div>
            <div class="text-xs text-slate-400 font-semibold mb-1">PERUSAHAAN / INDUSTRI</div>
            <div class="text-sm font-bold text-slate-700">{{ data.placement.company_name }}</div>
          </div>
          <div>
            <div class="text-xs text-slate-400 font-semibold mb-1">LOKASI / CABANG</div>
            <div class="text-sm font-bold text-slate-700">{{ data.placement.branch_name }}</div>
          </div>
          <div>
            <div class="text-xs text-slate-400 font-semibold mb-1">TANGGAL MULAI</div>
            <div class="text-sm font-bold text-slate-700">{{ data.placement.start_date }}</div>
          </div>
          <div>
            <div class="text-xs text-slate-400 font-semibold mb-1">TANGGAL BERAKHIR</div>
            <div class="text-sm font-bold text-slate-700">{{ data.placement.end_date }}</div>
          </div>
        </div>
        <div v-else class="text-sm font-medium text-amber-700 bg-amber-50 p-4 rounded-xl flex items-center gap-2">
          <AlertCircle :size="18" />
          Belum ada penempatan aktif
        </div>
      </div>

      <!-- Today Attendance Card -->
      <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col h-full">
        <div class="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100">
          <div class="h-10 w-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
            <CalendarClock :size="20" />
          </div>
          <h3 class="text-lg font-bold text-navy-internity">Status Hari Ini</h3>
        </div>

        <div v-if="data.today_attendance" class="flex flex-col space-y-4">
          <div class="flex justify-between items-center pb-3 border-b border-slate-100">
            <span class="text-sm text-slate-500 font-medium">Tipe Penempatan</span>
            <span class="text-sm font-bold text-slate-700">{{ data.today_attendance.placement_type || '-' }}</span>
          </div>
          <div class="flex justify-between items-center pb-3 border-b border-slate-100">
            <span class="text-sm text-slate-500 font-medium">Jam Masuk</span>
            <span class="text-sm font-bold text-slate-700">{{ formatTime(data.today_attendance.work_schedule?.work_start_time) }}</span>
          </div>
          <div class="flex justify-between items-center pb-3 border-b border-slate-100">
            <span class="text-sm text-slate-500 font-medium">Jam Pulang</span>
            <span class="text-sm font-bold text-slate-700">{{ formatTime(data.today_attendance.work_schedule?.work_end_time) }}</span>
          </div>
          <div class="flex justify-between items-center pb-3 border-b border-slate-100">
            <span class="text-sm text-slate-500 font-medium">Toleransi Terlambat</span>
            <span class="text-sm font-bold text-slate-700">{{ formatTime(data.today_attendance.work_schedule?.late_after) }}</span>
          </div>
          <div class="flex justify-between items-center">
            <span class="text-sm text-slate-500 font-medium">Status Anda</span>
            <Badge :variant="attendanceVariant(data.today_attendance.attendance?.attendance_status)" class="uppercase tracking-wider">
              {{ data.today_attendance.attendance?.attendance_status || 'BELUM ABSEN' }}
            </Badge>
          </div>
        </div>
        <div v-else class="text-sm font-medium text-slate-500 bg-slate-50 p-4 rounded-xl flex items-center justify-center h-full">
          Data tidak tersedia
        </div>
      </div>
    </div>

    <!-- Charts Section -->
    <div class="grid lg:grid-cols-2 gap-6">
      <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h3 class="text-lg font-bold text-navy-internity mb-6 flex items-center gap-2">
          <Activity :size="20" class="text-teal-internity" />
          Statistik Kehadiran
        </h3>
        <div class="h-64 w-full">
          <Bar :data="attendanceChartData" :options="barChartOptions" />
        </div>
      </div>

      <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h3 class="text-lg font-bold text-navy-internity mb-6 flex items-center gap-2">
          <ClipboardList :size="20" class="text-teal-internity" />
          Status Jurnal
        </h3>
        <div class="h-64 w-full">
          <Bar :data="journalChartData" :options="barChartOptions" />
        </div>
      </div>
    </div>
    
    <!-- Announcements Table -->
    <DashboardAnnouncements :announcements="data.announcements" />
  </div>
</template>

