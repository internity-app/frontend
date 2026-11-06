<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SCHOOL_TIMEZONES } from '@/types/School/Profile/schoolProfile';

defineProps<{
  disabled?: boolean;
}>();

const model = defineModel<string | null>();
const { t } = useI18n();

/** Zona waktu di luar tiga pilihan umum (mis. data lama) tetap tampil supaya nilainya tidak hilang. */
const options = computed(() => {
  const list = SCHOOL_TIMEZONES.map((tz) => ({ value: tz.value as string, label: t(`ui.timezone.${tz.key}`) }));
  if (model.value && !list.some((option) => option.value === model.value)) list.push({ value: model.value, label: model.value });
  return list;
});
</script>

<template>
  <Select :model-value="model ?? undefined" :disabled="disabled" @update:model-value="(value) => (model = String(value))">
    <SelectTrigger class="w-full"><SelectValue :placeholder="t('ui.timezone.placeholder')" /></SelectTrigger>
    <SelectContent>
      <SelectItem v-for="option in options" :key="option.value" :value="option.value">{{ option.label }}</SelectItem>
    </SelectContent>
  </Select>
</template>
