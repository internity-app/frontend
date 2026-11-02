<script setup lang="ts">
import { formatDate } from '@/lib/date';
import { h, ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { getScoreVariant } from '@/lib/display';
import { useCompanyAssessmentsQuery, useCompanyAssessmentFilterOptionsQuery } from '@/hooks/Company/Assessments/assessment.queries';
import { ClipboardCheck, Plus, Eye } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { PlacementAssessment } from '@/types/School/Assessments/assessment';
import type { CompanyAssessmentFilters } from '@/types/Company/Assessments/assessment';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

// Halaman detail dan tambah hanya untuk pengguna perusahaan; sekolah cukup melihat daftar.
const canCreate = computed(() => authStore.isCompanyUser && authStore.hasPermission('industry-assessments:create'));
const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset: resetPagination } = usePagination();

const filters = ref<CompanyAssessmentFilters>({
  search: '',
  internship_period_id: undefined
});
const academicYearId = ref<number | undefined>(undefined);

const debouncedSearch = useDebounce(computed(() => filters.value.search ?? ''), 400);
watch(debouncedSearch, resetPage);

const queryFilters = computed(() => {
  const f: CompanyAssessmentFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filters.value.internship_period_id) f.internship_period_id = filters.value.internship_period_id;
  return f;
});

const { data, isLoading } = useCompanyAssessmentsQuery(queryFilters);
const { data: filterOptions } = useCompanyAssessmentFilterOptionsQuery();

// Periode tidak dihitung di sini: AcademicPeriodFilter memilih periode aktif otomatis dan melaporkan sendiri bila bukan periode aktif.
const hasActiveFilters = computed(() => (filters.value.search ?? '').trim() !== '');

const handleResetFilters = () => {
  filters.value = { search: '', internship_period_id: undefined };
  academicYearId.value = undefined;
  resetPagination();
};

const columns = computed<ColumnDef<PlacementAssessment>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('assessment.common.number')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * perPage.value + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    id: 'student',
    header: t('assessment.columns.student'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.internship_placement?.student?.full_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.internship_placement?.student?.student_number || '-')
    ])
  },
  {
    id: 'template',
    header: t('assessment.columns.template'),
    cell: ({ row }) => h('span', { class: 'text-sm' }, row.original.assessment_template?.name || '-')
  },
  {
    id: 'company_score',
    header: t('assessment.columns.companyScore'),
    cell: ({ row }) => {
      const score = row.original.company_score;
      return h(Badge, { variant: getScoreVariant(score) }, () => (score === null ? '-' : score.toFixed(2)));
    }
  },
  {
    id: 'submitted_at',
    header: t('assessment.columns.submitted'),
    cell: ({ row }) => h('span', { class: 'text-sm' }, formatDate(row.original.created_at))
  },
  {
    id: 'actions',
    header: t('assessment.common.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      authStore.isCompanyUser && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: t('assessment.common.viewDetail'),
        onClick: () => router.push({ name: 'company.assessments.detail', params: { id: row.original.id } })
      }, () => h(Eye, { class: 'w-4 h-4' }))
    ])
  }
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('assessment.company.index.title')"
      :subtitle="t('assessment.company.index.subtitle')"
      :icon="ClipboardCheck"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'company.assessments.create' })">
          <Plus class="w-4 h-4" /> {{ t('assessment.company.index.create') }}
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <AcademicPeriodFilter
        :academic-years="filterOptions?.data?.academic_years || []"
        :periods="filterOptions?.data?.internship_periods || []"
        v-model:academic-year-id="academicYearId"
        v-model:period-id="filters.internship_period_id"
        @update:period-id="resetPage"
      />

      <div class="flex flex-col sm:flex-row gap-4 flex-wrap">
        <div class="flex-1 min-w-64">
          <Input
            v-model="filters.search"
            :placeholder="t('assessment.company.index.searchPlaceholder')"
            class="w-full"
          />
        </div>
      </div>
    </FilterContainer>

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
    />
  </div>
</template>
