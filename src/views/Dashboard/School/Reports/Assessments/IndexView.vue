<script setup lang="ts">
import { h, ref, computed } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { intlLocale } from '@/lib/locale';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
import { ClipboardCheck, Download, Eye, FileText } from 'lucide-vue-next';
import { useAuthStore } from '@/stores/auth';
import type { ColumnDef } from '@tanstack/vue-table';
import { PLACEMENT_STATUS_OPTIONS } from '@/types/School/Placements/placement';
import type { PlacementStatus } from '@/types/School/Placements/placement';
import {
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
const canReadClasses = computed(() => authStore.hasPermission('classes:read'));

const pageIndex = ref(1);
const showExportDialog = ref(false);
const detailRow = ref<AssessmentReportItem | null>(null);
const showDetailDialog = ref(false);

const filters = ref<AssessmentReportFilters>({
  page: 1,
  per_page: 10,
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
    page: filters.value.page || 1,
    per_page: filters.value.per_page || 10,
  };
});

const { data, isLoading } = useAssessmentReportQuery(queryFilters);
const { data: filterOptions } = usePlacementFilterOptionsQuery();
const classQueryParams = ref<Record<string, string | number>>({ per_page: 100 });
const { data: classesData } = useSchoolClassesQuery(classQueryParams, canReadClasses);
const { data: majorsData } = useSchoolMajorsListQuery(canReadClasses);
const { data: gradeRulesData } = useAssessmentPredicateOptionsQuery(canReadGradeRules);
const { mutate: exportStudentSummary, isPending: isExportingSummary } = useExportStudentSummaryMutation();

const classOptions = computed(() => {
  const classes = classesData.value?.data?.data || [];
  return filters.value.major_id ? classes.filter((c) => c.major?.id === filters.value.major_id) : classes;
});

const predicateOptions = computed(() => {
  const rules = gradeRulesData.value?.data || [];
  return Array.from(new Set(rules.map((r) => r.predicate)));
});

const hasActiveFilters = computed(
  () =>
    Object.keys(activeFilters.value).some((k) => k !== 'sort_by') ||
    academicYearId.value !== undefined ||
    minScoreInput.value !== '' ||
    maxScoreInput.value !== '' ||
    filters.value.sort_by !== 'latest',
);

const resetPage = () => {
  filters.value.page = 1;
  pageIndex.value = 1;
};

const handleResetFilters = () => {
  filters.value = {
    page: 1,
    per_page: filters.value.per_page || 10,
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

const getEvaluationVariant = (status: AssessmentEvaluationStatus | null): BadgeVariants['variant'] => {
  switch (status) {
    case 'completed': return 'success';
    case 'pending_school': return 'warning';
    case 'pending_company': return 'navyOutline';
    case 'ungraded':
    default: return 'secondary';
  }
};

const columns = computed<ColumnDef<AssessmentReportItem>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolReports.shared.no')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * (filters.value.per_page || 10) + row.index + 1;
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
        h('span', { class: 'text-sm font-semibold text-navy-internity' }, company?.name || t('schoolReports.reports.assessments.entrepreneurshipSchool')),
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
      ? h(Badge, { variant: getEvaluationVariant(row.original.evaluation_status) }, () =>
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
      }, () => h(Eye, { class: 'w-4 h-4 text-teal-600' })),
      canRead.value && row.original.student && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: t('schoolReports.reports.assessments.downloadSummary'),
        disabled: isExportingSummary.value,
        onClick: () => exportStudentSummary(row.original.student?.id as number),
      }, () => h(FileText, { class: 'w-4 h-4 text-navy-internity' })),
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
        <Button v-if="canExport" variant="navy" :disabled="!!scoreError" @click="showExportDialog = true">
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

        <div class="w-full">
          <Select
            :model-value="filters.major_id ? String(filters.major_id) : 'all'"
            @update:model-value="(v) => { filters.major_id = v === 'all' ? undefined : Number(v); filters.class_id = undefined; resetPage(); }"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolReports.shared.major')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolReports.shared.allMajors') }}</SelectItem>
              <SelectItem v-for="mj in majorsData?.data?.data || []" :key="mj.id" :value="String(mj.id)">
                {{ mj.name }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="w-full">
          <Select
            :model-value="filters.class_id ? String(filters.class_id) : 'all'"
            @update:model-value="(v) => { filters.class_id = v === 'all' ? undefined : Number(v); resetPage(); }"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolReports.shared.class')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolReports.shared.allClasses') }}</SelectItem>
              <SelectItem v-for="cls in classOptions" :key="cls.id" :value="String(cls.id)">
                {{ cls.name }}
              </SelectItem>
            </SelectContent>
          </Select>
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
      :per-page="filters.per_page || 10"
      :can-previous-page="pageIndex > 1"
      :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
      @update:page-index="handlePageChange"
      @update:per-page="handlePerPageChange"
    />

    <AssessmentDetailDialog v-model:open="showDetailDialog" :row="detailRow" />
    <ExportAssessmentDialog v-model:open="showExportDialog" :filters="activeFilters" />
  </div>
</template>
