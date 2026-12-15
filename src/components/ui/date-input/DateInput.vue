<script setup lang="ts">
import { computed, ref, useAttrs } from 'vue';
import type { HTMLAttributes } from 'vue';
import { useI18n } from 'vue-i18n';
import {
  CalendarCell,
  CalendarCellTrigger,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHead,
  CalendarGridRow,
  CalendarHeadCell,
  CalendarHeader,
  CalendarHeading,
  CalendarNext,
  CalendarPrev,
  CalendarRoot,
  DateFieldInput,
  DateFieldRoot,
  PopoverContent,
  PopoverPortal,
  PopoverRoot,
  PopoverTrigger,
} from 'reka-ui';
import { CalendarDateTime } from '@internationalized/date';
import type { DateValue } from '@internationalized/date';
import { CalendarDays, ChevronLeft, ChevronRight } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import { TimeInput } from '@/components/ui/time-input';
import { cn } from '@/lib/utils';
import { intlLocale } from '@/lib/locale';
import { formatDateInput, mergeDateWithTime, parseDateInput, toCalendarDate } from './dateInput';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<{
  modelValue?: string | null;
  withTime?: boolean;
  min?: string;
  max?: string;
  disabled?: boolean;
  id?: string;
  prefix?: string;
  class?: HTMLAttributes['class'];
}>(), {
  modelValue: '',
  withTime: false,
  min: undefined,
  max: undefined,
  disabled: false,
  id: undefined,
  prefix: undefined,
  class: undefined,
});

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
}>();

const { t } = useI18n();
const attrs = useAttrs();

const locale = computed(() => intlLocale());
const value = computed(() => parseDateInput(props.modelValue, props.withTime));
const dateValue = computed(() => (value.value ? toCalendarDate(value.value) : undefined));
const timeText = computed(() => (props.withTime ? formatDateInput(value.value, true).slice(11, 16) : ''));
const minDate = computed(() => {
  const min = parseDateInput(props.min, props.withTime);
  return min ? toCalendarDate(min) : undefined;
});
const maxDate = computed(() => {
  const max = parseDateInput(props.max, props.withTime);
  return max ? toCalendarDate(max) : undefined;
});

const ariaLabel = computed(() => (typeof attrs['aria-label'] === 'string' ? attrs['aria-label'] : props.prefix));

const isCalendarOpen = ref(false);

const emitDate = (next: DateValue | undefined) => {
  emit('update:modelValue', formatDateInput(next && props.withTime ? mergeDateWithTime(next, value.value) : next, props.withTime));
};

const handleCalendarPick = (picked: DateValue | undefined) => {
  if (!picked) return;
  emitDate(picked);
  isCalendarOpen.value = false;
};

const handleTimeUpdate = (next: string) => {
  if (!value.value) return;
  const { year, month, day } = value.value;
  const [hour = 0, minute = 0] = next.split(':').map(Number);
  emit('update:modelValue', formatDateInput(new CalendarDateTime(year, month, day, hour, minute), true));
};

const handleFocusOut = (event: FocusEvent) => {
  const root = event.currentTarget;
  const next = event.relatedTarget;
  if (root instanceof Node && next instanceof Node && root.contains(next)) return;
  const handler = attrs.onBlur;
  if (typeof handler === 'function') handler(event);
};

const fieldBoxClass = 'flex h-9 items-center gap-1 rounded-md border border-input bg-transparent text-sm shadow-xs transition-[color,box-shadow] focus-within:border-ring focus-within:ring-ring/50 focus-within:ring-3';
const segmentClass = (part: string) => (part === 'literal'
  ? 'px-0.5 text-slate-400'
  : 'rounded px-0.5 outline-none focus:bg-teal-internity focus:text-white focus:data-placeholder:text-white data-placeholder:text-slate-400');
</script>

<template>
  <div
    role="group"
    :aria-label="ariaLabel"
    :class="cn('flex w-full min-w-0 gap-2', disabled ? 'opacity-50' : '', props.class)"
    @focusout="handleFocusOut"
  >
    <div :class="cn(fieldBoxClass, 'min-w-0 flex-1 pl-3 pr-1')">
      <span
        v-if="prefix"
        class="mr-1.5 shrink-0 border-r border-slate-200 pr-2 text-xs font-medium text-slate-500 select-none"
      >
        {{ prefix }}
      </span>
      <DateFieldRoot
        :id="id"
        v-slot="{ segments }"
        :model-value="dateValue"
        :locale="locale"
        granularity="day"
        :min-value="minDate"
        :max-value="maxDate"
        :disabled="disabled"
        class="flex min-w-0 flex-1 items-center"
        @update:model-value="emitDate"
      >
        <template v-for="item in segments" :key="item.part">
          <DateFieldInput :part="item.part" :class="segmentClass(item.part)">
            {{ item.value }}
          </DateFieldInput>
        </template>
      </DateFieldRoot>

      <PopoverRoot v-model:open="isCalendarOpen">
        <PopoverTrigger as-child>
          <Button type="button" variant="ghost" size="icon-sm" :disabled="disabled" :title="t('ui.dateInput.openCalendar')">
            <CalendarDays class="w-4 h-4 text-slate-500" />
          </Button>
        </PopoverTrigger>
        <PopoverPortal>
          <PopoverContent
            data-slot="date-input-content"
            align="end"
            :side-offset="4"
            class="z-50 w-72 rounded-xl border border-slate-200 bg-white p-3 shadow-lg"
          >
            <CalendarRoot
              v-slot="{ weekDays, grid }"
              :model-value="dateValue"
              :locale="locale"
              :min-value="minDate"
              :max-value="maxDate"
              weekday-format="short"
              fixed-weeks
              @update:model-value="handleCalendarPick"
            >
              <CalendarHeader class="flex items-center justify-between pb-2">
                <CalendarPrev class="inline-flex size-8 items-center justify-center rounded-md hover:bg-slate-100">
                  <ChevronLeft class="w-4 h-4" />
                </CalendarPrev>
                <CalendarHeading class="text-sm font-semibold text-navy-internity" />
                <CalendarNext class="inline-flex size-8 items-center justify-center rounded-md hover:bg-slate-100">
                  <ChevronRight class="w-4 h-4" />
                </CalendarNext>
              </CalendarHeader>

              <CalendarGrid v-for="month in grid" :key="month.value.toString()" class="w-full border-collapse select-none">
                <CalendarGridHead>
                  <CalendarGridRow class="grid grid-cols-7">
                    <CalendarHeadCell v-for="day in weekDays" :key="day" class="py-1 text-center text-xs font-medium text-slate-500">
                      {{ day }}
                    </CalendarHeadCell>
                  </CalendarGridRow>
                </CalendarGridHead>
                <CalendarGridBody>
                  <CalendarGridRow v-for="(weekDates, index) in month.rows" :key="`week-${index}`" class="grid grid-cols-7">
                    <CalendarCell v-for="weekDate in weekDates" :key="weekDate.toString()" :date="weekDate" class="p-0.5 text-center">
                      <CalendarCellTrigger
                        :day="weekDate"
                        :month="month.value"
                        class="inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-sm hover:bg-slate-100 data-selected:bg-navy-internity data-selected:text-white data-today:font-bold data-today:text-teal-internity data-outside-view:text-slate-300 data-disabled:cursor-not-allowed data-disabled:opacity-40 data-unavailable:line-through"
                      />
                    </CalendarCell>
                  </CalendarGridRow>
                </CalendarGridBody>
              </CalendarGrid>
            </CalendarRoot>
          </PopoverContent>
        </PopoverPortal>
      </PopoverRoot>
    </div>

    <TimeInput
      v-if="withTime"
      :model-value="timeText"
      :disabled="disabled || !value"
      :title="!value ? t('ui.dateInput.pickDateFirst') : undefined"
      class="w-auto shrink-0"
      @update:model-value="handleTimeUpdate"
    />
  </div>
</template>
