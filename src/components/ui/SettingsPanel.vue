<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import * as z from 'zod';
import { SlidersHorizontal, Loader2, Save } from '@lucide/vue';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatDateTimeShort } from '@/lib/date';
import {
  SETTING_DEFINITIONS,
  type PlatformSetting,
  type SchoolSetting,
  type SettingDefinition,
  type SettingKey,
  type UpdateSettingPayload,
} from '@/types/Common/setting';

type SettingRow = PlatformSetting | SchoolSetting;

const props = withDefaults(defineProps<{
  scope: 'all' | 'school';
  settings: SettingRow[];
  isLoading?: boolean;
  canUpdate?: boolean;
  savingKeys?: SettingKey[];
}>(), {
  isLoading: false,
  canUpdate: false,
  savingKeys: () => [],
});

const emit = defineEmits<{
  (e: 'save', payload: { key: SettingKey; data: UpdateSettingPayload }): void;
}>();

const { t } = useI18n();

const definitions = computed(() => (
  props.scope === 'all'
    ? SETTING_DEFINITIONS
    : SETTING_DEFINITIONS.filter((def) => def.scope === 'school')
));

const draftValues = reactive<Record<string, string | number>>({});
const draftDescriptions = reactive<Record<string, string>>({});
const syncedSnapshots = reactive<Record<string, { value: string; description: string }>>({});
const fieldErrors = ref<Partial<Record<SettingKey, string>>>({});

const findStored = (key: SettingKey, list: SettingRow[] = props.settings): SettingRow | undefined =>
  list.find((item) => item.key === key);

const syncFromSettings = () => {
  for (const def of definitions.value) {
    const stored = findStored(def.key);
    const nextValue = String(stored?.value ?? def.defaultValue);
    const nextDescription = stored?.description ?? '';
    const prev = syncedSnapshots[def.key];

    const isValueClean = prev === undefined || String(draftValues[def.key] ?? '').trim() === prev.value;
    const isDescClean = prev === undefined || String(draftDescriptions[def.key] ?? '').trim() === prev.description.trim();

    if (isValueClean) {
      draftValues[def.key] = nextValue;
      delete fieldErrors.value[def.key];
    }
    if (isDescClean) {
      draftDescriptions[def.key] = nextDescription;
    }

    syncedSnapshots[def.key] = { value: nextValue, description: nextDescription };
  }
};

watch([() => props.settings, definitions], syncFromSettings, { immediate: true, deep: true });

const rowSchema = (def: SettingDefinition) => z.preprocess(
  (val) => {
    const str = String(val ?? '').trim();
    return str === '' ? undefined : Number(str);
  },
  z
    .number({
      required_error: t('ui.settings.validation.required'),
      invalid_type_error: t('ui.settings.validation.integer'),
    })
    .int(t('ui.settings.validation.integer'))
    .min(def.min, t('ui.settings.validation.range', { min: def.min, max: def.max }))
    .max(def.max, t('ui.settings.validation.range', { min: def.min, max: def.max })),
);

const validateRow = (def: SettingDefinition): number | null => {
  const result = rowSchema(def).safeParse(draftValues[def.key]);
  if (!result.success) {
    fieldErrors.value[def.key] = result.error.issues[0]?.message ?? t('ui.settings.validation.integer');
    return null;
  }
  delete fieldErrors.value[def.key];
  return result.data;
};

const handleSave = (def: SettingDefinition) => {
  const value = validateRow(def);
  if (value === null) return;
  const description = String(draftDescriptions[def.key] ?? '').trim();
  emit('save', {
    key: def.key,
    data: {
      value,
      description: description !== '' ? description : null,
    },
  });
};

const isSaving = (key: SettingKey): boolean => props.savingKeys.includes(key);

const isDirty = (def: SettingDefinition): boolean => {
  const stored = findStored(def.key);
  const currentVal = String(stored?.value ?? def.defaultValue);
  const currentDesc = (stored?.description ?? '').trim();
  return String(draftValues[def.key] ?? '').trim() !== currentVal || String(draftDescriptions[def.key] ?? '').trim() !== currentDesc;
};
</script>

<template>
  <div class="bg-white border border-slate-200 rounded-lg shadow-sm p-6 space-y-5">
    <div class="flex items-start gap-3">
      <span class="flex size-10 shrink-0 items-center justify-center rounded-md bg-teal-50 text-teal-internity">
        <SlidersHorizontal class="size-5" />
      </span>
      <div class="min-w-0">
        <h3 class="text-base font-bold text-navy-internity">
          {{ scope === 'all' ? t('ui.settings.platformTitle') : t('ui.settings.schoolTitle') }}
        </h3>
        <p class="text-xs text-slate-500">
          {{ scope === 'all' ? t('ui.settings.platformSubtitle') : t('ui.settings.schoolSubtitle') }}
        </p>
      </div>
    </div>

    <div v-if="isLoading" class="flex justify-center py-8">
      <Loader2 class="w-6 h-6 animate-spin text-teal-internity" />
    </div>

    <div v-else class="divide-y divide-slate-100">
      <div
        v-for="def in definitions"
        :key="def.key"
        class="py-4 first:pt-0 last:pb-0 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between"
      >
        <div class="space-y-1 max-w-xl">
          <div class="flex flex-wrap items-center gap-2">
            <p class="text-sm font-bold text-navy-internity">{{ t(`ui.settings.keys.${def.key}.label`) }}</p>
            <Badge v-if="findStored(def.key)" variant="teal">
              {{ t('ui.settings.customized') }}
            </Badge>
            <Badge v-else variant="outline">
              {{ t('ui.settings.systemDefault', { value: def.defaultValue, unit: t(`ui.settings.units.${def.unit}`) }) }}
            </Badge>
          </div>
          <p class="text-xs text-slate-500 leading-relaxed">
            {{ t(`ui.settings.keys.${def.key}.description`) }}
          </p>
          <p v-if="findStored(def.key)?.updated_at" class="text-xs text-slate-400">
            {{ t('ui.settings.lastUpdated', { date: formatDateTimeShort(findStored(def.key)?.updated_at ?? null) }) }}
          </p>
        </div>

        <div class="flex flex-col gap-2 w-full lg:w-80 shrink-0">
          <div class="flex items-center gap-2">
            <Input
              v-model="draftValues[def.key]"
              type="number"
              :min="def.min"
              :max="def.max"
              step="1"
              :disabled="!canUpdate || isSaving(def.key)"
              class="flex-1"
              @update:model-value="validateRow(def)"
            />
            <span class="text-xs font-medium text-slate-500 shrink-0 px-1">
              {{ t(`ui.settings.units.${def.unit}`) }}
            </span>
            <Button
              v-if="canUpdate"
              type="button"
              variant="navy"
              size="sm"
              :disabled="isSaving(def.key) || !!fieldErrors[def.key] || !isDirty(def)"
              @click="handleSave(def)"
            >
              <Loader2 v-if="isSaving(def.key)" class="w-4 h-4 animate-spin" />
              <Save v-else class="w-4 h-4" />
              {{ t('common.actions.save') }}
            </Button>
          </div>

          <Input
            v-if="canUpdate"
            v-model="draftDescriptions[def.key]"
            type="text"
            maxlength="500"
            :disabled="isSaving(def.key)"
            :placeholder="t('ui.settings.notePlaceholder')"
            class="text-xs"
          />

          <p class="text-xs text-slate-400">
            {{ t('ui.settings.allowedRange', { min: def.min, max: def.max, unit: t(`ui.settings.units.${def.unit}`) }) }}
          </p>
          <p v-if="fieldErrors[def.key]" class="text-xs font-medium text-red-600">
            {{ fieldErrors[def.key] }}
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
