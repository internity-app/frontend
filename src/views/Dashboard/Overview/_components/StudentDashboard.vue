<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { RouterLink } from 'vue-router';
import { formatDate } from '@/lib/date';
import type { StudentDashboardData } from '@/types/Dashboard/Overview/student';
import { Building2, Clock, FileCheck2, AlertCircle, CalendarOff, UserCheck, Camera, BookOpen } from '@lucide/vue';
import { useAuthStore } from '@/lib/stores/auth';
import PageHeader from '@/components/shared/PageHeader.vue';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { placementDisplay } from '@/lib/domain/dashboard';
import DashboardAnnouncements from './shared/DashboardAnnouncements.vue';
import DashboardBreakdownCard from './shared/DashboardBreakdownCard.vue';
import DashboardCardHeader from './shared/DashboardCardHeader.vue';
import DashboardKpiStrip, { type KpiItem } from './shared/DashboardKpiStrip.vue';
import DashboardHeaderActions, { type DashboardAction } from './shared/DashboardHeaderActions.vue';
import DashboardTodayAttendance from './shared/DashboardTodayAttendance.vue';

const props = defineProps<{
  data: StudentDashboardData;
}>();

const placementId = defineModel<number | undefined>('placementId');

const { t, te } = useI18n();
const authStore = useAuthStore();

const leaveAndSickDays = computed(() => (props.data.attendance_summary?.sick ?? 0) + (props.data.attendance_summary?.permission ?? 0));

const headerActions = computed<DashboardAction[]>(() => [
  { label: t('menu.items.dailyReports'), icon: BookOpen, to: '/dashboard/student/daily-reports', visible: authStore.hasPermission('daily-reports:read') },
]);

const canTakeAttendance = computed(() =>
  authStore.hasRoleType('Student') && authStore.hasPermission('attendances:create') && authStore.hasPermission('attendances:read'));

const todayActionLabel = computed(() => {
  const today = props.data.today_attendance;
  const attendance = today?.attendance;
  if (!canTakeAttendance.value || !today || attendance?.check_out_at) return null;
  if (attendance?.attendance_status === 'Leave' || attendance?.attendance_status === 'Absent') return null;
  return attendance?.check_in_at ? t('dashboard.today.checkOutNow') : t('dashboard.today.checkInNow');
});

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
</script>

<template>
  <div class="space-y-6 animate-in fade-in duration-300">
    <PageHeader
      :title="t('dashboard.welcome', { name: data.student_name ?? '' })"
      :subtitle="t('dashboard.student.subtitle')"
      :badge="t('dashboard.student.badge')"
    >
      <template #action>
        <DashboardHeaderActions :actions="headerActions" />
      </template>
    </PageHeader>

    <DashboardAnnouncements :announcements="data.announcements" />

    <slot name="filters" />

    <DashboardTodayAttendance :today="data.today_attendance">
      <template v-if="todayActionLabel" #action>
        <Button as-child variant="navy" class="mt-4 w-full md:w-auto md:self-start">
          <RouterLink to="/dashboard/student/attendances/today">
            <Camera />
            {{ todayActionLabel }}
          </RouterLink>
        </Button>
      </template>
    </DashboardTodayAttendance>

    <DashboardKpiStrip :items="kpis" />

    <div class="grid gap-6 lg:grid-cols-2">
      <div class="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
        <DashboardCardHeader :icon="Building2" :title="t('dashboard.student.placementInfo')" />

        <Select
          v-if="placementOptions.length > 1"
          :model-value="selectedPlacementId ? String(selectedPlacementId) : undefined"
          @update:model-value="(value) => { placementId = Number(value); }"
        >
          <SelectTrigger class="mt-4 w-full" :aria-label="t('dashboard.student.shownPlacement')">
            <SelectValue />
          </SelectTrigger>
          <SelectContent class="w-(--reka-select-trigger-width)">
            <SelectItem v-for="option in placementOptions" :key="option.id" :value="String(option.id)">{{ option.label }}</SelectItem>
          </SelectContent>
        </Select>

        <div v-if="shownPlacement && placementInfo" class="mt-5 grid grid-cols-2 gap-x-4 gap-y-5">
          <p v-if="isLatestOnly" class="col-span-2 rounded-xl bg-amber-50 p-3 text-xs font-medium text-amber-700">
            {{ t('dashboard.student.latestPlacementNote') }}
          </p>
          <div>
            <div class="mb-1 text-xs font-medium text-slate-500">{{ t('dashboard.student.company') }}</div>
            <div class="text-sm font-bold text-navy-internity">{{ placementInfo.name }}</div>
          </div>
          <div>
            <div class="mb-1 text-xs font-medium text-slate-500">{{ t('dashboard.student.location') }}</div>
            <div class="text-sm font-bold text-navy-internity">{{ placementInfo.location }}</div>
          </div>
          <div>
            <div class="mb-1 text-xs font-medium text-slate-500">{{ t('dashboard.student.startDate') }}</div>
            <div class="text-sm font-bold text-navy-internity">{{ formatDate(shownPlacement.start_date) }}</div>
          </div>
          <div>
            <div class="mb-1 text-xs font-medium text-slate-500">{{ t('dashboard.student.endDate') }}</div>
            <div class="text-sm font-bold text-navy-internity">{{ formatDate(shownPlacement.end_date) }}</div>
          </div>
        </div>
        <div v-else class="mt-5 flex items-center gap-2 rounded-xl bg-amber-50 p-4 text-sm font-medium text-amber-700">
          <AlertCircle :size="18" />
          {{ t('dashboard.student.noPlacement') }}
        </div>

        <div v-if="otherPlacements.length" class="mt-6 space-y-2 border-t border-slate-100 pt-4">
          <div class="text-xs font-medium text-slate-500">{{ t('dashboard.student.otherPlacements') }}</div>
          <div v-for="item in otherPlacements" :key="item.id" class="text-sm text-slate-700">
            <span class="font-bold">{{ item.name }}</span>
            <span class="text-slate-500"> - {{ item.location }} ({{ formatDate(item.start_date) }} - {{ formatDate(item.end_date) }})</span>
          </div>
        </div>
      </div>

      <DashboardBreakdownCard kind="journal" :journal="data.journal_summary" />
    </div>
  </div>
</template>
