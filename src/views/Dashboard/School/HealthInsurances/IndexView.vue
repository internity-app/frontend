<script setup lang="ts">
import { h, ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import { formatDate } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { Badge } from '@/components/ui/badge';
import { useSchoolHealthInsurancesQuery } from '@/hooks/School/HealthInsurances/healthInsurance.queries';
import { useStudentsQuery } from '@/hooks/School/Students/student.queries';
import { HeartPulse } from '@lucide/vue';
import type { ColumnDef } from '@tanstack/vue-table';
import { HEALTH_INSURANCE_TYPE_BADGE } from '@/types/Student/HealthInsurances/healthInsurance';
import type { HealthInsurance, HealthInsuranceType } from '@/types/Student/HealthInsurances/healthInsurance';
import type { SchoolHealthInsuranceFilters } from '@/types/School/HealthInsurances/healthInsurance';
import type { StudentFilters } from '@/types/School/Students/student';

const { t, te } = useI18n();
const authStore = useAuthStore();

const typeLabel = (type: HealthInsuranceType) => {
  const key = `healthInsurance.type.${type}`;
  return te(key) ? t(key) : type;
};

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const studentId = ref<number | undefined>(undefined);

const queryFilters = computed<SchoolHealthInsuranceFilters>(() => {
  const f: SchoolHealthInsuranceFilters = { page: pageIndex.value, per_page: perPage.value };
  if (studentId.value) f.student_id = studentId.value;
  return f;
});

const { data, isLoading } = useSchoolHealthInsurancesQuery(queryFilters);

const canReadStudents = computed(() => authStore.hasPermission('students:read'));
const studentSearch = ref('');
const studentFilters = computed<StudentFilters>(() => ({ per_page: 20, search: studentSearch.value || undefined }));
const { data: studentsData, isFetching: isFetchingStudents } = canReadStudents.value
  ? useStudentsQuery(studentFilters)
  : { data: ref(undefined), isFetching: ref(false) };
const studentOptions = computed(() => (studentsData.value?.data?.data ?? []).map((s) => ({ value: s.id, label: s.full_name })));

const hasActiveFilters = computed(() => studentId.value !== undefined);

const handleStudentChange = (value: string | number | null) => {
  studentId.value = value === null ? undefined : Number(value);
  resetPage();
};

const handleResetFilters = () => {
  studentId.value = undefined;
  studentSearch.value = '';
  resetPage();
};

const columns = computed<ColumnDef<HealthInsurance>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('healthInsurance.columns.number')),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  {
    id: 'student',
    header: t('healthInsurance.columns.student'),
    cell: ({ row }) => h('span', { class: 'font-bold text-navy-internity' }, row.original.student_name || '-'),
  },
  {
    id: 'class',
    header: t('healthInsurance.columns.class'),
    cell: ({ row }) => h('span', { class: 'text-sm' }, row.original.class_name || '-'),
  },
  {
    id: 'insurance_type',
    header: t('healthInsurance.columns.type'),
    cell: ({ row }) => h(Badge, { variant: HEALTH_INSURANCE_TYPE_BADGE[row.original.insurance_type], class: 'px-2.5 py-1' }, () => typeLabel(row.original.insurance_type)),
  },
  {
    id: 'provider_name',
    header: t('healthInsurance.columns.provider'),
    cell: ({ row }) => h('span', { class: 'text-sm' }, row.original.provider_name || '-'),
  },
  {
    id: 'card_number',
    header: t('healthInsurance.columns.cardNumber'),
    cell: ({ row }) => h('span', { class: 'font-semibold text-slate-700' }, row.original.card_number),
  },
  {
    id: 'coverage_class',
    header: t('healthInsurance.columns.coverageClass'),
    cell: ({ row }) => h('span', { class: 'text-sm' }, row.original.coverage_class || '-'),
  },
  {
    id: 'valid_until',
    header: t('healthInsurance.columns.validUntil'),
    cell: ({ row }) => h('span', { class: 'text-sm' }, formatDate(row.original.valid_until)),
  },
  {
    id: 'notes',
    header: t('healthInsurance.columns.notes'),
    cell: ({ row }) => h('p', { class: 'max-w-xs text-sm text-slate-600 line-clamp-2' }, row.original.notes || '-'),
  },
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('healthInsurance.school.title')"
      :subtitle="t('healthInsurance.school.subtitle')"
      :icon="HeartPulse"
    />

    <BaseTable
      :columns="columns"
      :data="data?.data?.data || []"
      :is-loading="isLoading"
      :page-index="pageIndex"
      :page-count="data?.data?.meta?.last_page || 1"
      :total-data="data?.data?.meta?.total"
      :per-page="perPage"
      :can-previous-page="pageIndex > 1"
      :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
      @update:page-index="handlePageChange"
      @update:per-page="handlePerPageChange"
    >
      <template v-if="canReadStudents" #toolbar>
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <AsyncSelect
            v-model:search="studentSearch"
            :model-value="studentId ?? null"
            :options="studentOptions"
            :loading="isFetchingStudents"
            :placeholder="t('healthInsurance.school.studentFilter')"
            clearable
            @update:model-value="handleStudentChange"
          />
        </FilterContainer>
      </template>
    </BaseTable>
  </div>
</template>
