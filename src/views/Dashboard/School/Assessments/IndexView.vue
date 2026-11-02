<script setup lang="ts">
import { formatDate } from '@/lib/date';
import { h, ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { useAuthStore } from '@/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import { getScoreVariant } from '@/lib/display';
import { useAssessmentsQuery } from '@/hooks/School/Assessments/assessment.queries';
import { usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { ClipboardCheck, Plus, Edit } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { PlacementAssessment, AssessmentFilters } from '@/types/School/Assessments/assessment';

const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('school-assessments:create'));
const canUpdate = computed(() => authStore.hasPermission('school-assessments:update'));
const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset: resetPagination } = usePagination();

const filters = ref<AssessmentFilters>({
  search: '',
  internship_period_id: undefined
});
const debouncedSearch = useDebounce(computed(() => filters.value.search ?? ''), 400);
watch(debouncedSearch, resetPage);
const academicYearId = ref<number | undefined>(undefined);

const queryFilters = computed(() => {
  const f: AssessmentFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filters.value.internship_period_id) f.internship_period_id = filters.value.internship_period_id;
  return f;
});

const { data, isLoading } = useAssessmentsQuery(queryFilters);
const { data: filterOptions } = authStore.hasPermission('placements:read') ? usePlacementFilterOptionsQuery() : { data: ref(undefined) };

// Periode tidak dihitung di sini: AcademicPeriodFilter memilih periode aktif otomatis dan melaporkan sendiri bila bukan periode aktif.
const hasActiveFilters = computed(() => (filters.value.search ?? '').trim() !== '');

const handleResetFilters = () => {
  filters.value = { search: '', internship_period_id: undefined };
  academicYearId.value = undefined;
  resetPagination();
};

const formatScore = (score: number | null) => (score === null ? '-' : score.toFixed(2));

const scoreCell = (score: number | null) => h(Badge, { variant: getScoreVariant(score) }, () => formatScore(score));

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
    id: 'placement',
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
    id: 'school_score',
    header: t('assessment.columns.schoolScore'),
    cell: ({ row }) => scoreCell(row.original.school_score)
  },
  {
    id: 'company_score',
    header: t('assessment.columns.companyScore'),
    cell: ({ row }) => scoreCell(row.original.company_score)
  },
  {
    id: 'total_score',
    header: t('assessment.columns.totalScore'),
    cell: ({ row }) => scoreCell(row.original.total_score)
  },
  {
    id: 'updated_at',
    header: t('assessment.columns.updated'),
    cell: ({ row }) => h('span', { class: 'text-sm' }, formatDate(row.original.updated_at))
  },
  {
    id: 'actions',
    header: t('assessment.common.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      canUpdate.value && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: t('assessment.school.index.correct'),
        onClick: () => router.push({ name: 'school.assessments.edit', params: { id: row.original.id } })
      }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' }))
    ])
  }
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('assessment.school.index.title')"
      :subtitle="t('assessment.school.index.subtitle')"
      :icon="ClipboardCheck"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'school.assessments.create' })">
          <Plus class="w-4 h-4" /> {{ t('assessment.school.index.create') }}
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
            :placeholder="t('assessment.school.index.searchPlaceholder')"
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
