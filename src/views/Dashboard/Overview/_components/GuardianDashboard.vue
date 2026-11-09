<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatClock } from '@/lib/date';
import type { GuardianDashboardData } from '@/types/Dashboard/Overview/guardian';
import type { StudentSnapshot } from '@/types/Dashboard/Overview/student';
import { Users, Building2, MapPin, Activity, CheckSquare, Clock, CalendarClock, AlertCircle, Calendar, ClipboardList, BookOpen } from '@lucide/vue';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import { Badge } from '@/components/ui/badge';
import { attendanceStatusVariant, placementDisplay } from '@/lib/dashboard';
import DashboardAnnouncements from './shared/DashboardAnnouncements.vue';
import DashboardHeaderActions, { type DashboardAction } from './shared/DashboardHeaderActions.vue';

const props = defineProps<{
  data: GuardianDashboardData;
}>();

const { t, te } = useI18n();
const authStore = useAuthStore();

const headerActions = computed<DashboardAction[]>(() => [
  { label: t('menu.myStudents'), icon: Users, to: '/dashboard/guardian/my-students', visible: authStore.hasRoleType('guardian') },
  { label: t('menu.items.attendances'), icon: ClipboardList, to: '/dashboard/student/attendances', visible: authStore.hasPermission('attendances:read') },
  { label: t('menu.items.dailyReports'), icon: BookOpen, to: '/dashboard/student/daily-reports', visible: authStore.hasPermission('daily-reports:read') },
]);

const shownPlacement = (student: StudentSnapshot) => student.placement ?? student.latest_placement;
const isLatestOnly = (student: StudentSnapshot) => !student.placement && !!student.latest_placement;
const shownDisplay = (student: StudentSnapshot) => {
  const placement = shownPlacement(student);
  return placement ? placementDisplay(placement, t, te) : null;
};
</script>

<template>
  <div class="space-y-6 animate-in fade-in zoom-in-95 duration-500">
    <slot name="filters" />

    <PageHeader
      :title="t('dashboard.welcome', { name: authStore.user?.full_name || t('dashboard.guardian.defaultName') })"
      :subtitle="t('dashboard.guardian.subtitle', { count: props.data.students?.length || 0 })"
      :icon="Users"
      :badge="t('dashboard.guardian.badge')"
    >
      <template #action>
        <DashboardHeaderActions :actions="headerActions" />
      </template>
    </PageHeader>

    <div v-if="!data.students || data.students.length === 0" class="text-center py-10 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center">
      <div class="h-20 w-20 bg-slate-100 rounded-full flex items-center justify-center mb-4">
        <Users :size="32" class="text-slate-400" />
      </div>
      <h3 class="text-lg font-bold text-navy-internity mb-1">{{ t('dashboard.guardian.emptyTitle') }}</h3>
      <p class="text-slate-500 max-w-sm">{{ t('dashboard.guardian.emptyDescription') }}</p>
    </div>

    <div v-else class="grid gap-6 xl:grid-cols-2">
      <div v-for="student in data.students" :key="student.student_id ?? student.student_name ?? '-'" class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
        <div class="p-5 md:p-6 border-b border-slate-100 flex items-center justify-between">
          <div class="flex items-center gap-4">
            <div class="h-12 w-12 bg-navy-internity text-white rounded-full flex items-center justify-center font-bold text-lg shadow-sm">
              {{ (student.student_name ?? '?').charAt(0).toUpperCase() }}
            </div>
            <div>
              <h3 class="text-lg font-bold text-navy-internity leading-tight">{{ student.student_name ?? '-' }}</h3>
              <p class="text-sm text-slate-500 font-medium mt-1">{{ t('dashboard.guardian.studentLabel') }}</p>
            </div>
          </div>
        </div>

        <div class="p-6 flex-1 flex flex-col gap-6">
          <div class="grid grid-cols-3 gap-3">
            <div class="bg-teal-internity/10 p-3 rounded-xl flex flex-col items-center text-center">
              <span class="text-xs font-semibold text-teal-dark-internity mb-1 flex items-center gap-1"><Activity :size="12" /> {{ t('dashboard.guardian.present') }}</span>
              <span class="text-xl font-bold text-navy-internity">{{ student.attendance_summary?.present || 0 }}</span>
            </div>
            <div class="bg-green-100 p-3 rounded-xl flex flex-col items-center text-center">
              <span class="text-xs font-semibold text-green-700 mb-1 flex items-center gap-1"><CheckSquare :size="12" /> {{ t('dashboard.guardian.approvedJournals') }}</span>
              <span class="text-xl font-bold text-navy-internity">{{ student.journal_summary?.approved || 0 }}</span>
            </div>
            <div class="bg-amber-100 p-3 rounded-xl flex flex-col items-center text-center">
              <span class="text-xs font-semibold text-amber-700 mb-1 flex items-center gap-1"><Clock :size="12" /> {{ t('dashboard.guardian.late') }}</span>
              <span class="text-xl font-bold text-navy-internity">{{ student.attendance_summary?.late || 0 }}</span>
            </div>
          </div>

          <div class="grid md:grid-cols-2 gap-4 flex-1">
            <div class="border border-slate-100 rounded-xl p-4 bg-white shadow-sm flex flex-col">
              <h4 class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <Building2 :size="14" class="text-teal-internity" /> {{ t('dashboard.guardian.placement') }}
              </h4>
              <div v-if="shownPlacement(student)" class="space-y-3 flex-1">
                <p v-if="isLatestOnly(student)" class="text-xs font-medium text-amber-700 bg-amber-50 p-2 rounded-lg">
                  {{ t('dashboard.guardian.latestPlacementNote') }}
                </p>
                <div>
                  <div class="text-sm font-bold text-navy-internity">{{ shownDisplay(student)?.name }}</div>
                  <div class="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                    <MapPin :size="12" /> {{ shownDisplay(student)?.location }}
                  </div>
                </div>
                <div class="pt-2 border-t border-slate-50 mt-auto">
                  <div class="text-xs text-slate-400 font-semibold mb-0.5 uppercase">{{ t('dashboard.guardian.period') }}</div>
                  <div class="text-xs font-medium text-slate-600 flex items-center gap-1">
                    <Calendar :size="12" /> {{ shownPlacement(student)?.start_date }} - {{ shownPlacement(student)?.end_date }}
                  </div>
                </div>
              </div>
              <div v-else class="flex items-center gap-2 text-xs font-medium text-amber-600 bg-amber-50 p-3 rounded-lg mt-auto">
                <AlertCircle :size="14" /> {{ t('dashboard.guardian.noPlacement') }}
              </div>
            </div>

            <div class="border border-slate-100 rounded-xl p-4 bg-white shadow-sm flex flex-col">
              <h4 class="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <CalendarClock :size="14" class="text-teal-internity" /> {{ t('dashboard.guardian.todayStatus') }}
              </h4>
              <div v-if="student.today_attendance" class="space-y-3 flex-1">
                <div class="flex items-center justify-between">
                  <span class="text-xs text-slate-500 font-medium">{{ t('dashboard.guardian.status') }}</span>
                  <Badge :variant="attendanceStatusVariant(student.today_attendance.attendance?.attendance_status)" class="uppercase tracking-wider">
                    {{ student.today_attendance.attendance?.attendance_status || t('dashboard.notCheckedIn') }}
                  </Badge>
                </div>
                <div class="grid grid-cols-2 gap-2">
                  <div class="bg-slate-50 p-2 rounded-lg">
                    <div class="text-xs text-slate-400 font-semibold mb-0.5">{{ t('dashboard.guardian.checkIn') }}</div>
                    <div class="text-xs font-bold text-slate-700">{{ formatClock(student.today_attendance.work_schedule?.work_start_time) }}</div>
                  </div>
                  <div class="bg-slate-50 p-2 rounded-lg">
                    <div class="text-xs text-slate-400 font-semibold mb-0.5">{{ t('dashboard.guardian.checkOut') }}</div>
                    <div class="text-xs font-bold text-slate-700">{{ formatClock(student.today_attendance.work_schedule?.work_end_time) }}</div>
                  </div>
                </div>
              </div>
              <div v-else class="flex items-center justify-center text-xs font-medium text-slate-400 bg-slate-50 p-3 rounded-lg flex-1">
                {{ t('dashboard.noData') }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <DashboardAnnouncements :announcements="data.announcements" />
  </div>
</template>
