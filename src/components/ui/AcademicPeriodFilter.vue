<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface AcademicYearOption {
  id: number;
  name: string;
  is_active?: boolean;
}

interface PeriodOption {
  id: number;
  academic_year_id: number;
  name: string;
  is_active?: boolean;
}

const { t } = useI18n();

const props = defineProps<{
  academicYears: AcademicYearOption[];
  periods: PeriodOption[];
  academicYearId?: number;
  periodId?: number;
}>();

const emit = defineEmits<{
  (e: 'update:academicYearId', value: number | undefined): void;
  (e: 'update:periodId', value: number | undefined): void;
}>();

const visiblePeriods = computed(() =>
  props.academicYearId ? props.periods.filter(p => p.academic_year_id === props.academicYearId) : props.periods
);

const toModel = (id: number | undefined) => (id ? String(id) : 'all');

const onYearChange = (val: unknown) => {
  const id = val === 'all' ? undefined : Number(val);
  emit('update:academicYearId', id);
  const currentPeriod = props.periods.find(p => p.id === props.periodId);
  if (id && currentPeriod && currentPeriod.academic_year_id !== id) {
    emit('update:periodId', undefined);
  }
};

const onPeriodChange = (val: unknown) => {
  emit('update:periodId', val === 'all' ? undefined : Number(val));
};
</script>

<template>
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
  <div class="w-full">
    <Select :model-value="toModel(academicYearId)" @update:model-value="onYearChange">
      <SelectTrigger class="w-full"><SelectValue :placeholder="t('ui.filters.academicYear')" /></SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{{ t('ui.filters.allAcademicYears') }}</SelectItem>
        <SelectItem v-for="ay in academicYears" :key="ay.id" :value="String(ay.id)">
          {{ ay.name }}{{ ay.is_active ? ` ${t('ui.filters.active')}` : '' }}
        </SelectItem>
      </SelectContent>
    </Select>
  </div>

  <div class="w-full">
    <Select :model-value="toModel(periodId)" @update:model-value="onPeriodChange">
      <SelectTrigger class="w-full"><SelectValue :placeholder="t('ui.filters.period')" /></SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{{ t('ui.filters.allPeriods') }}</SelectItem>
        <SelectItem v-for="p in visiblePeriods" :key="p.id" :value="String(p.id)">
          {{ p.name }}{{ p.is_active ? ` ${t('ui.filters.active')}` : '' }}
        </SelectItem>
      </SelectContent>
    </Select>
  </div>
  </div>
</template>
