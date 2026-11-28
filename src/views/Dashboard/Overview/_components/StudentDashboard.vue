<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatClock, formatDate, formatTime } from '@/lib/date';
import type { StudentDashboardData } from '@/types/Dashboard/Overview/student';
import { Building2, ClipboardList, Clock, Activity, FileCheck2, AlertCircle, CalendarClock, CalendarOff, UserCheck, Camera, BookOpen } from '@lucide/vue';
import { useAuthStore } from '@/lib/stores/auth';
import PageHeader from '@/components/shared/PageHeader.vue';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import BaseChart from '@/components/ui/chart/BaseChart.vue';
import { barOption, CHART_COLORS } from '@/lib/chart';
import { attendanceStatusLabel, attendanceStatusVariant, placementDisplay, placementTypeLabel } from '@/lib/domain/dashboard';
import DashboardAnnouncements from './shared/DashboardAnnouncements.vue';
import DashboardCardHeader from './shared/DashboardCardHeader.vue';
import DashboardKpiStrip, { type KpiItem } from './shared/DashboardKpiStrip.vue';
import DashboardHeaderActions, { type DashboardAction } from './shared/DashboardHeaderActions.vue';

const props = defineProps<{
  data: StudentDashboardData;
}>();

const placementId = defineModel<number | undefined>('placementId');

const { t, te } = useI18n();
const authStore = useAuthStore();

const leaveAndSickDays = computed(() => (props.data.attendance_summary?.sick ?? 0) + (props.data.attendance_summary?.permission ?? 0));

const headerActions = computed<DashboardAction[]>(() => [
  {
    label: t('menu.items.attendanceToday'),
    icon: Camera,
    to: '/dashboard/student/attendances/today',
    visible: authStore.hasRoleType('Student') && authStore.hasPermission('attendances:create') && authStore.hasPermission('attendances:read'),
  },
  { label: t('menu.items.dailyReports'), icon: BookOpen, to: '/dashboard/student/daily-reports', visible: authStore.hasPermission('daily-reports:read') },
]);

const kpis = computed<KpiItem[]>(() => [
  { title: t('dashboard.student.onTimeAttendance'), value: props.data.attendance_summary?.present || 0, note: t('dashboard.student.effectiveDays'), icon: UserCheck, tone: 'teal' },
  { title: t('dashboard.student.late'), value: props.data.attendance_summary?.late || 0, note: t('dashboard.student.needsAttention'), icon: Clock, tone: 'amber' },
  { title: t('dashboard.student.leaveAndSick'), value: leaveAndSickDays.value, note: t('dashboard.student.approvedDays'), icon: CalendarOff, tone: 'navy' },
  { title: t('dashboard.student.approvedJournals'), value: props.data.journal_summary?.approved || 0, note: t('dashboard.student.validReports'), icon: FileCheck2, tone: 'success' },
]);

const shownPlacement = computed(() => props.data.placement ?? props.data.latest_placement);
const isLatestOnly = computed(() => !props.data.placement && !!props.data.latest_placement);
const placementInfo = computed(() => (shownPlacement.value ? placementDisplay(shownPlacement.value, t, te) : null));
const placementOptions = computed(() =>
  (props.data.active_placements ?? []).map((placement) => {
    const display = placementDisplay(placement, t, te);
    return { id: placement.id, label: `${display.name} - ${display.location}` };
  }),
);
const selectedPlacementId = computed(() => placementId.value ?? props.data.placement?.id);
const otherPlacements = computed(() =>
  (props.data.active_placements ?? [])
    .filter((placement) => placement.id !== props.data.placement?.id)
    .map((placement) => ({ ...placement, ...placementDisplay(placement, t, te) })),
);

const attendanceChartOption = computed(() => {
  const summary = props.data.attendance_summary;
  return barOption({
    categories: [
      t('dashboard.student.attendanceLabels.present'),
      t('dashboard.student.attendanceLabels.late'),
      t('dashboard.student.attendanceLabels.sick'),
      t('dashboard.student.attendanceLabels.permission'),
      t('dashboard.student.attendanceLabels.alfa'),
      t('dashboard.student.attendanceLabels.compensation'),
    ],
    series: [{
      name: t('dashboard.attendance'),
      color: CHART_COLORS.teal,
      data: [
        summary?.present || 0,
        summary?.late || 0,
        summary?.sick || 0,
        summary?.permission || 0,
        summary?.alfa || 0,
        summary?.compensation || 0,
      ],
    }],
    colors: [CHART_COLORS.teal, CHART_COLORS.amber, CHART_COLORS.blue, CHART_COLORS.indigo, CHART_COLORS.red, CHART_COLORS.green],
    valueLabels: true,
  });
});

const journalChartOption = computed(() => {
  const summary = props.data.journal_summary;
  return barOption({
    categories: [
      t('dashboard.student.journalLabels.total'),
      t('dashboard.student.journalLabels.approved'),
      t('dashboard.student.journalLabels.pending'),
      t('dashboard.student.journalLabels.revision'),
      t('dashboard.student.journalLabels.rejected'),
    ],
    series: [{
      name: t('dashboard.student.journalDataset'),
      color: CHART_COLORS.indigo,
      data: [
        summary?.total_submitted || 0,
        summary?.approved || 0,
        summary?.pending || 0,
        summary?.revision || 0,
        summary?.rejected || 0,
      ],
    }],
    colors: [CHART_COLORS.indigo, CHART_COLORS.green, CHART_COLORS.amber, CHART_COLORS.blue, CHART_COLORS.red],
    valueLabels: true,
  });
});
</script>

<template>
  <div class="space-y-6 animate-in fade-in zoom-in-95 duration-500">
    <PageHeader
      :title="t('dashboard.welcome', { name: data.student_name ?? '' })"
      :subtitle="t('dashboard.student.subtitle')"
      :badge="t('dashboard.student.badge')"
    >
      <template #action>
        <DashboardHeaderActions :actions="headerActions" />
      </template>
    </PageHeader>

    <slot name="filters" />

    <div v-if="placementOptions.length > 1" class="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:flex-row md:items-center md:justify-between md:gap-4">
      <span class="text-sm font-semibold text-navy-internity">{{ t('dashboard.student.shownPlacement') }}</span>
      <Select :model-value="selectedPlacementId ? String(selectedPlacementId) : undefined" @update:model-value="(value) => { placementId = Number(value); }">
        <SelectTrigger class="w-full md:w-96">
          <SelectValue />
        </SelectTrigger>
        <SelectContent class="w-(--reka-select-trigger-width)">
          <SelectItem v-for="option in placementOptions" :key="option.id" :value="String(option.id)">{{ option.label }}</SelectItem>
        </SelectContent>
      </Select>
    </div>

    <DashboardKpiStrip :items="kpis" />

    <div class="grid lg:grid-cols-2 gap-6">
      <div class="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
        <DashboardCardHeader :icon="Building2" :title="t('dashboard.student.placementInfo')" class="mb-5" />

        <div v-if="shownPlacement && placementInfo" class="grid grid-cols-2 gap-y-6 gap-x-4">
          <p v-if="isLatestOnly" class="col-span-2 text-xs font-medium text-amber-700 bg-amber-50 p-3 rounded-xl">
            {{ t('dashboard.student.latestPlacementNote') }}
          </p>
          <div>
            <div class="text-xs text-slate-400 font-semibold mb-1">{{ t('dashboard.student.company') }}</div>
            <div class="text-sm font-bold text-slate-700">{{ placementInfo.name }}</div>
          </div>
          <div>
            <div class="text-xs text-slate-400 font-semibold mb-1">{{ t('dashboard.student.location') }}</div>
            <div class="text-sm font-bold text-slate-700">{{ placementInfo.location }}</div>
          </div>
          <div>
            <div class="text-xs text-slate-400 font-semibold mb-1">{{ t('dashboard.student.startDate') }}</div>
            <div class="text-sm font-bold text-slate-700">{{ formatDate(shownPlacement.start_date) }}</div>
          </div>
          <div>
            <div class="text-xs text-slate-400 font-semibold mb-1">{{ t('dashboard.student.endDate') }}</div>
            <div class="text-sm font-bold text-slate-700">{{ formatDate(shownPlacement.end_date) }}</div>
          </div>
        </div>
        <div v-else class="text-sm font-medium text-amber-700 bg-amber-50 p-4 rounded-xl flex items-center gap-2">
          <AlertCircle :size="18" />
          {{ t('dashboard.student.noPlacement') }}
        </div>

        <div v-if="otherPlacements.length" class="mt-6 pt-4 border-t border-slate-100 space-y-2">
          <div class="text-xs text-slate-400 font-semibold">{{ t('dashboard.student.otherPlacements') }}</div>
          <div v-for="item in otherPlacements" :key="item.id" class="text-sm text-slate-700">
            <span class="font-bold">{{ item.name }}</span>
            <span class="text-slate-500"> - {{ item.location }} ({{ formatDate(item.start_date) }} - {{ formatDate(item.end_date) }})</span>
          </div>
        </div>
      </div>

      <div class="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
        <DashboardCardHeader :icon="CalendarClock" :title="t('dashboard.student.todayStatus')" class="mb-5" />

        <div v-if="data.today_attendance" class="flex flex-col space-y-4">
          <div class="flex justify-between items-center pb-3 border-b border-slate-100">
            <span class="text-sm text-slate-500 font-medium">{{ t('dashboard.student.placementType') }}</span>
            <span class="text-sm font-bold text-slate-700">{{ placementTypeLabel(data.today_attendance.placement_type, t, te) }}</span>
          </div>
          <div class="flex justify-between items-center pb-3 border-b border-slate-100">
            <span class="text-sm text-slate-500 font-medium">{{ t('dashboard.student.checkIn') }}</span>
            <span class="text-sm font-bold text-slate-700">{{ formatTime(data.today_attendance.attendance?.check_in_at) || '-' }}</span>
          </div>
          <div class="flex justify-between items-center pb-3 border-b border-slate-100">
            <span class="text-sm text-slate-500 font-medium">{{ t('dashboard.student.checkOut') }}</span>
            <span class="text-sm font-bold text-slate-700">{{ formatTime(data.today_attendance.attendance?.check_out_at) || '-' }}</span>
          </div>
          <div class="flex justify-between items-center pb-3 border-b border-slate-100">
            <span class="text-sm text-slate-500 font-medium">{{ t('dashboard.student.lateTolerance') }}</span>
            <span class="text-sm font-bold text-slate-700">{{ formatClock(data.today_attendance.work_schedule?.late_after) }}</span>
          </div>
          <div class="flex justify-between items-center">
            <span class="text-sm text-slate-500 font-medium">{{ t('dashboard.student.yourStatus') }}</span>
            <Badge :variant="attendanceStatusVariant(data.today_attendance.attendance?.attendance_status)">
              {{ attendanceStatusLabel(data.today_attendance.attendance?.attendance_status, t, te) }}
            </Badge>
          </div>
        </div>
        <div v-else class="text-sm font-medium text-slate-500 bg-slate-50 p-4 rounded-xl flex items-center justify-center h-full">
          {{ t('dashboard.noData') }}
        </div>
      </div>
    </div>

    <div class="grid lg:grid-cols-2 gap-6">
      <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
        <DashboardCardHeader :icon="Activity" :title="t('dashboard.student.attendanceStats')" />
        <div class="mt-5 h-64 w-full">
          <BaseChart :option="attendanceChartOption" />
        </div>
      </div>

      <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
        <DashboardCardHeader :icon="ClipboardList" :title="t('dashboard.student.journalStatus')" />
        <div class="mt-5 h-64 w-full">
          <BaseChart :option="journalChartOption" />
        </div>
      </div>
    </div>

    <DashboardAnnouncements :announcements="data.announcements" />
  </div>
</template>
