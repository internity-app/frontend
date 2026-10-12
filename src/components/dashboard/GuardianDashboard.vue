<script setup lang="ts">
import type { GuardianDashboardData } from '@/types/Dashboard/Dashboard';
import { Users, Building2, MapPin, Activity, CheckSquare, Clock, CalendarClock, AlertCircle, Calendar } from 'lucide-vue-next';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import DashboardAnnouncements from './DashboardAnnouncements.vue';

const props = defineProps<{
  data: GuardianDashboardData;
}>();

const authStore = useAuthStore();

const attendanceVariant = (status?: string | null): BadgeVariants['variant'] => {
  switch (status) {
    case 'present': return 'teal';
    case 'absent': return 'destructive';
    case 'late': return 'warning';
    default: return 'secondary';
  }
};

const formatTime = (time: string | undefined) => {
  if (!time) return '-';
  return time.substring(0, 5);
};
</script>

<template>
  <div class="space-y-6 animate-in fade-in zoom-in-95 duration-500">
    <PageHeader
      :title="`Selamat Datang, ${authStore.user?.full_name || 'Wali Murid'}!`"
      :subtitle="`Memantau aktivitas PKL dari ${data.students?.length || 0} siswa`"
      :icon="Users"
      badge="Dashboard Wali Murid"
    />

    <slot name="filters" />

    <div v-if="!data.students || data.students.length === 0" class="text-center py-10 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center">
      <div class="h-20 w-20 bg-slate-50 rounded-full flex items-center justify-center mb-4">
        <Users :size="32" class="text-slate-400" />
      </div>
      <h3 class="text-lg font-bold text-navy-internity mb-1">Belum ada data siswa</h3>
      <p class="text-slate-500 max-w-sm">Tunggu pihak sekolah untuk menautkan akun siswa dengan Anda atau data belum tersedia.</p>
    </div>

    <div v-else class="grid gap-6 xl:grid-cols-2">
      <div v-for="student in data.students" :key="student.student_id || student.student_name" class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
        <!-- Student Header -->
        <div class="bg-slate-50 p-6 border-b border-slate-100 flex items-center justify-between">
          <div class="flex items-center gap-4">
            <div class="h-12 w-12 bg-navy-internity text-white rounded-full flex items-center justify-center font-bold text-lg shadow-sm">
              {{ student.student_name.charAt(0).toUpperCase() }}
            </div>
            <div>
              <h3 class="text-lg font-bold text-navy-internity leading-tight">{{ student.student_name }}</h3>
              <p class="text-sm text-slate-500 font-medium mt-1">Siswa PKL</p>
            </div>
          </div>
        </div>

        <div class="p-6 flex-1 flex flex-col gap-6">
          <!-- Quick Stats -->
          <div class="grid grid-cols-3 gap-3">
            <div class="bg-teal-50 p-3 rounded-xl border border-teal-100/50 flex flex-col items-center text-center">
              <span class="text-xs font-bold text-teal-800 mb-1 flex items-center gap-1"><Activity :size="12" /> Hadir</span>
              <span class="text-xl font-black text-teal-600">{{ student.attendance_summary?.present || 0 }}</span>
            </div>
            <div class="bg-emerald-50 p-3 rounded-xl border border-emerald-100/50 flex flex-col items-center text-center">
              <span class="text-xs font-bold text-emerald-800 mb-1 flex items-center gap-1"><CheckSquare :size="12" /> Jurnal ACC</span>
              <span class="text-xl font-black text-emerald-600">{{ student.journal_summary?.approved || 0 }}</span>
            </div>
            <div class="bg-amber-50 p-3 rounded-xl border border-amber-100/50 flex flex-col items-center text-center">
              <span class="text-xs font-bold text-amber-800 mb-1 flex items-center gap-1"><Clock :size="12" /> Terlambat</span>
              <span class="text-xl font-black text-amber-600">{{ student.attendance_summary?.late || 0 }}</span>
            </div>
          </div>

          <!-- Info Cards -->
          <div class="grid md:grid-cols-2 gap-4 flex-1">
            <!-- Placement Info -->
            <div class="border border-slate-100 rounded-xl p-4 bg-white shadow-sm flex flex-col">
              <h4 class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <Building2 :size="14" class="text-teal-600" /> Penempatan
              </h4>
              <div v-if="student.placement" class="space-y-3 flex-1">
                <div>
                  <div class="text-sm font-bold text-navy-internity">{{ student.placement.company_name }}</div>
                  <div class="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                    <MapPin :size="12" /> {{ student.placement.branch_name }}
                  </div>
                </div>
                <div class="pt-2 border-t border-slate-50 mt-auto">
                  <div class="text-xs text-slate-400 font-semibold mb-0.5 uppercase">Periode</div>
                  <div class="text-xs font-medium text-slate-600 flex items-center gap-1">
                    <Calendar :size="12" /> {{ student.placement.start_date }} - {{ student.placement.end_date }}
                  </div>
                </div>
              </div>
              <div v-else class="flex items-center gap-2 text-xs font-medium text-amber-600 bg-amber-50 p-3 rounded-lg mt-auto">
                <AlertCircle :size="14" /> Belum ada penempatan
              </div>
            </div>

            <!-- Today Attendance Info -->
            <div class="border border-slate-100 rounded-xl p-4 bg-white shadow-sm flex flex-col">
              <h4 class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <CalendarClock :size="14" class="text-blue-600" /> Status Hari Ini
              </h4>
              <div v-if="student.today_attendance" class="space-y-3 flex-1">
                <div class="flex items-center justify-between">
                  <span class="text-xs text-slate-500 font-medium">Status</span>
                  <Badge :variant="attendanceVariant(student.today_attendance.attendance?.attendance_status)" class="uppercase tracking-wider">
                    {{ student.today_attendance.attendance?.attendance_status || 'BELUM ABSEN' }}
                  </Badge>
                </div>
                <div class="grid grid-cols-2 gap-2">
                  <div class="bg-slate-50 p-2 rounded-lg">
                    <div class="text-xs text-slate-400 font-semibold mb-0.5">JAM MASUK</div>
                    <div class="text-xs font-bold text-slate-700">{{ formatTime(student.today_attendance.work_schedule?.work_start_time) }}</div>
                  </div>
                  <div class="bg-slate-50 p-2 rounded-lg">
                    <div class="text-xs text-slate-400 font-semibold mb-0.5">JAM PULANG</div>
                    <div class="text-xs font-bold text-slate-700">{{ formatTime(student.today_attendance.work_schedule?.work_end_time) }}</div>
                  </div>
                </div>
              </div>
              <div v-else class="flex items-center justify-center text-xs font-medium text-slate-400 bg-slate-50 p-3 rounded-lg flex-1">
                Data tidak tersedia
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Announcements Table -->
    <DashboardAnnouncements :announcements="data.announcements" />
  </div>
</template>
