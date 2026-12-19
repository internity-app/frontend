<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatClock } from '@/lib/date';
import { intlLocale } from '@/lib/locale';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CalendarDays, CalendarX2, ChevronLeft, ChevronRight, Clock, LayoutGrid, List, Loader2 } from '@lucide/vue';
import type { StudentScheduleDay } from '@/types/Company/StudentSchedules/studentSchedule';

type DayState = 'leave' | 'off' | 'override' | 'regular';
type ViewMode = 'grid' | 'list';

const props = defineProps<{
  days: StudentScheduleDay[];
  year: number;
  month: number;
  totalWorkingDays: number;
  isLoading: boolean;
  canOverride: boolean;
}>();

const emit = defineEmits<{
  (e: 'prev-month'): void;
  (e: 'next-month'): void;
  (e: 'today'): void;
  (e: 'select-day', day: StudentScheduleDay): void;
}>();

const { t, te } = useI18n();

const MONDAY_REFERENCE_YEAR = 2024;
const weekdayNames = (style: 'long' | 'short') => {
  const formatter = new Intl.DateTimeFormat(intlLocale(), { weekday: style });
  return Array.from({ length: 7 }, (_, i) => formatter.format(new Date(MONDAY_REFERENCE_YEAR, 0, 1 + i)));
};

const DAYS_SHORT = computed(() => weekdayNames('short'));
const DAYS_FULL = computed(() => weekdayNames('long'));

const viewMode = ref<ViewMode>('grid');

const monthTitle = computed(() =>
  new Date(props.year, props.month - 1, 1).toLocaleDateString(intlLocale(), { month: 'long', year: 'numeric' }),
);

const todayIso = computed(() => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
});

const parseDate = (value: string) => {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const leadingEmptyDays = computed(() => {
  if (props.days.length === 0) return [] as number[];
  const firstDate = parseDate(props.days[0].date);
  const weekday = firstDate.getDay();
  const count = weekday === 0 ? 6 : weekday - 1;
  const prevMonthLastDay = new Date(props.year, props.month - 1, 0).getDate();
  return Array.from({ length: count }, (_, idx) => prevMonthLastDay - count + 1 + idx);
});

const trailingEmptyDays = computed(() => {
  const total = props.days.length + leadingEmptyDays.value.length;
  const count = (7 - (total % 7)) % 7;
  return Array.from({ length: count }, (_, idx) => idx + 1);
});

const isToday = (day: StudentScheduleDay) => day.date === todayIso.value;

const getState = (day: StudentScheduleDay): DayState => {
  if (day.leave_info) return 'leave';
  if (!day.is_working_day) return 'off';
  if (day.override_source) return 'override';
  return 'regular';
};

const timeRange = (day: StudentScheduleDay) =>
  day.work_schedule ? `${formatClock(day.work_schedule.work_start_time, '')} - ${formatClock(day.work_schedule.work_end_time, '')}` : '';

const leaveLabel = (day: StudentScheduleDay) => {
  const type = day.leave_info?.leave_type ?? '';
  const key = `companyAdmin.studentSchedules.leaveTypes.${type}`;
  return te(key) ? t(key) : t('companyAdmin.studentSchedules.calendar.leaveShort');
};

const dayNumber = (day: StudentScheduleDay) => parseDate(day.date).getDate();
const dayName = (day: StudentScheduleDay) => parseDate(day.date).toLocaleDateString(intlLocale(), { weekday: 'long' });

const cellClass = (day: StudentScheduleDay) => {
  const classes = [getState(day) === 'off' ? 'bg-slate-50/70' : 'bg-white'];
  if (isToday(day)) classes.push('ring-2 ring-inset ring-teal-internity/50 bg-teal-soft-internity/20');
  if (props.canOverride) classes.push('cursor-pointer hover:bg-slate-50');
  return classes.join(' ');
};

const dayNumberClass = (day: StudentScheduleDay) => {
  if (isToday(day)) return 'bg-teal-internity text-white font-bold shadow-xs';
  if (getState(day) === 'off') return 'text-rose-500 font-semibold';
  return 'text-slate-700 font-semibold';
};

const rowClass = (day: StudentScheduleDay) => {
  if (isToday(day)) return 'bg-teal-soft-internity/25 border-teal-internity/40';
  switch (getState(day)) {
    case 'leave': return 'bg-white border-l-4 border-l-blue-600 border-slate-200';
    case 'off': return 'bg-slate-50/70 border-l-4 border-l-rose-500 border-slate-200';
    case 'override': return 'bg-white border-l-4 border-l-amber-500 border-slate-200';
    default: return 'bg-white border-l-4 border-l-teal-internity border-slate-200';
  }
};

const listBadgeClass = (day: StudentScheduleDay) => {
  if (isToday(day)) return 'bg-teal-internity text-white';
  switch (getState(day)) {
    case 'leave': return 'bg-blue-50 text-blue-700 border border-blue-200';
    case 'off': return 'bg-rose-50 text-rose-600 border border-rose-200';
    case 'override': return 'bg-amber-50 text-amber-700 border border-amber-200';
    default: return 'bg-slate-100 text-navy-internity border border-slate-200';
  }
};

const handleSelect = (day: StudentScheduleDay) => {
  if (props.canOverride) emit('select-day', day);
};
</script>

<template>
  <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
    <div class="flex flex-col gap-3 border-b border-slate-200 px-4 py-3.5 md:flex-row md:items-center md:justify-between md:px-5">
      <div class="flex flex-wrap items-center gap-2.5">
        <div class="flex items-center gap-1">
          <Button type="button" variant="outline" size="icon-sm" :title="t('companyAdmin.studentSchedules.calendar.prevMonth')" @click="emit('prev-month')">
            <ChevronLeft class="size-4" />
          </Button>
          <Button type="button" variant="outline" size="sm" @click="emit('today')">
            {{ t('companyAdmin.studentSchedules.calendar.thisMonth') }}
          </Button>
          <Button type="button" variant="outline" size="icon-sm" :title="t('companyAdmin.studentSchedules.calendar.nextMonth')" @click="emit('next-month')">
            <ChevronRight class="size-4" />
          </Button>
        </div>

        <h3 class="text-base font-bold text-navy-internity md:text-lg">
          {{ monthTitle }}
        </h3>

        <Badge v-if="days.length > 0" variant="tealSoft" class="gap-1">
          <CalendarDays class="size-3.5" />
          {{ t('companyAdmin.studentSchedules.calendar.workingDays', { count: totalWorkingDays }) }}
        </Badge>
      </div>

      <div class="inline-flex self-start rounded-lg border border-slate-200 bg-slate-50 p-0.5 md:self-auto">
        <Button
          type="button"
          size="sm"
          :variant="viewMode === 'grid' ? 'navy' : 'ghost'"
          :title="t('companyAdmin.studentSchedules.calendar.viewGrid')"
          @click="viewMode = 'grid'"
        >
          <LayoutGrid class="size-4" />
          {{ t('companyAdmin.studentSchedules.calendar.grid') }}
        </Button>
        <Button
          type="button"
          size="sm"
          :variant="viewMode === 'list' ? 'navy' : 'ghost'"
          :title="t('companyAdmin.studentSchedules.calendar.viewList')"
          @click="viewMode = 'list'"
        >
          <List class="size-4" />
          {{ t('companyAdmin.studentSchedules.calendar.list') }}
        </Button>
      </div>
    </div>

    <div v-if="isLoading && days.length === 0" class="flex flex-col items-center justify-center gap-3 py-24">
      <Loader2 class="size-8 animate-spin text-teal-internity" />
      <span class="text-xs font-semibold text-slate-500">{{ t('companyAdmin.studentSchedules.calendar.loading') }}</span>
    </div>

    <div v-else-if="days.length === 0" class="flex flex-col items-center justify-center px-6 py-20 text-center">
      <div class="mb-4 rounded-full border border-slate-200 bg-slate-50 p-4 text-slate-400">
        <CalendarX2 class="size-7" />
      </div>
      <h4 class="mb-1 text-base font-bold text-navy-internity">{{ t('companyAdmin.studentSchedules.calendar.emptyTitle') }}</h4>
      <p class="max-w-sm text-xs text-slate-500">{{ t('companyAdmin.studentSchedules.calendar.emptyDescription') }}</p>
    </div>

    <div v-else-if="viewMode === 'list'" class="max-h-screen space-y-2 overflow-y-auto p-3 md:p-4">
      <div
        v-for="day in days"
        :key="day.date"
        class="flex flex-col justify-between gap-3 rounded-xl border p-3 transition-colors md:flex-row md:items-center"
        :class="[rowClass(day), canOverride ? 'cursor-pointer hover:border-teal-internity' : '']"
        @click="handleSelect(day)"
      >
        <div class="flex items-center gap-3">
          <div class="flex size-11 shrink-0 flex-col items-center justify-center rounded-xl font-bold" :class="listBadgeClass(day)">
            <span class="text-sm leading-none">{{ dayNumber(day) }}</span>
            <span class="mt-0.5 text-xs font-medium uppercase leading-none">{{ dayName(day).slice(0, 3) }}</span>
          </div>

          <div class="space-y-0.5">
            <div class="flex items-center gap-2">
              <span class="text-xs font-bold text-navy-internity">{{ dayName(day) }}</span>
              <span class="font-mono text-xs text-slate-400">{{ day.date }}</span>
            </div>

            <template v-if="getState(day) === 'leave'">
              <p class="text-sm font-semibold text-blue-700">
                {{ day.leave_info?.is_full_day ? t('companyAdmin.studentSchedules.calendar.leaveFullDay') : t('companyAdmin.studentSchedules.calendar.leavePartialDay') }}
              </p>
              <p v-if="day.leave_info?.reason" class="text-xs text-slate-600">{{ day.leave_info.reason }}</p>
            </template>
            <p v-else-if="getState(day) === 'off'" class="text-sm font-semibold text-rose-600">
              {{ day.notes || t('companyAdmin.studentSchedules.calendar.holidayNote') }}
            </p>
            <p v-else class="text-sm font-semibold text-navy-internity">
              {{ day.work_schedule?.name || t('companyAdmin.studentSchedules.calendar.regularSchedule') }}
            </p>

            <p v-if="getState(day) !== 'off' && day.notes" class="text-xs text-slate-500">
              {{ t('companyAdmin.studentSchedules.calendar.notes', { notes: day.notes }) }}
            </p>
          </div>
        </div>

        <div class="flex items-center justify-between gap-3 md:justify-end">
          <span
            v-if="day.work_schedule && getState(day) !== 'off'"
            class="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-medium text-slate-700"
          >
            <Clock class="size-3.5 text-teal-internity" /> {{ timeRange(day) }}
          </span>

          <Badge v-if="getState(day) === 'leave'" class="border-transparent bg-blue-100 text-blue-700">{{ leaveLabel(day) }}</Badge>
          <Badge v-else-if="getState(day) === 'off'" variant="destructive">{{ t('companyAdmin.studentSchedules.calendar.holiday') }}</Badge>
          <Badge v-else-if="getState(day) === 'override'" variant="warning">
            {{ day.override_source === 'student' ? t('companyAdmin.studentSchedules.calendar.overrideStudent') : t('companyAdmin.studentSchedules.calendar.overrideBranch') }}
          </Badge>
          <Badge v-else variant="tealSoft">{{ t('companyAdmin.studentSchedules.calendar.regularBadge') }}</Badge>
        </div>
      </div>
    </div>

    <div v-else class="overflow-x-auto">
      <div class="min-w-2xl">
        <div class="grid grid-cols-7 border-b border-slate-200 bg-slate-50/80">
          <div
            v-for="(name, idx) in DAYS_FULL"
            :key="idx"
            class="border-r border-slate-200/80 py-2.5 text-center text-xs font-semibold uppercase tracking-wide last:border-r-0"
            :class="idx >= 5 ? 'text-rose-500' : 'text-slate-500'"
          >
            <span class="hidden lg:inline">{{ name }}</span>
            <span class="lg:hidden">{{ DAYS_SHORT[idx] }}</span>
          </div>
        </div>

        <div class="grid grid-cols-7">
          <div
            v-for="num in leadingEmptyDays"
            :key="`empty-start-${num}`"
            class="min-h-28 border-b border-r border-slate-100 bg-slate-50/50 p-2"
          >
            <span class="inline-flex size-7 items-center justify-center text-xs font-medium text-slate-300">
              {{ num }}
            </span>
          </div>

          <div
            v-for="day in days"
            :key="day.date"
            class="min-h-28 border-b border-r border-slate-100 p-2 transition-colors"
            :class="cellClass(day)"
            @click="handleSelect(day)"
          >
            <div class="mb-1.5 flex items-center justify-between gap-1">
              <span
                class="inline-flex size-7 items-center justify-center rounded-full text-xs tabular-nums"
                :class="dayNumberClass(day)"
              >
                {{ dayNumber(day) }}
              </span>
              <span
                v-if="getState(day) === 'override'"
                class="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-800"
              >
                {{ t('companyAdmin.studentSchedules.calendar.overrideShort') }}
              </span>
            </div>

            <div
              v-if="getState(day) === 'leave'"
              class="space-y-0.5 rounded-md border-l-2 border-blue-600 bg-blue-50 px-2 py-1"
            >
              <p class="truncate text-xs font-semibold text-blue-800">{{ leaveLabel(day) }}</p>
              <p v-if="day.leave_info?.reason" class="line-clamp-1 text-xs text-blue-700/80" :title="day.leave_info.reason">
                {{ day.leave_info.reason }}
              </p>
              <p v-if="!day.leave_info?.is_full_day && day.work_schedule" class="font-mono text-xs text-blue-700/80">
                {{ timeRange(day) }}
              </p>
            </div>

            <div
              v-else-if="getState(day) === 'off'"
              class="space-y-0.5 rounded-md border-l-2 border-rose-500 bg-rose-50 px-2 py-1"
            >
              <p class="truncate text-xs font-semibold text-rose-700">
                {{ t('companyAdmin.studentSchedules.calendar.holiday') }}
              </p>
              <p v-if="day.notes" class="line-clamp-1 text-xs text-rose-600/85" :title="day.notes">
                {{ day.notes }}
              </p>
            </div>

            <div
              v-else-if="getState(day) === 'override'"
              class="space-y-0.5 rounded-md border-l-2 border-amber-500 bg-amber-50 px-2 py-1"
            >
              <p v-if="day.work_schedule" class="font-mono text-xs font-semibold text-amber-900">
                {{ timeRange(day) }}
              </p>
              <p class="line-clamp-1 text-xs text-amber-800/85" :title="day.work_schedule?.name ?? ''">
                {{ day.work_schedule?.name || t('companyAdmin.studentSchedules.calendar.regularShort') }}
              </p>
            </div>

            <div
              v-else
              class="space-y-0.5 rounded-md border-l-2 border-teal-internity bg-teal-soft-internity/60 px-2 py-1"
            >
              <p v-if="day.work_schedule" class="font-mono text-xs font-semibold text-navy-internity">
                {{ timeRange(day) }}
              </p>
              <p class="line-clamp-1 text-xs text-slate-600" :title="day.work_schedule?.name ?? ''">
                {{ day.work_schedule?.name || t('companyAdmin.studentSchedules.calendar.regularShort') }}
              </p>
            </div>
          </div>

          <div
            v-for="num in trailingEmptyDays"
            :key="`empty-end-${num}`"
            class="min-h-28 border-b border-r border-slate-100 bg-slate-50/50 p-2"
          >
            <span class="inline-flex size-7 items-center justify-center text-xs font-medium text-slate-300">
              {{ num }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <div class="flex flex-col justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-4 py-3 text-xs md:flex-row md:items-center md:px-5">
      <div class="flex flex-wrap items-center gap-4 font-medium text-slate-600">
        <span class="flex items-center gap-1.5">
          <span class="size-2.5 rounded-full bg-teal-internity" />
          {{ t('companyAdmin.studentSchedules.calendar.legend.regular') }}
        </span>
        <span class="flex items-center gap-1.5">
          <span class="size-2.5 rounded-full bg-amber-500" />
          {{ t('companyAdmin.studentSchedules.calendar.legend.override') }}
        </span>
        <span class="flex items-center gap-1.5">
          <span class="size-2.5 rounded-full bg-blue-600" />
          {{ t('companyAdmin.studentSchedules.calendar.legend.leave') }}
        </span>
        <span class="flex items-center gap-1.5">
          <span class="size-2.5 rounded-full bg-rose-500" />
          {{ t('companyAdmin.studentSchedules.calendar.legend.holiday') }}
        </span>
      </div>
      <span v-if="canOverride" class="italic text-slate-500">
        {{ t('companyAdmin.studentSchedules.calendar.clickHint') }}
      </span>
    </div>
  </div>
</template>
