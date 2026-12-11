<script setup lang="ts">
import { computed } from 'vue';
import type { HTMLAttributes } from 'vue';
import { useI18n } from 'vue-i18n';
import { TimeFieldInput, TimeFieldRoot } from 'reka-ui';
import { Time } from '@internationalized/date';
import { Clock } from '@lucide/vue';
import { cn } from '@/lib/utils';
import { intlLocale } from '@/lib/locale';

const props = withDefaults(defineProps<{
  modelValue?: string | null;
  disabled?: boolean;
  id?: string;
  class?: HTMLAttributes['class'];
}>(), {
  modelValue: '',
  disabled: false,
  id: undefined,
  class: undefined,
});

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
}>();

const { t } = useI18n();

const pad = (unit: number) => String(unit).padStart(2, '0');

const value = computed(() => {
  const match = /^(\d{1,2}):(\d{2})/.exec((props.modelValue ?? '').trim());
  if (!match) return undefined;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return hour < 24 && minute < 60 ? new Time(hour, minute) : undefined;
});

const handleUpdate = (next: { hour: number; minute: number } | undefined) => {
  emit('update:modelValue', next ? `${pad(next.hour)}:${pad(next.minute)}` : '');
};
</script>

<template>
  <div
    :class="cn(
      'flex h-9 w-full min-w-0 items-center gap-1 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs transition-colors focus-within:border-ring focus-within:ring-ring/50 focus-within:ring-3',
      disabled ? 'opacity-50' : '',
      props.class,
    )"
  >
    <TimeFieldRoot
      :id="id"
      v-slot="{ segments }"
      :model-value="value"
      :locale="intlLocale()"
      granularity="minute"
      :hour-cycle="24"
      :disabled="disabled"
      :aria-label="t('ui.dateInput.time')"
      class="flex min-w-0 flex-1 items-center"
      @update:model-value="handleUpdate"
    >
      <template v-for="item in segments" :key="item.part">
        <TimeFieldInput
          :part="item.part"
          :class="item.part === 'literal'
            ? 'px-0.5 text-slate-400'
            : 'rounded px-0.5 outline-none focus:bg-teal-internity focus:text-white focus:data-placeholder:text-white data-placeholder:text-slate-400'"
        >
          {{ item.value }}
        </TimeFieldInput>
      </template>
    </TimeFieldRoot>
    <Clock class="size-4 shrink-0 text-slate-500" aria-hidden="true" />
  </div>
</template>
