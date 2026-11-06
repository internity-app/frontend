<script setup lang="ts">
import { computed, inject, onBeforeUnmount, watch } from 'vue';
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
  start_date?: string;
}

const { t } = useI18n();

const props = defineProps<{
  academicYears: AcademicYearOption[];
  periods: PeriodOption[];
  academicYearId?: number;
  periodId?: number;
  disabled?: boolean;
  /** Kedua pilihan selebar isinya, untuk bilah rata kanan di atas dashboard. */
  compact?: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:academicYearId', value: number | undefined): void;
  (e: 'update:periodId', value: number | undefined): void;
}>();

/**
 * Periode aktif; bila tidak ada, periode dengan tanggal mulai terbaru.
 */
const pickDefault = (list: PeriodOption[]): PeriodOption | undefined =>
  list.find((p) => p.is_active) ?? [...list].sort((a, b) => (b.start_date ?? '').localeCompare(a.start_date ?? ''))[0];

/**
 * Tahun ajaran mengikuti periode yang dipilih.
 */
const selectedPeriod = computed(() => props.periods.find((p) => p.id === props.periodId));
const yearValue = computed(() => selectedPeriod.value?.academic_year_id ?? props.academicYearId);

const visibleYears = computed(() => {
  const withPeriods = props.academicYears.filter((y) => props.periods.some((p) => p.academic_year_id === y.id));
  return withPeriods.length ? withPeriods : props.academicYears;
});
const visiblePeriods = computed(() =>
  yearValue.value ? props.periods.filter((p) => p.academic_year_id === yearValue.value) : props.periods
);

const toModel = (id: number | undefined) => (id ? String(id) : undefined);

const select = (period: PeriodOption | undefined) => {
  if (!period) return;
  emit('update:academicYearId', period.academic_year_id);
  emit('update:periodId', period.id);
};

const onYearChange = (val: unknown) => {
  const id = Number(val);
  emit('update:academicYearId', id);
  select(pickDefault(props.periods.filter((p) => p.academic_year_id === id)));
};

const onPeriodChange = (val: unknown) => {
  select(props.periods.find((p) => p.id === Number(val)));
};

/**
 * Periode selain yang aktif dihitung sebagai filter aktif, jadi tombol reset (kembali ke periode aktif) baru muncul saat itu.
 */
const setFilterActive = inject<((active: boolean) => void) | null>('filter-active', null);
const isNonDefault = computed(
  () => !props.disabled && props.periodId !== undefined && pickDefault(props.periods)?.id !== props.periodId
);
watch(isNonDefault, (active) => setFilterActive?.(active), { immediate: true });
onBeforeUnmount(() => setFilterActive?.(false));

/**
 * Tanpa pilihan "Semua": saat belum ada periode terpilih (halaman baru dibuka atau filter di-reset), langsung pakai periode aktif.
 */
watch(
  () => [props.periods, props.periodId, props.disabled] as const,
  () => {
    if (!props.disabled && props.periodId === undefined) select(pickDefault(props.periods));
  },
  { immediate: true }
);
</script>

<!-- Dua sel tanpa pembungkus: di FilterContainer keduanya langsung menjadi item grid, di bilah dashboard menjadi item flex. -->
<template>
  <div :class="compact ? 'w-full sm:w-52' : 'w-full'">
    <Select :model-value="toModel(yearValue)" :disabled="disabled" @update:model-value="onYearChange">
      <SelectTrigger class="w-full"><SelectValue :placeholder="t('ui.filters.academicYear')" /></SelectTrigger>
      <SelectContent>
        <SelectItem v-for="ay in visibleYears" :key="ay.id" :value="String(ay.id)">
          {{ ay.name }}{{ ay.is_active ? ` ${t('ui.filters.active')}` : '' }}
        </SelectItem>
      </SelectContent>
    </Select>
  </div>

  <div :class="compact ? 'w-full sm:w-52' : 'w-full'">
    <Select :model-value="toModel(periodId)" :disabled="disabled" @update:model-value="onPeriodChange">
      <SelectTrigger class="w-full"><SelectValue :placeholder="t('ui.filters.period')" /></SelectTrigger>
      <SelectContent>
        <SelectItem v-for="p in visiblePeriods" :key="p.id" :value="String(p.id)">
          {{ p.name }}{{ p.is_active ? ` ${t('ui.filters.active')}` : '' }}
        </SelectItem>
      </SelectContent>
    </Select>
  </div>
</template>
