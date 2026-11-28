<script setup lang="ts">
import { computed, ref, useAttrs, watch } from 'vue';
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
  class?: HTMLAttributes['class'];
}>(), {
  modelValue: '',
  withTime: false,
  min: undefined,
  max: undefined,
  disabled: false,
  id: undefined,
  class: undefined,
});

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
}>();

const { t } = useI18n();
const attrs = useAttrs();

const locale = computed(() => intlLocale());
const value = computed(() => parseDateInput(props.modelValue, props.withTime));
const minValue = computed(() => parseDateInput(props.min, props.withTime));
const maxValue = computed(() => parseDateInput(props.max, props.withTime));
const calendarValue = computed(() => (value.value ? toCalendarDate(value.value) : undefined));
const calendarMin = computed(() => (minValue.value ? toCalendarDate(minValue.value) : undefined));
const calendarMax = computed(() => (maxValue.value ? toCalendarDate(maxValue.value) : undefined));

const ariaLabel = computed(() => (typeof attrs['aria-label'] === 'string' ? attrs['aria-label'] : undefined));

const isCalendarOpen = ref(false);

const handleFieldUpdate = (next: DateValue | undefined) => {
  emit('update:modelValue', formatDateInput(next, props.withTime));
};

const handleCalendarPick = (picked: DateValue | undefined) => {
  if (!picked) return;
  const next = props.withTime ? mergeDateWithTime(picked, value.value) : picked;
  emit('update:modelValue', formatDateInput(next, props.withTime));
  if (!props.withTime) isCalendarOpen.value = false;
};

const padTime = (unit: number) => String(unit).padStart(2, '0');
const hours = Array.from({ length: 24 }, (_, hour) => hour);
const minutes = Array.from({ length: 60 }, (_, minute) => minute);
const hourValue = computed(() => (value.value && 'hour' in value.value ? value.value.hour : 0));
const minuteValue = computed(() => (value.value && 'minute' in value.value ? value.value.minute : 0));

const handleTimeChange = (hour: number, minute: number) => {
  if (!value.value) return;
  const { year, month, day } = value.value;
  emit('update:modelValue', formatDateInput(new CalendarDateTime(year, month, day, hour, minute), true));
};

const timePanel = ref<HTMLElement | null>(null);

watch(timePanel, (panel) => {
  panel?.querySelectorAll<HTMLElement>('[data-time-list]').forEach((list) => {
    const selected = list.querySelector<HTMLElement>('[data-selected]');
    if (selected) list.scrollTop = selected.offsetTop - (list.clientHeight - selected.clientHeight) / 2;
  });
}, { flush: 'post' });

const handleFocusOut = (event: FocusEvent) => {
  const root = event.currentTarget;
  const next = event.relatedTarget;
  if (root instanceof Node && next instanceof Node && root.contains(next)) return;
  const handler = attrs.onBlur;
  if (typeof handler === 'function') handler(event);
};
</script>

<template>
  <div
    role="group"
    :aria-label="ariaLabel"
    :class="cn(
      'flex h-9 w-full min-w-0 items-center gap-1 rounded-md border border-input bg-transparent pl-3 pr-1 text-sm shadow-xs transition-[color,box-shadow]',
      'focus-within:border-ring focus-within:ring-ring/50 focus-within:ring-3',
      disabled ? 'opacity-50' : '',
      props.class,
    )"
    @focusout="handleFocusOut"
  >
    <DateFieldRoot
      :id="id"
      v-slot="{ segments }"
      :model-value="value"
      :locale="locale"
      :granularity="withTime ? 'minute' : 'day'"
      :hour-cycle="24"
      :min-value="minValue"
      :max-value="maxValue"
      :disabled="disabled"
      class="flex min-w-0 flex-1 items-center"
      @update:model-value="handleFieldUpdate"
    >
      <template v-for="item in segments" :key="item.part">
        <DateFieldInput
          :part="item.part"
          :class="item.part === 'literal'
            ? 'px-0.5 text-slate-400'
            : 'rounded px-0.5 outline-none focus:bg-teal-internity focus:text-white focus:data-placeholder:text-white data-placeholder:text-slate-400'"
        >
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
            :model-value="calendarValue"
            :locale="locale"
            :min-value="calendarMin"
            :max-value="calendarMax"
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

          <div v-if="withTime" ref="timePanel" class="mt-3 space-y-3 border-t border-slate-100 pt-3">
            <div class="grid grid-cols-2 gap-3">
              <div class="space-y-1">
                <p class="text-xs font-medium text-slate-500">{{ t('ui.dateInput.hour') }}</p>
                <div data-time-list class="relative flex max-h-32 flex-col gap-0.5 overflow-y-auto rounded-md border border-slate-200 p-1">
                  <button
                    v-for="hour in hours"
                    :key="hour"
                    type="button"
                    :disabled="!value"
                    :data-selected="hour === hourValue ? '' : undefined"
                    :aria-pressed="hour === hourValue"
                    class="cursor-pointer rounded px-2 py-1 text-sm hover:bg-slate-100 data-selected:bg-navy-internity data-selected:text-white disabled:cursor-not-allowed disabled:opacity-40"
                    @click="handleTimeChange(hour, minuteValue)"
                  >
                    {{ padTime(hour) }}
                  </button>
                </div>
              </div>
              <div class="space-y-1">
                <p class="text-xs font-medium text-slate-500">{{ t('ui.dateInput.minute') }}</p>
                <div data-time-list class="relative flex max-h-32 flex-col gap-0.5 overflow-y-auto rounded-md border border-slate-200 p-1">
                  <button
                    v-for="minute in minutes"
                    :key="minute"
                    type="button"
                    :disabled="!value"
                    :data-selected="minute === minuteValue ? '' : undefined"
                    :aria-pressed="minute === minuteValue"
                    class="cursor-pointer rounded px-2 py-1 text-sm hover:bg-slate-100 data-selected:bg-navy-internity data-selected:text-white disabled:cursor-not-allowed disabled:opacity-40"
                    @click="handleTimeChange(hourValue, minute)"
                  >
                    {{ padTime(minute) }}
                  </button>
                </div>
              </div>
            </div>
            <Button type="button" size="sm" variant="navy" class="w-full" @click="isCalendarOpen = false">
              {{ t('ui.dateInput.done') }}
            </Button>
          </div>
        </PopoverContent>
      </PopoverPortal>
    </PopoverRoot>
  </div>
</template>
