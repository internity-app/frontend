<script setup lang="ts">
import { computed, ref } from 'vue';
import * as z from 'zod';
import { useAuthStore } from '@/stores/auth';
import { useCompanyCertificateFilterOptionsQuery } from '@/hooks/Company/Certificates/certificate.queries';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DAILY_REPORT_STATUS_OPTIONS, DAILY_REPORT_STATUS_LABELS } from '@/types/School/Reports/DailyReports/dailyReport';
import type { DailyReportStatus } from '@/types/School/Reports/DailyReports/dailyReport';
import type { CompanyCertificateFilterOptionsParams } from '@/types/Company/Certificates/certificate';

defineProps<{
  searchPlaceholder: string;
  showStatus?: boolean;
}>();

const emit = defineEmits<{
  (e: 'change'): void;
}>();

const search = defineModel<string>('search', { default: '' });
const academicYearId = defineModel<number | undefined>('academicYearId');
const periodId = defineModel<number | undefined>('periodId');
const startDate = defineModel<string>('startDate', { default: '' });
const endDate = defineModel<string>('endDate', { default: '' });
const reportStatus = defineModel<DailyReportStatus | undefined>('reportStatus');

const authStore = useAuthStore();

/**
 * Laporan perusahaan tidak punya endpoint opsi filter sendiri,
 * sehingga tahun ajaran dan periode diambil dari opsi sertifikat industri.
 */
const canReadOptions = computed(() => authStore.hasPermission('industry-certificates:read'));
const optionParams = ref<CompanyCertificateFilterOptionsParams>({});
const { data: filterOptions } = useCompanyCertificateFilterOptionsQuery(optionParams, canReadOptions);
const academicYears = computed(() => filterOptions.value?.data?.academic_years ?? []);
const periods = computed(() => filterOptions.value?.data?.internship_periods ?? []);

const dateRangeSchema = z
  .object({ start: z.string(), end: z.string() })
  .refine((v) => !v.start || !v.end || v.end >= v.start, {
    message: 'Tanggal akhir tidak boleh lebih awal dari tanggal mulai',
    path: ['end'],
  });

const dateRangeError = computed(() => {
  const result = dateRangeSchema.safeParse({ start: startDate.value, end: endDate.value });
  return result.success ? '' : result.error.issues[0]?.message ?? '';
});

const hasActiveFilters = computed(() =>
  search.value.trim() !== '' ||
  academicYearId.value !== undefined ||
  periodId.value !== undefined ||
  reportStatus.value !== undefined ||
  startDate.value !== '' ||
  endDate.value !== ''
);

const handleReset = () => {
  search.value = '';
  academicYearId.value = undefined;
  periodId.value = undefined;
  reportStatus.value = undefined;
  startDate.value = '';
  endDate.value = '';
  emit('change');
};
</script>

<template>
  <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleReset">
    <AcademicPeriodFilter
      v-if="academicYears.length || periods.length"
      :academic-years="academicYears"
      :periods="periods"
      v-model:academic-year-id="academicYearId"
      v-model:period-id="periodId"
      @update:academic-year-id="emit('change')"
      @update:period-id="emit('change')"
    />

    <div class="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
      <div class="w-full" :class="showStatus ? '' : 'md:col-span-2'">
        <Input v-model="search" :placeholder="searchPlaceholder" class="w-full" @update:model-value="emit('change')" />
      </div>

      <div v-if="showStatus" class="w-full">
        <Select
          :model-value="reportStatus ?? 'all'"
          @update:model-value="(v) => { reportStatus = v === 'all' ? undefined : (v as DailyReportStatus); emit('change'); }"
        >
          <SelectTrigger class="w-full"><SelectValue placeholder="Status Jurnal" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Status Jurnal</SelectItem>
            <SelectItem v-for="st in DAILY_REPORT_STATUS_OPTIONS" :key="st" :value="st">
              {{ DAILY_REPORT_STATUS_LABELS[st] }}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div class="w-full">
        <label class="text-xs font-medium text-slate-600" for="company-report-start-date">Tanggal Mulai</label>
        <Input id="company-report-start-date" v-model="startDate" type="date" class="w-full" @update:model-value="emit('change')" />
      </div>
      <div class="w-full">
        <label class="text-xs font-medium text-slate-600" for="company-report-end-date">Tanggal Akhir</label>
        <Input id="company-report-end-date" v-model="endDate" type="date" :min="startDate || undefined" class="w-full" @update:model-value="emit('change')" />
        <p v-if="dateRangeError" class="text-xs text-red-600">{{ dateRangeError }}</p>
      </div>
    </div>
  </FilterContainer>
</template>
