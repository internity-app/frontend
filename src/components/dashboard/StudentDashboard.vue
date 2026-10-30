<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatClock } from '@/lib/date';
import type { StudentDashboardData } from '@/types/Dashboard/Dashboard';
import { Building2, ClipboardList, Clock, Activity, FileCheck2, AlertCircle, CalendarClock, CalendarOff, UserCheck } from 'lucide-vue-next';
import StatCard from '@/components/ui/StatCard.vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import BaseChart from '@/components/ui/chart/BaseChart.vue';
import { barOption, CHART_COLORS } from '@/lib/chart';
import DashboardAnnouncements from './DashboardAnnouncements.vue';
import { placementDisplay, placementTypeLabel } from './placementDisplay';

const props = defineProps<{
  data: StudentDashboardData;
}>();

const { t, te } = useI18n();

const leaveAndSickDays = computed(() => (props.data.attendance_summary?.sick ?? 0) + (props.data.attendance_summary?.permission ?? 0));

const shownPlacement = computed(() => props.data.placement ?? props.data.latest_placement);
const isLatestOnly = computed(() => !props.data.placement && !!props.data.latest_placement);
const placementInfo = computed(() => (shownPlacement.value ? placementDisplay(shownPlacement.value, t, te) : null));
const otherPlacements = computed(() =>
  props.data.active_placements
    .filter((placement) => placement.id !== props.data.placement?.id)
    .map((placement) => ({ ...placement, ...placementDisplay(placement, t, te) })),
);

const attendanceVariant = (status?: string | null): BadgeVariants['variant'] => {
  switch (status) {
    case 'Present': return 'teal';
    case 'Absent': return 'destructive';
    case 'Late': return 'warning';
    default: return 'secondary';
  }
};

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
    />

    <slot name="filters" />

    <div class="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        :title="t('dashboard.student.onTimeAttendance')"
        :value="data.attendance_summary?.present || 0"
        :icon="UserCheck"
        :scopeNote="t('dashboard.student.effectiveDays')"
        variant="teal-internity"
      />
      <StatCard
        :title="t('dashboard.student.late')"
        :value="data.attendance_summary?.late || 0"
        :icon="Clock"
        :scopeNote="t('dashboard.student.needsAttention')"
        variant="amber"
      />
      <StatCard
        :title="t('dashboard.student.leaveAndSick')"
        :value="leaveAndSickDays"
        :icon="CalendarOff"
        :scopeNote="t('dashboard.student.approvedDays')"
        variant="blue"
      />
      <StatCard
        :title="t('dashboard.student.approvedJournals')"
        :value="data.journal_summary?.approved || 0"
        :icon="FileCheck2"
        :scopeNote="t('dashboard.student.validReports')"
        variant="success"
      />
    </div>

    <div class="grid lg:grid-cols-2 gap-6">
      <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col h-full">
        <div class="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100">
          <div class="h-10 w-10 bg-teal-50 text-teal-600 rounded-xl flex items-center justify-center">
            <Building2 :size="20" />
          </div>
          <h3 class="text-lg font-bold text-navy-internity">{{ t('dashboard.student.placementInfo') }}</h3>
        </div>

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
            <div class="text-sm font-bold text-slate-700">{{ shownPlacement.start_date }}</div>
          </div>
          <div>
            <div class="text-xs text-slate-400 font-semibold mb-1">{{ t('dashboard.student.endDate') }}</div>
            <div class="text-sm font-bold text-slate-700">{{ shownPlacement.end_date }}</div>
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
            <span class="text-slate-500"> - {{ item.location }} ({{ item.start_date }} - {{ item.end_date }})</span>
          </div>
        </div>
      </div>

      <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col h-full">
        <div class="flex items-center gap-3 mb-6 pb-4 border-b border-slate-100">
          <div class="h-10 w-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
            <CalendarClock :size="20" />
          </div>
          <h3 class="text-lg font-bold text-navy-internity">{{ t('dashboard.student.todayStatus') }}</h3>
        </div>

        <div v-if="data.today_attendance" class="flex flex-col space-y-4">
          <div class="flex justify-between items-center pb-3 border-b border-slate-100">
            <span class="text-sm text-slate-500 font-medium">{{ t('dashboard.student.placementType') }}</span>
            <span class="text-sm font-bold text-slate-700">{{ placementTypeLabel(data.today_attendance.placement_type, t, te) }}</span>
          </div>
          <div class="flex justify-between items-center pb-3 border-b border-slate-100">
            <span class="text-sm text-slate-500 font-medium">{{ t('dashboard.student.checkIn') }}</span>
            <span class="text-sm font-bold text-slate-700">{{ formatClock(data.today_attendance.work_schedule?.work_start_time) }}</span>
          </div>
          <div class="flex justify-between items-center pb-3 border-b border-slate-100">
            <span class="text-sm text-slate-500 font-medium">{{ t('dashboard.student.checkOut') }}</span>
            <span class="text-sm font-bold text-slate-700">{{ formatClock(data.today_attendance.work_schedule?.work_end_time) }}</span>
          </div>
          <div class="flex justify-between items-center pb-3 border-b border-slate-100">
            <span class="text-sm text-slate-500 font-medium">{{ t('dashboard.student.lateTolerance') }}</span>
            <span class="text-sm font-bold text-slate-700">{{ formatClock(data.today_attendance.work_schedule?.late_after) }}</span>
          </div>
          <div class="flex justify-between items-center">
            <span class="text-sm text-slate-500 font-medium">{{ t('dashboard.student.yourStatus') }}</span>
            <Badge :variant="attendanceVariant(data.today_attendance.attendance?.attendance_status)" class="uppercase tracking-wider">
              {{ data.today_attendance.attendance?.attendance_status || t('dashboard.notCheckedIn') }}
            </Badge>
          </div>
        </div>
        <div v-else class="text-sm font-medium text-slate-500 bg-slate-50 p-4 rounded-xl flex items-center justify-center h-full">
          {{ t('dashboard.noData') }}
        </div>
      </div>
    </div>

    <div class="grid lg:grid-cols-2 gap-6">
      <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h3 class="text-lg font-bold text-navy-internity mb-6 flex items-center gap-2">
          <Activity :size="20" class="text-teal-internity" />
          {{ t('dashboard.student.attendanceStats') }}
        </h3>
        <div class="h-64 w-full">
          <BaseChart :option="attendanceChartOption" />
        </div>
      </div>

      <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h3 class="text-lg font-bold text-navy-internity mb-6 flex items-center gap-2">
          <ClipboardList :size="20" class="text-teal-internity" />
          {{ t('dashboard.student.journalStatus') }}
        </h3>
        <div class="h-64 w-full">
          <BaseChart :option="journalChartOption" />
        </div>
      </div>
    </div>

    <DashboardAnnouncements :announcements="data.announcements" />
  </div>
</template>
