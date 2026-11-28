<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { toast } from '@/lib/toast';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatScore, getPlacementStatusLabel } from '@/lib/display';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/shared/AcademicPeriodFilter.vue';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import PlacementOptionSelect from '@/components/ui/async-select/PlacementOptionSelect.vue';
import StudentOptionSelect from '@/components/ui/async-select/StudentOptionSelect.vue';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { useCompanyDetailQuery } from '@/hooks/School/Companies/company.queries';
import { PLACEMENT_STATUS_OPTIONS } from '@/types/School/Placements/placement';
import type { PlacementStatus } from '@/types/School/Placements/placement';
import { useSchoolClassesQuery } from '@/hooks/School/Classes/schoolClass.queries';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import {
  useAssessmentReportQuery,
  useAssessmentPredicateOptionsQuery,
} from '@/hooks/School/Reports/Assessments/assessmentReport.queries';
import { useExportAssessmentReportMutation, useExportStudentSummaryMutation } from '@/hooks/School/Reports/Assessments/assessmentReport.mutations';
import ExportFormatMenu from '@/components/shared/ExportFormatMenu.vue';
import { ClipboardCheck, Download, Eye } from '@lucide/vue';
import type { ReportExportFormat } from '@/types/api';
import { useAuthStore } from '@/lib/stores/auth';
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
const router = useRouter();

const canRead = computed(() => authStore.hasPermission('school-assessments:read'));
const canExport = computed(() => authStore.hasPermission('school-assessments:export'));
const canReadGradeRules = computed(() => authStore.hasPermission('grade-rules:read'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();

const filters = ref<AssessmentReportFilters>({
  search: '',
  class_id: undefined,
  major_id: undefined,
  internship_period_id: undefined,
  company_id: undefined,
  school_supervisor_id: undefined,
  company_branch_id: undefined,
  student_id: undefined,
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

const debouncedMinScore = useDebounce(minScoreInput, 400);
const debouncedMaxScore = useDebounce(maxScoreInput, 400);
const debouncedPredicate = useDebounce(computed(() => filters.value.predicate ?? ''), 400);
const minScore = computed(() => parseScore(debouncedMinScore.value));
const maxScore = computed(() => parseScore(debouncedMaxScore.value));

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

watch(scoreError, (message) => {
  if (message) toast.error(message);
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
  if (v.company_branch_id) f.company_branch_id = v.company_branch_id;
  if (v.student_id) f.student_id = v.student_id;
  if (v.status) f.status = v.status;
  if (v.evaluation_status) f.evaluation_status = v.evaluation_status;
  if (debouncedPredicate.value.trim()) f.predicate = debouncedPredicate.value.trim();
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
const items = computed<AssessmentReportItem[]>(() => data.value?.data?.data ?? []);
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
const companyIdRef = computed(() => filters.value.company_id ?? 0);
const { data: companyDetail, isFetching: isFetchingBranches } = authStore.hasPermission('companies:read')
  ? useCompanyDetailQuery(companyIdRef)
  : { data: ref(undefined), isFetching: ref(false) };
const branchOptions = computed(() => (companyDetail.value?.data?.branches ?? []).map((b) => ({ value: b.id, label: b.name })));
const branchSearch = ref('');
const visibleBranchOptions = computed(() => {
  const keyword = branchSearch.value.trim().toLowerCase();
  return keyword ? branchOptions.value.filter((o) => o.label.toLowerCase().includes(keyword)) : branchOptions.value;
});

const handleCompanyChange = () => {
  filters.value.company_branch_id = undefined;
  resetPage();
};
const { mutate: exportStudentSummary, isPending: isExportingSummary } = useExportStudentSummaryMutation();
const { mutate: exportReport, isPending: isExporting } = useExportAssessmentReportMutation();

const handleExport = (format: ReportExportFormat) => {
  exportReport({ ...activeFilters.value, format });
};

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
    company_branch_id: undefined,
    student_id: undefined,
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
  router.push({ name: 'school.reports.assessments.detail', params: { id: row.id } });
};

const labelOrRaw = (key: string, raw: string): string => (te(key) ? t(key) : raw);

const evaluationStatusLabel = (status: AssessmentEvaluationStatus): string =>
  labelOrRaw(`schoolReports.reports.assessments.evaluationStatusLabels.${status}`, status);

const sortLabel = (sort: AssessmentReportSortBy): string =>
  labelOrRaw(`schoolReports.reports.assessments.sortLabels.${sort}`, sort);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolReports.reports.assessments.title')"
      :subtitle="t('schoolReports.reports.assessments.subtitle')"
      :icon="ClipboardCheck"
    >
      <template #action>
        <ExportFormatMenu v-if="canExport" :label="t('schoolReports.shared.export')" :loading="isExporting" :disabled="!!scoreError" @select="handleExport" />
      </template>
    </PageHeader>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <AcademicPeriodFilter
            :academic-years="filterOptions?.data?.academic_years || []"
            :periods="filterOptions?.data?.internship_periods || []"
            v-model:academic-year-id="academicYearId"
            v-model:period-id="filters.internship_period_id"
            @update:period-id="resetPage"
          />

          <Input
            v-model="filters.search"
            :placeholder="t('schoolReports.shared.searchStudentNis')"
            @update:model-value="resetPage"
          />

          <StudentOptionSelect v-model="filters.student_id" :placeholder="t('schoolReports.shared.student')" @update:model-value="resetPage" />

          <AsyncSelect
            v-if="canReadClasses"
            v-model:search="majorSearch"
            :model-value="filters.major_id ?? null"
            :options="majorOptions"
            :loading="isFetchingMajors"
            :placeholder="t('schoolReports.shared.major')"
            clearable
            @update:model-value="(v) => { filters.major_id = v === null ? undefined : Number(v); filters.class_id = undefined; resetPage(); }"
          />

          <AsyncSelect
            v-if="canReadClasses"
            v-model:search="classSearch"
            :model-value="filters.class_id ?? null"
            :options="classOptions"
            :loading="isFetchingClasses"
            :placeholder="t('schoolReports.shared.class')"
            clearable
            @update:model-value="(v) => { filters.class_id = v === null ? undefined : Number(v); resetPage(); }"
          />

          <PlacementOptionSelect
            v-model="filters.school_supervisor_id"
            kind="supervisor"
            :placeholder="t('schoolReports.shared.supervisor')"
            @update:model-value="resetPage"
          />

          <PlacementOptionSelect
            v-model="filters.company_id"
            kind="company"
            :placeholder="t('schoolReports.shared.company')"
            @update:model-value="handleCompanyChange"
          />

          <AsyncSelect
            v-if="filters.company_id"
            v-model:search="branchSearch"
            :model-value="filters.company_branch_id ?? null"
            :options="visibleBranchOptions"
            :loading="isFetchingBranches"
            :placeholder="t('schoolReports.shared.branch')"
            clearable
            @update:model-value="(v) => { filters.company_branch_id = v === null ? undefined : Number(v); resetPage(); }"
          />

          <Select
            :model-value="filters.status ?? 'all'"
            @update:model-value="(v) => { filters.status = v === 'all' ? undefined : (v as PlacementStatus); resetPage(); }"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolPlacement.placements.index.statusPlaceholder')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPlacement.placements.index.allStatuses') }}</SelectItem>
              <SelectItem v-for="st in PLACEMENT_STATUS_OPTIONS" :key="st" :value="st">{{ getPlacementStatusLabel(st) }}</SelectItem>
            </SelectContent>
          </Select>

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

          <Input
            v-model="minScoreInput"
            type="number"
            min="0"
            max="100"
            :placeholder="t('schoolReports.reports.assessments.minScore')"
            @update:model-value="resetPage"
          />

          <Input
            v-model="maxScoreInput"
            type="number"
            min="0"
            max="100"
            :placeholder="t('schoolReports.reports.assessments.maxScore')"
            @update:model-value="resetPage"
          />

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
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('schoolReports.shared.no') }}</TableHead>
              <TableHead>{{ t('schoolReports.shared.student') }}</TableHead>
              <TableHead>{{ t('schoolReports.shared.classMajor') }}</TableHead>
              <TableHead>{{ t('schoolReports.shared.placement') }}</TableHead>
              <TableHead class="text-right">{{ t('schoolReports.reports.assessments.schoolScore') }}</TableHead>
              <TableHead class="text-right">{{ t('schoolReports.reports.assessments.companyScore') }}</TableHead>
              <TableHead class="text-right">{{ t('schoolReports.reports.assessments.finalScore') }}</TableHead>
              <TableHead>{{ t('schoolReports.reports.assessments.predicate') }}</TableHead>
              <TableHead>{{ t('schoolReports.reports.assessments.evaluationStatus') }}</TableHead>
              <TableHead>{{ t('schoolReports.shared.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id ?? row.student?.id ?? idx">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="font-bold text-navy-internity">{{ row.student?.name || '-' }}</span>
                    <span class="text-xs text-slate-500">{{ row.student?.nis || '-' }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="text-sm font-semibold text-navy-internity">{{ row.student?.class || '-' }}</span>
                    <span class="text-xs text-slate-500">{{ row.student?.major || '-' }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="text-sm font-semibold text-navy-internity">{{ row.company?.name || t('schoolReports.reports.assessments.schoolPlacement') }}</span>
                    <span class="text-xs text-slate-500">
                      {{ row.company
                        ? (row.company_branch?.name
                          ? t('schoolReports.reports.assessments.branch', { name: row.company_branch.name })
                          : t('schoolReports.reports.assessments.industry'))
                        : t('schoolReports.reports.assessments.noPartner') }}
                    </span>
                  </div>
                </TableCell>
                <TableCell class="text-right">{{ formatScore(row.school_score) }}</TableCell>
                <TableCell class="text-right">{{ formatScore(row.company_score) }}</TableCell>
                <TableCell class="text-right font-bold text-navy-internity">{{ formatScore(row.final_score) }}</TableCell>
                <TableCell>
                  <Badge v-if="row.predicate" variant="teal">{{ row.predicate }}</Badge>
                  <span v-else class="text-slate-400">-</span>
                </TableCell>
                <TableCell>
                  <Badge
                    v-if="row.evaluation_status"
                    :variant="ASSESSMENT_EVALUATION_VARIANTS[row.evaluation_status ?? 'ungraded'] ?? 'outline'"
                  >
                    {{ evaluationStatusLabel(row.evaluation_status) }}
                  </Badge>
                  <span v-else class="text-slate-400">-</span>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      v-if="canRead"
                      variant="outline"
                      size="icon"
                      :title="t('schoolReports.reports.assessments.detailTitle')"
                      @click="openDetail(row)"
                    >
                      <Eye class="w-4 h-4 text-slate-600" />
                    </Button>
                    <Button
                      v-if="canRead && row.student"
                      variant="outline"
                      size="icon"
                      :title="t('schoolReports.reports.assessments.downloadSummary')"
                      :disabled="isExportingSummary"
                      @click="exportStudentSummary(row.student.id)"
                    >
                      <Download class="w-4 h-4 text-slate-600" />
                    </Button>
                  </div>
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
