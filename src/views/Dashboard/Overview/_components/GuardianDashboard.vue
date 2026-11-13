<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatClock, formatDate } from '@/lib/date';
import type { GuardianDashboardData } from '@/types/Dashboard/Overview/guardian';
import type { StudentPlacement, StudentSnapshot } from '@/types/Dashboard/Overview/student';
import { Users, Building2, MapPin, CalendarClock, AlertCircle, Calendar, ClipboardList, BookOpen, UserCheck, Clock, FileText, AlarmClock } from '@lucide/vue';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import PageTabs from '@/components/ui/PageTabs.vue';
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

interface PlacementCard {
  key: string;
  placement: StudentPlacement | null;
  isLatestOnly: boolean;
  showPlacementName: boolean;
  attendanceSummary: StudentSnapshot['attendance_summary'];
  journalSummary: StudentSnapshot['journal_summary'];
  todayAttendance: StudentSnapshot['today_attendance'];
}

interface Child {
  key: string;
  name: string | null;
  cards: PlacementCard[];
}

/** Satu bagian per penempatan aktif anak; anak tanpa penempatan aktif tetap satu bagian dengan penempatan terakhirnya. */
const cardsOf = (student: StudentSnapshot): PlacementCard[] => {
  const active = student.active_placements ?? [];
  if (active.length === 0) {
    const placement = student.placement ?? student.latest_placement ?? null;
    return [{
      key: `${student.student_id}-latest`,
      placement,
      isLatestOnly: !student.placement && !!student.latest_placement,
      showPlacementName: false,
      attendanceSummary: student.attendance_summary,
      journalSummary: student.journal_summary,
      todayAttendance: student.today_attendance,
    }];
  }

  return active.map((placement) => ({
    key: `${student.student_id}-${placement.id}`,
    placement,
    isLatestOnly: false,
    showPlacementName: active.length > 1,
    attendanceSummary: placement.attendance_summary ?? student.attendance_summary,
    journalSummary: placement.journal_summary ?? student.journal_summary,
    todayAttendance: placement.today_attendance ?? student.today_attendance,
  }));
};

const children = computed<Child[]>(() => (props.data.students ?? []).map((student, index) => ({
  key: String(student.student_id ?? index),
  name: student.student_name,
  cards: cardsOf(student),
})));

const selectedKey = ref('');
const activeKey = computed({
  get: () => children.value.find((child) => child.key === selectedKey.value)?.key ?? children.value[0]?.key ?? '',
  set: (value: string) => { selectedKey.value = value; },
});
const activeChild = computed(() => children.value.find((child) => child.key === activeKey.value) ?? null);
const childTabs = computed(() => children.value.map((child) => ({ key: child.key, label: child.name ?? '-' })));
/** Anak dengan satu penempatan menampilkan status hari ini di header; yang punya beberapa menampilkannya per penempatan. */
const headerCard = computed(() => (activeChild.value?.cards.length === 1 ? activeChild.value.cards[0] : null));

const displayOf = (placement: StudentPlacement | null) => (placement ? placementDisplay(placement, t, te) : null);

const MS_PER_DAY = 86_400_000;
const dayStart = (value: string) => {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day).getTime();
};

const periodProgress = (placement: StudentPlacement) => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const start = dayStart(placement.start_date);
  const end = dayStart(placement.end_date);
  const total = Math.max(Math.round((end - start) / MS_PER_DAY) + 1, 1);
  const elapsed = Math.min(Math.max(Math.round((today - start) / MS_PER_DAY) + 1, 0), total);
  return {
    percent: Math.round((elapsed / total) * 100),
    elapsed,
    total,
    daysLeft: Math.max(Math.round((end - today) / MS_PER_DAY), 0),
    notStarted: today < start,
    finished: today > end,
  };
};

const attendanceTiles = (summary: StudentSnapshot['attendance_summary']) => [
  { key: 'present', label: t('dashboard.guardian.present'), value: summary?.present ?? 0, tone: 'bg-teal-internity/10 text-teal-dark-internity' },
  { key: 'late', label: t('dashboard.guardian.late'), value: summary?.late ?? 0, tone: 'bg-amber-100 text-amber-700' },
  { key: 'permission', label: t('dashboard.guardian.permissionSick'), value: (summary?.permission ?? 0) + (summary?.sick ?? 0), tone: 'bg-blue-100 text-blue-700' },
  { key: 'alfa', label: t('dashboard.guardian.alfa'), value: summary?.alfa ?? 0, tone: 'bg-red-100 text-red-700' },
];

const statusLabel = (status?: string | null) => {
  if (!status) return t('dashboard.attendanceStatus.none');
  const key = `dashboard.attendanceStatus.${status}`;
  return te(key) ? t(key) : status;
};
</script>

<template>
  <div class="space-y-6 animate-in fade-in zoom-in-95 duration-500">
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

    <slot name="filters" />

    <div v-if="!data.students || data.students.length === 0" class="text-center py-10 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center">
      <div class="h-20 w-20 bg-slate-100 rounded-full flex items-center justify-center mb-4">
        <Users :size="32" class="text-slate-400" />
      </div>
      <h3 class="text-lg font-bold text-navy-internity mb-1">{{ t('dashboard.guardian.emptyTitle') }}</h3>
      <p class="text-slate-500 max-w-sm">{{ t('dashboard.guardian.emptyDescription') }}</p>
    </div>

    <div v-else-if="activeChild" class="space-y-4">
      <PageTabs v-if="children.length > 1" v-model="activeKey" :tabs="childTabs" variant="pill" full />

      <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="p-5 md:p-6 border-b border-slate-100 flex items-center justify-between gap-4">
          <div class="flex items-center gap-4 min-w-0">
            <div class="h-12 w-12 shrink-0 bg-navy-internity text-white rounded-full flex items-center justify-center font-bold text-lg shadow-sm">
              {{ (activeChild.name ?? '?').charAt(0).toUpperCase() }}
            </div>
            <div class="min-w-0">
              <h3 class="text-lg font-bold text-navy-internity leading-tight truncate">{{ activeChild.name ?? '-' }}</h3>
              <p class="text-sm text-slate-500 font-medium mt-1 truncate">{{ t('dashboard.guardian.studentLabel') }}</p>
            </div>
          </div>
          <Badge
            v-if="headerCard?.todayAttendance"
            :variant="attendanceStatusVariant(headerCard.todayAttendance.attendance?.attendance_status)"
            class="shrink-0 uppercase tracking-wider"
          >
            {{ statusLabel(headerCard.todayAttendance.attendance?.attendance_status) }}
          </Badge>
        </div>

        <div class="divide-y divide-slate-100">
          <section v-for="card in activeChild.cards" :key="card.key" class="p-5 md:p-6 flex flex-col gap-5">
            <div v-if="card.showPlacementName" class="flex items-center justify-between gap-3">
              <h4 class="text-base font-bold text-navy-internity flex items-center gap-2 min-w-0">
                <Building2 :size="16" class="shrink-0 text-teal-internity" />
                <span class="truncate">{{ displayOf(card.placement)?.name }}</span>
              </h4>
              <Badge
                v-if="card.todayAttendance"
                :variant="attendanceStatusVariant(card.todayAttendance.attendance?.attendance_status)"
                class="shrink-0 uppercase tracking-wider"
              >
                {{ statusLabel(card.todayAttendance.attendance?.attendance_status) }}
              </Badge>
            </div>

            <div class="grid gap-5 lg:grid-cols-2">
              <div class="space-y-2">
                <h4 class="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <UserCheck :size="14" class="text-teal-internity" /> {{ t('dashboard.guardian.attendanceTitle') }}
                </h4>
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div v-for="tile in attendanceTiles(card.attendanceSummary)" :key="tile.key" class="rounded-xl p-3 flex flex-col items-center text-center" :class="tile.tone">
                    <span class="text-xl font-bold text-navy-internity">{{ tile.value }}</span>
                    <span class="text-xs font-semibold">{{ tile.label }}</span>
                  </div>
                </div>
              </div>

              <div class="space-y-2">
                <h4 class="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <FileText :size="14" class="text-teal-internity" /> {{ t('dashboard.guardian.journalTitle') }}
                </h4>
                <div class="rounded-xl border border-slate-100 bg-slate-50 p-4 flex flex-wrap items-center justify-between gap-2">
                  <span class="text-sm text-slate-600">
                    <span class="text-2xl font-bold text-navy-internity">{{ card.journalSummary?.approved ?? 0 }}</span>
                    {{ t('dashboard.guardian.journalApprovedOf', { total: card.journalSummary?.total_submitted ?? 0 }) }}
                  </span>
                  <div class="flex flex-wrap gap-1.5">
                    <Badge v-if="card.journalSummary?.pending" variant="warning">{{ t('dashboard.guardian.journalPending', { count: card.journalSummary.pending }) }}</Badge>
                    <Badge v-if="card.journalSummary?.revision" variant="secondary">{{ t('dashboard.guardian.journalRevision', { count: card.journalSummary.revision }) }}</Badge>
                    <Badge v-if="card.journalSummary?.rejected" variant="destructive">{{ t('dashboard.guardian.journalRejected', { count: card.journalSummary.rejected }) }}</Badge>
                  </div>
                </div>
              </div>
            </div>

            <div class="grid gap-4 lg:grid-cols-2">
              <div class="border border-slate-100 rounded-xl p-4 bg-white shadow-sm flex flex-col gap-3">
                <h4 class="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Building2 :size="14" class="text-teal-internity" /> {{ t('dashboard.guardian.placement') }}
                </h4>
                <template v-if="card.placement">
                  <p v-if="card.isLatestOnly" class="text-xs font-medium text-amber-700 bg-amber-50 p-2 rounded-lg">
                    {{ t('dashboard.guardian.latestPlacementNote') }}
                  </p>
                  <div>
                    <div class="text-sm font-bold text-navy-internity">{{ displayOf(card.placement)?.name }}</div>
                    <div class="text-xs text-slate-500 flex items-start gap-1 mt-0.5">
                      <MapPin :size="12" class="mt-0.5 shrink-0" /> {{ displayOf(card.placement)?.location }}
                    </div>
                  </div>
                  <div class="pt-3 border-t border-slate-100 mt-auto space-y-2">
                    <div class="text-xs text-slate-400 font-semibold uppercase">{{ t('dashboard.guardian.period') }}</div>
                    <div class="text-xs font-medium text-slate-600 flex items-center gap-1">
                      <Calendar :size="12" /> {{ formatDate(card.placement.start_date) }} - {{ formatDate(card.placement.end_date) }}
                    </div>
                    <div class="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div class="h-full rounded-full bg-teal-internity" :style="{ width: `${periodProgress(card.placement).percent}%` }" />
                    </div>
                    <div class="flex items-center justify-between text-xs text-slate-500">
                      <span v-if="periodProgress(card.placement).notStarted">{{ t('dashboard.guardian.notStarted') }}</span>
                      <span v-else-if="periodProgress(card.placement).finished">{{ t('dashboard.guardian.finished') }}</span>
                      <template v-else>
                        <span>{{ t('dashboard.guardian.dayOf', { elapsed: periodProgress(card.placement).elapsed, total: periodProgress(card.placement).total }) }}</span>
                        <span class="font-semibold text-navy-internity">{{ t('dashboard.guardian.daysLeft', { count: periodProgress(card.placement).daysLeft }) }}</span>
                      </template>
                    </div>
                  </div>
                </template>
                <div v-else class="flex items-center gap-2 text-xs font-medium text-amber-600 bg-amber-50 p-3 rounded-lg mt-auto">
                  <AlertCircle :size="14" /> {{ t('dashboard.guardian.noPlacement') }}
                </div>
              </div>

              <div class="border border-slate-100 rounded-xl p-4 bg-white shadow-sm flex flex-col gap-3">
                <h4 class="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <CalendarClock :size="14" class="text-teal-internity" /> {{ t('dashboard.guardian.todayStatus') }}
                </h4>
                <template v-if="card.todayAttendance">
                  <div>
                    <div class="text-xs text-slate-400 font-semibold uppercase mb-0.5">{{ t('dashboard.guardian.schedule') }}</div>
                    <div class="text-sm font-bold text-navy-internity">{{ card.todayAttendance.work_schedule?.name || t('dashboard.noData') }}</div>
                  </div>
                  <div class="grid grid-cols-2 gap-2">
                    <div class="bg-slate-50 p-2 rounded-lg">
                      <div class="text-xs text-slate-400 font-semibold mb-0.5 uppercase">{{ t('dashboard.guardian.checkIn') }}</div>
                      <div class="text-sm font-bold text-slate-700">{{ formatClock(card.todayAttendance.work_schedule?.work_start_time) }}</div>
                    </div>
                    <div class="bg-slate-50 p-2 rounded-lg">
                      <div class="text-xs text-slate-400 font-semibold mb-0.5 uppercase">{{ t('dashboard.guardian.checkOut') }}</div>
                      <div class="text-sm font-bold text-slate-700">{{ formatClock(card.todayAttendance.work_schedule?.work_end_time) }}</div>
                    </div>
                  </div>
                  <div v-if="card.todayAttendance.work_schedule?.late_after" class="mt-auto flex items-center gap-1.5 text-xs text-slate-500">
                    <AlarmClock :size="12" />
                    {{ t('dashboard.guardian.lateAfter', { time: formatClock(card.todayAttendance.work_schedule.late_after) }) }}
                  </div>
                </template>
                <div v-else class="flex items-center justify-center gap-1.5 text-xs font-medium text-slate-400 bg-slate-50 p-3 rounded-lg flex-1">
                  <Clock :size="12" /> {{ t('dashboard.noData') }}
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>

    <DashboardAnnouncements :announcements="data.announcements" />
  </div>
</template>
