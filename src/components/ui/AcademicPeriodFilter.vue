<script setup lang="ts">
import { computed } from 'vue';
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

// Periode dipersempit berdasarkan tahun ajaran terpilih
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
      <SelectTrigger class="w-full"><SelectValue placeholder="Tahun Ajaran" /></SelectTrigger>
      <SelectContent>
        <SelectItem value="all">Semua Tahun Ajaran</SelectItem>
        <SelectItem v-for="ay in academicYears" :key="ay.id" :value="String(ay.id)">
          {{ ay.name }}{{ ay.is_active ? ' (Aktif)' : '' }}
        </SelectItem>
      </SelectContent>
    </Select>
  </div>

  <div class="w-full">
    <Select :model-value="toModel(periodId)" @update:model-value="onPeriodChange">
      <SelectTrigger class="w-full"><SelectValue placeholder="Periode PKL" /></SelectTrigger>
      <SelectContent>
        <SelectItem value="all">Semua Periode PKL</SelectItem>
        <SelectItem v-for="p in visiblePeriods" :key="p.id" :value="String(p.id)">
          {{ p.name }}{{ p.is_active ? ' (Aktif)' : '' }}
        </SelectItem>
      </SelectContent>
    </Select>
  </div>
  </div>
</template>
