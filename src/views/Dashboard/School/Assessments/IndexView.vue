<script setup lang="ts">
import { formatDate } from '@/lib/date';
import { h, ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import { getScoreVariant } from '@/lib/score';
import { useAssessmentsQuery } from '@/hooks/School/Assessments/assessment.queries';
import { usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { ClipboardCheck, Plus, Edit } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { Assessment, AssessmentFilters } from '@/types/School/Assessments/assessment';

const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();

/**
 * Backend submitSchoolAssessment() hanya menerima pembimbing sekolah (relasi schoolSupervisor).
 */
const canCreate = computed(() => authStore.hasPermission('sidang-assessments:create') && authStore.isSchoolSupervisor);
const canUpdate = computed(() => canCreate.value && authStore.hasPermission('sidang-assessments:update'));
const pageIndex = ref(1);

const filters = ref<AssessmentFilters>({
  page: 1,
  per_page: 10,
  search: '',
  internship_period_id: undefined
});
const debouncedSearch = useDebounce(computed(() => filters.value.search ?? ''), 400);
watch(debouncedSearch, () => resetPage());
const academicYearId = ref<number | undefined>(undefined);

const queryFilters = computed(() => {
  const f: AssessmentFilters = { page: filters.value.page || 1, per_page: filters.value.per_page || 10 };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filters.value.internship_period_id) f.internship_period_id = filters.value.internship_period_id;
  return f;
});

const { data, isLoading } = useAssessmentsQuery(queryFilters);
const { data: filterOptions } = usePlacementFilterOptionsQuery();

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

const handleEdit = (id: number) => {
  router.push({ name: 'school.assessments.edit', params: { id } });
};

const columns = computed<ColumnDef<Assessment>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolReports.shared.no')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * (filters.value.per_page || 10) + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    id: 'placement',
    header: t('schoolReports.assessments.columns.studentPlacement'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.internship_placement?.student?.full_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.internship_placement?.student?.student_number || '-')
    ])
  },
  {
    id: 'template',
    header: t('schoolReports.assessments.columns.template'),
    cell: ({ row }) => h('span', { class: 'text-sm' }, row.original.school_assessment_template?.name || '-')
  },
  {
    id: 'total_score',
    header: t('schoolReports.assessments.columns.finalScore'),
    cell: ({ row }) => {
      const score = row.original.total_score;
      return h(Badge, { variant: getScoreVariant(score) }, () => (score === null ? '-' : score.toFixed(2)));
    }
  },
  {
    accessorKey: 'notes',
    header: t('schoolReports.assessments.columns.notes'),
    cell: ({ row }) => h('span', { class: 'text-sm line-clamp-2' }, row.original.notes || '-')
  },
  {
    id: 'submitted_at',
    header: t('schoolReports.assessments.columns.submitted'),
    cell: ({ row }) => h('span', { class: 'text-sm' }, formatDate(row.original.created_at))
  },
  {
    id: 'updated_at',
    header: t('schoolReports.assessments.columns.updated'),
    cell: ({ row }) => h('span', { class: 'text-sm' }, formatDate(row.original.updated_at))
  },
  {
    id: 'actions',
    header: t('schoolReports.shared.actions'),
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('schoolReports.assessments.editScore'),
          onClick: () => handleEdit(row.original.id)
        }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' }))
      ]);
    }
  }
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolReports.assessments.title')"
      :subtitle="t('schoolReports.assessments.subtitle')"
      :icon="ClipboardCheck"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'school.assessments.create' })">
          <Plus class="w-4 h-4 " /> {{ t('schoolReports.assessments.create') }}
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
            :placeholder="t('schoolReports.assessments.searchPlaceholder')"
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
      :per-page="filters.per_page || 10"
      :can-previous-page="pageIndex > 1"
      :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
      @update:page-index="handlePageChange"
      @update:per-page="handlePerPageChange"
    />
  </div>
</template>
