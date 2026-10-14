<script setup lang="ts">
import { formatDate } from '@/lib/date';
import { h, ref, computed } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { useCompanyAssessmentsQuery, useCompanyAssessmentFilterOptionsQuery } from '@/hooks/Company/Assessments/assessment.queries';
import { ClipboardCheck, Plus, Edit, Eye } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { CompanyAssessment, CompanyAssessmentFilters } from '@/types/Company/Assessments/assessment';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canRead = computed(() => authStore.hasPermission('industry-assessments:read'));
const canCreate = computed(() => authStore.hasPermission('industry-assessments:create'));
const pageIndex = ref(1);

const filters = ref<CompanyAssessmentFilters>({
  page: 1,
  per_page: 10,
  search: '',
  internship_period_id: undefined
});
const academicYearId = ref<number | undefined>(undefined);

const debouncedSearch = useDebounce(computed(() => filters.value.search ?? ''), 400);

const queryFilters = computed(() => {
  const f: CompanyAssessmentFilters = { page: filters.value.page || 1, per_page: filters.value.per_page || 10 };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filters.value.internship_period_id) f.internship_period_id = filters.value.internship_period_id;
  return f;
});

const { data, isLoading } = useCompanyAssessmentsQuery(queryFilters, canRead);
const { data: filterOptions } = useCompanyAssessmentFilterOptionsQuery(canRead);

const hasActiveFilters = computed(() => {
  return (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
    filters.value.internship_period_id !== undefined ||
    academicYearId.value !== undefined;
});

const handleResetFilters = () => {
  filters.value = { page: 1, per_page: 10, search: '', internship_period_id: undefined };
  academicYearId.value = undefined;
  pageIndex.value = 1;
};

const resetPage = () => {
  filters.value.page = 1;
  pageIndex.value = 1;
};

const handlePageChange = (newPage: number) => {
  filters.value.page = newPage;
  pageIndex.value = newPage;
};

const handlePerPageChange = (newPerPage: number) => {
  filters.value.per_page = newPerPage;
  filters.value.page = 1;
  pageIndex.value = 1;
};

const getScoreVariant = (score: number | null): BadgeVariants['variant'] => {
  if (score === null) return 'outline';
  if (score >= 85) return 'success';
  if (score >= 70) return 'teal';
  if (score >= 55) return 'warning';
  return 'destructive';
};

const columns = computed<ColumnDef<CompanyAssessment>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('companyAssessment.assessments.index.columns.number')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * (filters.value.per_page || 10) + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    id: 'student',
    header: t('companyAssessment.assessments.index.columns.student'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.internship_placement?.student?.full_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.internship_placement?.student?.student_number || '-')
    ])
  },
  {
    id: 'template',
    header: t('companyAssessment.assessments.index.columns.template'),
    cell: ({ row }) => h('span', { class: 'text-sm' }, row.original.company_assessment_template?.name || '-')
  },
  {
    id: 'total_score',
    header: t('companyAssessment.assessments.index.columns.totalScore'),
    cell: ({ row }) => {
      const score = row.original.total_score;
      return h(Badge, { variant: getScoreVariant(score) }, () => (score === null ? '-' : score.toFixed(2)));
    }
  },
  {
    id: 'submitted_at',
    header: t('companyAssessment.assessments.index.columns.submitted'),
    cell: ({ row }) => h('span', { class: 'text-sm' }, formatDate(row.original.created_at))
  },
  {
    id: 'updated_at',
    header: t('companyAssessment.assessments.index.columns.updated'),
    cell: ({ row }) => h('span', { class: 'text-sm' }, formatDate(row.original.updated_at))
  },
  {
    id: 'actions',
    header: t('companyAssessment.assessments.index.columns.actions'),
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        canRead.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('companyAssessment.assessments.index.viewDetail'),
          onClick: () => router.push({ name: 'company.assessments.detail', params: { id: row.original.id } })
        }, () => h(Eye, { class: 'w-4 h-4 text-navy-internity' })),
        canCreate.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('companyAssessment.assessments.index.editAssessment'),
          onClick: () => router.push({ name: 'company.assessments.edit', params: { id: row.original.id } })
        }, () => h(Edit, { class: 'w-4 h-4 text-teal-600' }))
      ]);
    }
  }
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('companyAssessment.assessments.index.title')"
      :subtitle="t('companyAssessment.assessments.index.subtitle')"
      :icon="ClipboardCheck"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'company.assessments.create' })">
          <Plus class="w-4 h-4" /> {{ t('companyAssessment.assessments.index.create') }}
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
            :placeholder="t('companyAssessment.assessments.index.searchPlaceholder')"
            class="w-full"
            @update:model-value="resetPage"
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
      :per-page="filters.per_page || 10"
      :can-previous-page="pageIndex > 1"
      :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
      @update:page-index="handlePageChange"
      @update:per-page="handlePerPageChange"
    />
  </div>
</template>
