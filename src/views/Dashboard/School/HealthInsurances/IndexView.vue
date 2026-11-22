<script setup lang="ts">
import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import { formatDate } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { Badge } from '@/components/ui/badge';
import { useSchoolHealthInsurancesQuery } from '@/hooks/School/HealthInsurances/healthInsurance.queries';
import { useStudentsQuery } from '@/hooks/School/Students/student.queries';
import { HeartPulse } from '@lucide/vue';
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
const items = computed<HealthInsurance[]>(() => data.value?.data?.data ?? []);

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
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('healthInsurance.school.title')"
      :subtitle="t('healthInsurance.school.subtitle')"
      :icon="HeartPulse"
    />

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div v-if="canReadStudents" class="mb-4">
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
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('healthInsurance.columns.number') }}</TableHead>
              <TableHead>{{ t('healthInsurance.columns.student') }}</TableHead>
              <TableHead>{{ t('healthInsurance.columns.class') }}</TableHead>
              <TableHead>{{ t('healthInsurance.columns.type') }}</TableHead>
              <TableHead>{{ t('healthInsurance.columns.provider') }}</TableHead>
              <TableHead>{{ t('healthInsurance.columns.cardNumber') }}</TableHead>
              <TableHead>{{ t('healthInsurance.columns.coverageClass') }}</TableHead>
              <TableHead>{{ t('healthInsurance.columns.validUntil') }}</TableHead>
              <TableHead>{{ t('healthInsurance.columns.notes') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <span class="font-bold text-navy-internity">{{ row.student_name || '-' }}</span>
                </TableCell>
                <TableCell>
                  <span class="text-sm">{{ row.class_name || '-' }}</span>
                </TableCell>
                <TableCell>
                  <Badge :variant="HEALTH_INSURANCE_TYPE_BADGE[row.insurance_type]" class="px-2.5 py-1">
                    {{ typeLabel(row.insurance_type) }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <span class="text-sm">{{ row.provider_name || '-' }}</span>
                </TableCell>
                <TableCell>
                  <span class="font-semibold text-slate-700">{{ row.card_number }}</span>
                </TableCell>
                <TableCell>
                  <span class="text-sm">{{ row.coverage_class || '-' }}</span>
                </TableCell>
                <TableCell>
                  <span class="text-sm">{{ formatDate(row.valid_until) }}</span>
                </TableCell>
                <TableCell>
                  <p class="max-w-xs text-sm text-slate-600 line-clamp-2">{{ row.notes || '-' }}</p>
                </TableCell>
              </TableRow>
            </template>
            <TableEmpty v-else-if="!isLoading" />
          </TableBody>
        </Table>
      </div>

      <TablePagination
        :page-index="pageIndex"
        :page-count="data?.data?.meta?.last_page || 1"
        :total-data="data?.data?.meta?.total"
        :per-page="perPage"
        :is-loading="isLoading"
        :can-previous-page="pageIndex > 1"
        :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
        @update:page-index="handlePageChange"
        @update:per-page="handlePerPageChange"
      />
    </div>
  </div>
</template>
