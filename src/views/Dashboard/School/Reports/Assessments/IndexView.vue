<script setup lang="ts">
import { h, ref, computed } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { intlLocale } from '@/lib/locale';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { useSchoolClassesQuery } from '@/hooks/School/Classes/schoolClass.queries';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import {
  useAssessmentReportQuery,
  useAssessmentPredicateOptionsQuery,
} from '@/hooks/School/Reports/Assessments/assessmentReport.queries';
import { useExportStudentSummaryMutation } from '@/hooks/School/Reports/Assessments/assessmentReport.mutations';
import AssessmentDetailDialog from './_components/AssessmentDetailDialog.vue';
import ExportAssessmentDialog from './_components/ExportAssessmentDialog.vue';
import { ClipboardCheck, Download, Eye } from 'lucide-vue-next';
import { useAuthStore } from '@/stores/auth';
import type { ColumnDef } from '@tanstack/vue-table';
import { PLACEMENT_STATUS_OPTIONS } from '@/types/School/Placements/placement';
import type { PlacementStatus } from '@/types/School/Placements/placement';
import type { MajorFilters } from '@/types/School/Majors/major';
import {
  ASSESSMENT_EVALUATION_VARIANTS,
  EVALUATION_STATUS_OPTIONS,
  ASSESSMENT_SORT_OPTIONS,
} from '@/types/School/Reports/Assessments/assessmentReport';
import type {
  AssessmentReportFilters,
  AssessmentExportParams,
  AssessmentReportItem,
  AssessmentEvaluationStatus,
  AssessmentReportSortBy,
} from '@/types/School/Reports/Assessments/assessmentReport';

const { t, te } = useI18n();
const authStore = useAuthStore();

const canRead = computed(() => authStore.hasPermission('sidang-assessments:read'));
const canExport = computed(() => authStore.hasPermission('sidang-assessments:export'));
const canReadGradeRules = computed(() => authStore.hasPermission('grade-rules:read'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const showExportDialog = ref(false);
const detailRow = ref<AssessmentReportItem | null>(null);
const showDetailDialog = ref(false);

const filters = ref<AssessmentReportFilters>({
  search: '',
  class_id: undefined,
  major_id: undefined,
  internship_period_id: undefined,
  company_id: undefined,
  school_supervisor_id: undefined,
  status: undefined,
  evaluation_status: undefined,
  predicate: undefined,
  sort_by: 'latest',
});
const academicYearId = ref<number | undefined>(undefined);
const minScoreInput = ref('');
const maxScoreInput = ref('');

const parseScore = (value: string): number | undefined => {
  if (value.trim() === '') return undefined;
  const num = Number(value);
  return Number.isFinite(num) ? num : undefined;
};

const minScore = computed(() => parseScore(minScoreInput.value));
const maxScore = computed(() => parseScore(maxScoreInput.value));

const scoreError = computed(() => {
  const min = minScore.value;
  const max = maxScore.value;
  if ((min !== undefined && (min < 0 || min > 100)) || (max !== undefined && (max < 0 || max > 100))) {
    return t('schoolReports.reports.assessments.scoreRange');
  }
  if (min !== undefined && max !== undefined && min > max) {
    return t('schoolReports.reports.assessments.scoreMinMax');
  }
  return null;
});

const activeFilters = computed<AssessmentExportParams>(() => {
  const f: AssessmentExportParams = {};
  const v = filters.value;
  if (v.search?.trim()) f.search = v.search.trim();
  if (v.class_id) f.class_id = v.class_id;
  if (v.major_id) f.major_id = v.major_id;
  if (v.internship_period_id) f.internship_period_id = v.internship_period_id;
  if (v.company_id) f.company_id = v.company_id;
  if (v.school_supervisor_id) f.school_supervisor_id = v.school_supervisor_id;
  if (v.status) f.status = v.status;
  if (v.evaluation_status) f.evaluation_status = v.evaluation_status;
  if (v.predicate?.trim()) f.predicate = v.predicate.trim();
  if (v.sort_by) f.sort_by = v.sort_by;
  if (!scoreError.value) {
    if (minScore.value !== undefined) f.min_score = minScore.value;
    if (maxScore.value !== undefined) f.max_score = maxScore.value;
  }
  return f;
});

const debouncedSearch = useDebounce(computed(() => filters.value.search ?? ''), 400);

const queryFilters = computed<AssessmentReportFilters>(() => {
  const { search: _search, ...rest } = activeFilters.value;
  return {
    ...rest,
    ...(debouncedSearch.value.trim() ? { search: debouncedSearch.value.trim() } : {}),
    page: pageIndex.value,
    per_page: perPage.value,
  };
});

const { data, isLoading } = useAssessmentReportQuery(queryFilters);
const { data: filterOptions } = authStore.hasPermission('placements:read') ? usePlacementFilterOptionsQuery() : { data: ref(undefined) };
const classSearch = ref('');
const classQueryParams = computed<Record<string, string | number>>(() => {
  const f: Record<string, string | number> = { per_page: 20 };
  if (filters.value.major_id) f.major_id = filters.value.major_id;
  if (classSearch.value) f.search = classSearch.value;
  return f;
});
const canReadClasses = computed(() => authStore.hasPermission('classes:read'));
const { data: classesData, isFetching: isFetchingClasses } = canReadClasses.value ? useSchoolClassesQuery(classQueryParams) : { data: ref(undefined), isFetching: ref(false) };
const majorSearch = ref('');
const majorFilters = computed<MajorFilters>(() => ({ per_page: 20, search: majorSearch.value || undefined }));
const { data: majorsData, isFetching: isFetchingMajors } = canReadClasses.value ? useSchoolMajorsListQuery(undefined, majorFilters) : { data: ref(undefined), isFetching: ref(false) };
const majorOptions = computed(() => (majorsData.value?.data?.data ?? []).map((m) => ({ value: m.id, label: m.name })));
const { data: gradeRulesData } = canReadGradeRules.value ? useAssessmentPredicateOptionsQuery() : { data: ref(undefined) };
const { mutate: exportStudentSummary, isPending: isExportingSummary } = useExportStudentSummaryMutation();

const classOptions = computed(() => (classesData.value?.data?.data ?? []).map((c) => ({ value: c.id, label: c.name })));

const predicateOptions = computed(() => {
  const rules = gradeRulesData.value?.data || [];
  return Array.from(new Set(rules.map((r) => r.predicate)));
});

const hasActiveFilters = computed(
  () =>
    Object.keys(activeFilters.value).some((k) => k !== 'sort_by' && k !== 'internship_period_id') ||
    minScoreInput.value !== '' ||
    maxScoreInput.value !== '' ||
    filters.value.sort_by !== 'latest',
);

const handleResetFilters = () => {
  filters.value = {
    search: '',
    class_id: undefined,
    major_id: undefined,
    internship_period_id: undefined,
    company_id: undefined,
    school_supervisor_id: undefined,
    status: undefined,
    evaluation_status: undefined,
    predicate: undefined,
    sort_by: 'latest',
  };
  academicYearId.value = undefined;
  minScoreInput.value = '';
  maxScoreInput.value = '';
  resetPage();
};

const openDetail = (row: AssessmentReportItem) => {
  detailRow.value = row;
  showDetailDialog.value = true;
};

const formatScore = (value: number | null) =>
  value === null ? '-' : value.toLocaleString(intlLocale(), { maximumFractionDigits: 2 });

const labelOrRaw = (key: string, raw: string): string => (te(key) ? t(key) : raw);

const placementStatusLabel = (status: PlacementStatus): string =>
  labelOrRaw(`schoolReports.reports.assessments.placementStatusLabels.${status}`, status);

const evaluationStatusLabel = (status: AssessmentEvaluationStatus): string =>
  labelOrRaw(`schoolReports.reports.assessments.evaluationStatusLabels.${status}`, status);

const sortLabel = (sort: AssessmentReportSortBy): string =>
  labelOrRaw(`schoolReports.reports.assessments.sortLabels.${sort}`, sort);


const columns = computed<ColumnDef<AssessmentReportItem>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolReports.shared.no')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * perPage.value + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    id: 'student',
    header: t('schoolReports.shared.student'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.student?.name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.student?.nis || '-'),
    ]),
  },
  {
    id: 'class',
    header: t('schoolReports.shared.classMajor'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'text-sm font-semibold text-navy-internity' }, row.original.student?.class || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.student?.major || '-'),
    ]),
  },
  {
    id: 'placement',
    header: t('schoolReports.shared.placement'),
    cell: ({ row }) => {
      const company = row.original.company;
      return h('div', { class: 'flex flex-col' }, [
        h('span', { class: 'text-sm font-semibold text-navy-internity' }, company?.name || t('schoolReports.reports.assessments.schoolPlacement')),
        h(
          'span',
          { class: 'text-xs text-slate-500' },
          company
            ? (row.original.company_branch?.name
              ? t('schoolReports.reports.assessments.branch', { name: row.original.company_branch.name })
              : t('schoolReports.reports.assessments.industry'))
            : t('schoolReports.reports.assessments.noPartner'),
        ),
      ]);
    },
  },
  {
    id: 'school_score',
    header: () => h('div', { class: 'text-right' }, t('schoolReports.reports.assessments.schoolScore')),
    cell: ({ row }) => h('div', { class: 'text-right' }, formatScore(row.original.school_score)),
  },
  {
    id: 'company_score',
    header: () => h('div', { class: 'text-right' }, t('schoolReports.reports.assessments.companyScore')),
    cell: ({ row }) => h('div', { class: 'text-right' }, formatScore(row.original.company_score)),
  },
  {
    id: 'final_score',
    header: () => h('div', { class: 'text-right' }, t('schoolReports.reports.assessments.finalScore')),
    cell: ({ row }) => h('div', { class: 'text-right font-bold text-navy-internity' }, formatScore(row.original.final_score)),
  },
  {
    id: 'predicate',
    header: t('schoolReports.reports.assessments.predicate'),
    cell: ({ row }) => row.original.predicate
      ? h(Badge, { variant: 'teal' }, () => row.original.predicate)
      : h('span', { class: 'text-slate-400' }, '-'),
  },
  {
    id: 'evaluation_status',
    header: t('schoolReports.reports.assessments.evaluationStatus'),
    cell: ({ row }) => row.original.evaluation_status
      ? h(Badge, { variant: ASSESSMENT_EVALUATION_VARIANTS[row.original.evaluation_status ?? 'ungraded'] ?? 'secondary' }, () =>
          evaluationStatusLabel(row.original.evaluation_status as AssessmentEvaluationStatus))
      : h('span', { class: 'text-slate-400' }, '-'),
  },
  {
    id: 'actions',
    header: t('schoolReports.shared.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      canRead.value && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: t('schoolReports.reports.assessments.detailTitle'),
        onClick: () => openDetail(row.original),
      }, () => h(Eye, { class: 'w-4 h-4' })),
      canRead.value && row.original.student && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: t('schoolReports.reports.assessments.downloadSummary'),
        disabled: isExportingSummary.value,
        onClick: () => exportStudentSummary(row.original.student?.id as number),
      }, () => h(Download, { class: 'w-4 h-4 text-slate-600' })),
    ]),
  },
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolReports.reports.assessments.title')"
      :subtitle="t('schoolReports.reports.assessments.subtitle')"
      :icon="ClipboardCheck"
    >
      <template #action>
        <Button v-if="canExport" variant="teal" :disabled="!!scoreError" @click="showExportDialog = true">
          <Download class="w-4 h-4 " /> {{ t('schoolReports.shared.export') }}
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

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
        <div class="w-full">
          <Input
            v-model="filters.search"
            :placeholder="t('schoolReports.shared.searchStudentNis')"
            class="w-full"
            @update:model-value="resetPage"
          />
        </div>

        <div v-if="canReadClasses" class="w-full">
          <AsyncSelect
            v-model:search="majorSearch"
            :model-value="filters.major_id ?? null"
            :options="majorOptions"
            :loading="isFetchingMajors"
            :placeholder="t('schoolReports.shared.major')"
            clearable
            @update:model-value="(v) => { filters.major_id = v === null ? undefined : Number(v); filters.class_id = undefined; resetPage(); }"
          />
        </div>

        <div v-if="canReadClasses" class="w-full">
          <AsyncSelect
            v-model:search="classSearch"
            :model-value="filters.class_id ?? null"
            :options="classOptions"
            :loading="isFetchingClasses"
            :placeholder="t('schoolReports.shared.class')"
            clearable
            @update:model-value="(v) => { filters.class_id = v === null ? undefined : Number(v); resetPage(); }"
          />
        </div>

        <div class="w-full">
          <Select
            :model-value="filters.company_id ? String(filters.company_id) : 'all'"
            @update:model-value="(v) => { filters.company_id = v === 'all' ? undefined : Number(v); resetPage(); }"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolReports.shared.company')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolReports.shared.allCompanies') }}</SelectItem>
              <SelectItem v-for="cmp in filterOptions?.data?.companies || []" :key="cmp.id" :value="String(cmp.id)">
                {{ cmp.name }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="w-full">
          <Select
            :model-value="filters.school_supervisor_id ? String(filters.school_supervisor_id) : 'all'"
            @update:model-value="(v) => { filters.school_supervisor_id = v === 'all' ? undefined : Number(v); resetPage(); }"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolReports.shared.supervisor')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolReports.shared.allSupervisors') }}</SelectItem>
              <SelectItem v-for="sv in filterOptions?.data?.supervisors || []" :key="sv.id" :value="String(sv.id)">
                {{ sv.name }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="w-full">
          <Select
            :model-value="filters.status ?? 'all'"
            @update:model-value="(v) => { filters.status = v === 'all' ? undefined : (v as PlacementStatus); resetPage(); }"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolReports.reports.assessments.placementStatus')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolReports.reports.assessments.allPlacementStatus') }}</SelectItem>
              <SelectItem v-for="st in PLACEMENT_STATUS_OPTIONS" :key="st" :value="st">
                {{ placementStatusLabel(st) }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="w-full md:col-span-2">
          <Select
            :model-value="filters.evaluation_status ?? 'all'"
            @update:model-value="(v) => { filters.evaluation_status = v === 'all' ? undefined : (v as AssessmentEvaluationStatus); resetPage(); }"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolReports.reports.assessments.evaluationStatus')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolReports.reports.assessments.allEvaluationStatus') }}</SelectItem>
              <SelectItem v-for="ev in EVALUATION_STATUS_OPTIONS" :key="ev" :value="ev">
                {{ evaluationStatusLabel(ev) }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="w-full">
          <Input
            v-model="minScoreInput"
            type="number"
            min="0"
            max="100"
            :placeholder="t('schoolReports.reports.assessments.minScore')"
            @update:model-value="resetPage"
          />
        </div>

        <div class="w-full">
          <Input
            v-model="maxScoreInput"
            type="number"
            min="0"
            max="100"
            :placeholder="t('schoolReports.reports.assessments.maxScore')"
            @update:model-value="resetPage"
          />
        </div>

        <div class="w-full">
          <Select
            v-if="canReadGradeRules"
            :model-value="filters.predicate ?? 'all'"
            @update:model-value="(v) => { filters.predicate = v === 'all' ? undefined : String(v); resetPage(); }"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolReports.reports.assessments.predicate')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolReports.reports.assessments.allPredicates') }}</SelectItem>
              <SelectItem v-for="pr in predicateOptions" :key="pr" :value="pr">{{ pr }}</SelectItem>
            </SelectContent>
          </Select>
          <Input
            v-else
            v-model="filters.predicate"
            maxlength="10"
            :placeholder="t('schoolReports.reports.assessments.predicate')"
            @update:model-value="resetPage"
          />
        </div>

        <div class="w-full">
          <Select
            :model-value="filters.sort_by ?? 'latest'"
            @update:model-value="(v) => { filters.sort_by = v as AssessmentReportSortBy; resetPage(); }"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolReports.reports.assessments.sortBy')" /></SelectTrigger>
            <SelectContent>
              <SelectItem v-for="so in ASSESSMENT_SORT_OPTIONS" :key="so" :value="so">
                {{ sortLabel(so) }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <p v-if="scoreError" class="text-sm text-red-600">{{ scoreError }}</p>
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

    <AssessmentDetailDialog v-model:open="showDetailDialog" :row="detailRow" />
    <ExportAssessmentDialog v-model:open="showExportDialog" :filters="activeFilters" />
  </div>
</template>
