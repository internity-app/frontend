<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { intlLocale } from '@/lib/locale';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CalendarX2, ChevronLeft, ChevronRight, Clock, LayoutGrid, List, Loader2, Sparkles } from 'lucide-vue-next';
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
  new Date(props.year, props.month - 1, 1).toLocaleDateString(intlLocale(), { month: 'long', year: 'numeric' })
);

const parseDate = (value: string) => {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const leadingEmptyCells = computed(() => {
  if (props.days.length === 0) return 0;
  const weekday = parseDate(props.days[0].date).getDay();
  return weekday === 0 ? 6 : weekday - 1;
});

const trailingEmptyCells = computed(() => (7 - ((props.days.length + leadingEmptyCells.value) % 7)) % 7);

const getState = (day: StudentScheduleDay): DayState => {
  if (day.leave_info) return 'leave';
  if (!day.is_working_day) return 'off';
  if (day.override_source) return 'override';
  return 'regular';
};

const isClickable = (day: StudentScheduleDay) => props.canOverride && !day.leave_info?.is_full_day;

const formatTime = (value: string | null | undefined) => (value ? value.slice(0, 5) : '');

const timeRange = (day: StudentScheduleDay) =>
  day.work_schedule ? `${formatTime(day.work_schedule.work_start_time)} - ${formatTime(day.work_schedule.work_end_time)}` : '';

const leaveLabel = (day: StudentScheduleDay) => {
  const type = day.leave_info?.leave_type ?? '';
  const key = `companyAdmin.studentSchedules.leaveTypes.${type}`;
  return te(key) ? t(key) : t('companyAdmin.studentSchedules.calendar.leaveShort');
};

const dayNumber = (day: StudentScheduleDay) => parseDate(day.date).getDate();
const dayName = (day: StudentScheduleDay) => parseDate(day.date).toLocaleDateString(intlLocale(), { weekday: 'long' });

const cellClass = (day: StudentScheduleDay) => {
  switch (getState(day)) {
    case 'leave': return 'bg-blue-50';
    case 'off': return 'bg-red-50';
    case 'override': return 'bg-amber-50';
    default: return 'bg-white';
  }
};

const rowClass = (day: StudentScheduleDay) => {
  switch (getState(day)) {
    case 'leave': return 'bg-blue-50 border-blue-200';
    case 'off': return 'bg-red-50 border-red-200';
    case 'override': return 'bg-amber-50 border-amber-200';
    default: return 'bg-white border-slate-200';
  }
};

const numberClass = (day: StudentScheduleDay) => {
  switch (getState(day)) {
    case 'leave': return 'bg-blue-700 text-white';
    case 'off': return 'bg-red-600 text-white';
    default: return 'bg-navy-internity text-white';
  }
};

const handleSelect = (day: StudentScheduleDay) => {
  if (isClickable(day)) emit('select-day', day);
};
</script>

<template>
  <div class="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
    <div class="p-4 md:p-5 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div class="flex items-center gap-3">
        <div class="p-2 rounded-lg bg-slate-100 text-teal-internity shrink-0">
          <Sparkles class="w-5 h-5" />
        </div>
        <div>
          <h3 class="text-base md:text-lg font-bold text-navy-internity">{{ monthTitle }}</h3>
          <p class="text-xs text-slate-500">
            {{ t('companyAdmin.studentSchedules.calendar.subtitle') }}
            <span v-if="days.length > 0" class="font-semibold text-navy-internity">&middot; {{ t('companyAdmin.studentSchedules.calendar.workingDays', { count: totalWorkingDays }) }}</span>
          </p>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <div class="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-1">
          <Button
            type="button"
            size="sm"
            :variant="viewMode === 'grid' ? 'navy' : 'ghost'"
            :title="t('companyAdmin.studentSchedules.calendar.viewGrid')"
            @click="viewMode = 'grid'"
          >
            <LayoutGrid class="w-4 h-4 mr-1" /> {{ t('companyAdmin.studentSchedules.calendar.grid') }}
          </Button>
          <Button
            type="button"
            size="sm"
            :variant="viewMode === 'list' ? 'navy' : 'ghost'"
            :title="t('companyAdmin.studentSchedules.calendar.viewList')"
            @click="viewMode = 'list'"
          >
            <List class="w-4 h-4 mr-1" /> {{ t('companyAdmin.studentSchedules.calendar.list') }}
          </Button>
        </div>

        <Button type="button" variant="outline" size="sm" @click="emit('today')">{{ t('companyAdmin.studentSchedules.calendar.thisMonth') }}</Button>

        <div class="flex items-center gap-1">
          <Button type="button" variant="outline" size="icon" :title="t('companyAdmin.studentSchedules.calendar.prevMonth')" @click="emit('prev-month')">
            <ChevronLeft class="w-4 h-4" />
          </Button>
          <Button type="button" variant="outline" size="icon" :title="t('companyAdmin.studentSchedules.calendar.nextMonth')" @click="emit('next-month')">
            <ChevronRight class="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>

    <div v-if="isLoading && days.length === 0" class="flex flex-col items-center justify-center py-24 gap-3">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
      <span class="text-xs font-semibold text-slate-500">{{ t('companyAdmin.studentSchedules.calendar.loading') }}</span>
    </div>

    <div v-else-if="days.length === 0" class="flex flex-col items-center justify-center text-center py-20 px-6">
      <div class="p-4 bg-slate-50 text-slate-500 rounded-full border border-slate-200 mb-4">
        <CalendarX2 class="w-7 h-7" />
      </div>
      <h4 class="text-base font-bold text-navy-internity mb-1">{{ t('companyAdmin.studentSchedules.calendar.emptyTitle') }}</h4>
      <p class="text-xs text-slate-500 max-w-sm">{{ t('companyAdmin.studentSchedules.calendar.emptyDescription') }}</p>
    </div>

    <div v-else-if="viewMode === 'list'" class="p-3 md:p-4 space-y-2 max-h-screen overflow-y-auto">
      <div
        v-for="day in days"
        :key="day.date"
        class="p-3 rounded-lg border flex flex-col md:flex-row md:items-center justify-between gap-3 transition-colors"
        :class="[rowClass(day), isClickable(day) ? 'cursor-pointer hover:border-teal-internity' : '']"
        @click="handleSelect(day)"
      >
        <div class="flex items-center gap-3">
          <div class="p-2 rounded-lg flex flex-col items-center justify-center shrink-0 font-bold" :class="numberClass(day)">
            <span class="text-sm leading-none">{{ dayNumber(day) }}</span>
            <span class="text-xs font-normal uppercase">{{ dayName(day).slice(0, 3) }}</span>
          </div>

          <div class="space-y-0.5">
            <div class="flex items-center gap-2">
              <span class="text-xs font-mono text-slate-500">{{ day.date }}</span>
              <span class="text-xs font-bold text-navy-internity">{{ dayName(day) }}</span>
            </div>

            <template v-if="getState(day) === 'leave'">
              <p class="text-sm font-bold text-blue-700">
                {{ day.leave_info?.is_full_day ? t('companyAdmin.studentSchedules.calendar.leaveFullDay') : t('companyAdmin.studentSchedules.calendar.leavePartialDay') }}
              </p>
              <p v-if="day.leave_info?.reason" class="text-xs text-slate-600">{{ day.leave_info.reason }}</p>
            </template>
            <p v-else-if="getState(day) === 'off'" class="text-sm font-bold text-red-600">
              {{ day.notes || t('companyAdmin.studentSchedules.calendar.holidayNote') }}
            </p>
            <p v-else class="text-sm font-bold text-navy-internity">
              {{ day.work_schedule?.name || t('companyAdmin.studentSchedules.calendar.regularSchedule') }}
            </p>

            <p v-if="getState(day) !== 'off' && day.notes" class="text-xs text-slate-500">{{ t('companyAdmin.studentSchedules.calendar.notes', { notes: day.notes }) }}</p>
          </div>
        </div>

        <div class="flex items-center justify-between md:justify-end gap-3">
          <span
            v-if="day.work_schedule && getState(day) !== 'off'"
            class="flex items-center gap-1 text-xs font-mono text-slate-600 bg-white px-2 py-1 rounded-md border border-slate-200"
          >
            <Clock class="w-3 h-3 text-teal-internity" /> {{ timeRange(day) }}
          </span>

          <Badge v-if="getState(day) === 'leave'" variant="outline" class="border-transparent bg-blue-100 text-blue-700">{{ leaveLabel(day) }}</Badge>
          <Badge v-else-if="getState(day) === 'off'" variant="outline" class="border-transparent bg-red-100 text-red-700">{{ t('companyAdmin.studentSchedules.calendar.holiday') }}</Badge>
          <Badge v-else-if="getState(day) === 'override'" variant="warning">
            {{ day.override_source === 'student' ? t('companyAdmin.studentSchedules.calendar.overrideStudent') : t('companyAdmin.studentSchedules.calendar.overrideBranch') }}
          </Badge>
          <Badge v-else variant="outline">{{ t('companyAdmin.studentSchedules.calendar.regularBadge') }}</Badge>
        </div>
      </div>
    </div>

    <div v-else class="overflow-x-auto">
      <div class="min-w-xl">
        <div class="grid grid-cols-7 bg-slate-50 border-b border-slate-200">
          <div
            v-for="(name, idx) in DAYS_FULL"
            :key="idx"
            class="py-2 text-center text-xs font-bold text-navy-internity uppercase tracking-wider border-r border-slate-200 last:border-r-0"
          >
            <span class="hidden lg:inline">{{ name }}</span>
            <span class="lg:hidden">{{ DAYS_SHORT[idx] }}</span>
          </div>
        </div>

        <div class="grid grid-cols-7 border-l border-slate-200">
          <div
            v-for="n in leadingEmptyCells"
            :key="`empty-start-${n}`"
            class="min-h-24 bg-slate-50 border-r border-b border-slate-200"
          />

          <div
            v-for="day in days"
            :key="day.date"
            class="min-h-24 p-2 flex flex-col gap-1 border-r border-b border-slate-200 transition-colors"
            :class="[cellClass(day), isClickable(day) ? 'cursor-pointer hover:bg-slate-50' : '']"
            @click="handleSelect(day)"
          >
            <div class="flex items-center justify-between gap-1">
              <span class="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold font-mono" :class="numberClass(day)">
                {{ dayNumber(day) }}
              </span>
              <Badge v-if="getState(day) === 'leave'" variant="outline" class="border-transparent bg-blue-100 text-blue-700">{{ leaveLabel(day) }}</Badge>
              <Badge v-else-if="getState(day) === 'override'" variant="warning">{{ t('companyAdmin.studentSchedules.calendar.overrideShort') }}</Badge>
            </div>

            <template v-if="getState(day) === 'leave'">
              <span class="text-xs font-bold text-blue-700 leading-tight line-clamp-2" :title="day.leave_info?.reason ?? ''">
                {{ day.leave_info?.reason || (day.leave_info?.is_full_day ? t('companyAdmin.studentSchedules.calendar.leaveShort') : t('companyAdmin.studentSchedules.calendar.leavePartialShort')) }}
              </span>
              <span v-if="!day.leave_info?.is_full_day && day.work_schedule" class="text-xs font-mono text-slate-500">{{ timeRange(day) }}</span>
            </template>
            <span v-else-if="getState(day) === 'off'" class="text-xs font-bold text-red-600 leading-tight line-clamp-2">
              {{ day.notes || t('companyAdmin.studentSchedules.calendar.holiday') }}
            </span>
            <template v-else>
              <span class="text-xs font-bold text-navy-internity leading-tight truncate">
                {{ day.work_schedule?.name || t('companyAdmin.studentSchedules.calendar.regularShort') }}
              </span>
              <span v-if="day.work_schedule" class="text-xs font-mono text-slate-500">{{ timeRange(day) }}</span>
            </template>
          </div>

          <div
            v-for="n in trailingEmptyCells"
            :key="`empty-end-${n}`"
            class="min-h-24 bg-slate-50 border-r border-b border-slate-200"
          />
        </div>
      </div>
    </div>

    <div class="p-4 bg-slate-50 border-t border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
      <div class="flex flex-wrap items-center gap-4 text-slate-600 font-medium">
        <span class="flex items-center gap-1.5">
          <span class="w-3 h-3 rounded-full bg-white border border-slate-300" /> {{ t('companyAdmin.studentSchedules.calendar.legend.regular') }}
        </span>
        <span class="flex items-center gap-1.5">
          <span class="w-3 h-3 rounded-full bg-amber-100 border border-amber-500" /> {{ t('companyAdmin.studentSchedules.calendar.legend.override') }}
        </span>
        <span class="flex items-center gap-1.5">
          <span class="w-3 h-3 rounded-full bg-blue-100 border border-blue-700" /> {{ t('companyAdmin.studentSchedules.calendar.legend.leave') }}
        </span>
        <span class="flex items-center gap-1.5">
          <span class="w-3 h-3 rounded-full bg-red-100 border border-red-600" /> {{ t('companyAdmin.studentSchedules.calendar.legend.holiday') }}
        </span>
      </div>
      <span v-if="canOverride" class="text-slate-500 italic">
        {{ t('companyAdmin.studentSchedules.calendar.clickHint') }}
      </span>
    </div>
  </div>
</template>
