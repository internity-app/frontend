<script setup lang="ts">
import { ref, computed } from 'vue';
import { useDebounce } from '@vueuse/core';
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
import { useCompanyDetailQuery } from '@/hooks/School/Companies/company.queries';
import { PLACEMENT_STATUS_OPTIONS } from '@/types/School/Placements/placement';
import type { PlacementStatus } from '@/types/School/Placements/placement';
import {
  useAssessmentReportQuery,
  useAssessmentReportFilterOptionsQuery,
} from '@/hooks/School/Reports/Assessments/assessmentReport.queries';
import { useExportAssessmentReportMutation, useExportStudentSummaryMutation } from '@/hooks/School/Reports/Assessments/assessmentReport.mutations';
import ExportFormatMenu from '@/components/shared/ExportFormatMenu.vue';
import { ArrowDown, ArrowUp, ArrowUpDown, ClipboardCheck, Download, Eye } from '@lucide/vue';
import type { ReportExportFormat } from '@/types/api';
import { useAuthStore } from '@/lib/stores/auth';
import {
  ASSESSMENT_EVALUATION_VARIANTS,
  EVALUATION_STATUS_OPTIONS,
} from '@/types/School/Reports/Assessments/assessmentReport';
import type {
  AssessmentReportFilters,
  AssessmentReportFilterOptionsParams,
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
const canReadCompanies = computed(() => authStore.hasPermission('companies:read'));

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
const debouncedPredicate = useDebounce(computed(() => filters.value.predicate ?? ''), 400);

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

const optionParams = computed<AssessmentReportFilterOptionsParams>(() => ({
  ...(filters.value.major_id ? { major_id: filters.value.major_id } : {}),
}));

const { data, isLoading } = useAssessmentReportQuery(queryFilters);
const items = computed<AssessmentReportItem[]>(() => data.value?.data?.data ?? []);
const { data: reportOptions } = canRead.value ? useAssessmentReportFilterOptionsQuery(optionParams) : { data: ref(undefined) };
const academicYears = computed(() => reportOptions.value?.data?.academic_years ?? []);
const periods = computed(() => reportOptions.value?.data?.internship_periods ?? []);
const majors = computed(() => reportOptions.value?.data?.majors ?? []);
const classes = computed(() => reportOptions.value?.data?.classes ?? []);
const predicateOptions = computed(() => reportOptions.value?.data?.predicates ?? []);
const companyIdRef = computed(() => filters.value.company_id ?? 0);
const { data: companyDetail, isFetching: isFetchingBranches } = canReadCompanies.value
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

const handleMajorChange = (value: unknown) => {
  filters.value.major_id = value === 'all' ? undefined : Number(value);
  filters.value.class_id = undefined;
  resetPage();
};

const hasActiveFilters = computed(
  () =>
    Object.keys(activeFilters.value).some((k) => k !== 'sort_by' && k !== 'internship_period_id') ||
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
  resetPage();
};

const openDetail = (row: AssessmentReportItem) => {
  router.push({ name: 'school.reports.assessments.detail', params: { id: row.id } });
};

const labelOrRaw = (key: string, raw: string): string => (te(key) ? t(key) : raw);

const evaluationStatusLabel = (status: AssessmentEvaluationStatus): string =>
  labelOrRaw(`schoolReports.reports.assessments.evaluationStatusLabels.${status}`, status);

const toggleSort = (primary: AssessmentReportSortBy, secondary: AssessmentReportSortBy) => {
  filters.value.sort_by = filters.value.sort_by === primary ? secondary : primary;
  resetPage();
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolReports.reports.assessments.title')"
      :subtitle="t('schoolReports.reports.assessments.subtitle')"
      :icon="ClipboardCheck"
    >
      <template #action>
        <ExportFormatMenu v-if="canExport" :label="t('schoolReports.shared.export')" :loading="isExporting" @select="handleExport" />
      </template>
    </PageHeader>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <AcademicPeriodFilter
            :academic-years="academicYears"
            :periods="periods"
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

          <Select
            v-if="majors.length"
            :model-value="filters.major_id ? String(filters.major_id) : 'all'"
            @update:model-value="handleMajorChange"
          >
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolReports.shared.major')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolReports.shared.allMajors') }}</SelectItem>
              <SelectItem v-for="mj in majors" :key="mj.id" :value="String(mj.id)">{{ mj.name }}</SelectItem>
            </SelectContent>
          </Select>

          <Select
            v-if="classes.length"
            :model-value="filters.class_id ? String(filters.class_id) : 'all'"
            @update:model-value="(v) => { filters.class_id = v === 'all' ? undefined : Number(v); resetPage(); }"
          >
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolReports.shared.class')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolReports.shared.allClasses') }}</SelectItem>
              <SelectItem v-for="cl in classes" :key="cl.id" :value="String(cl.id)">{{ cl.name }}</SelectItem>
            </SelectContent>
          </Select>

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
            v-if="canReadCompanies && filters.company_id"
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
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolReports.reports.assessments.placementStatus')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolReports.reports.assessments.allPlacementStatus') }}</SelectItem>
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

          <Select
            v-if="predicateOptions.length > 0"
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
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">
                <button
                  type="button"
                  class="inline-flex items-center justify-center gap-1 font-semibold hover:text-navy-internity"
                  :title="t('schoolReports.reports.assessments.sortBy')"
                  @click="toggleSort('latest', 'oldest')"
                >
                  {{ t('schoolReports.shared.no') }}
                  <ArrowDown v-if="filters.sort_by === 'latest'" class="size-3.5 text-teal-internity" />
                  <ArrowUp v-else-if="filters.sort_by === 'oldest'" class="size-3.5 text-teal-internity" />
                  <ArrowUpDown v-else class="size-3.5 text-slate-400" />
                </button>
              </TableHead>
              <TableHead>
                <button
                  type="button"
                  class="inline-flex items-center gap-1 font-semibold hover:text-navy-internity"
                  :title="t('schoolReports.reports.assessments.sortBy')"
                  @click="toggleSort('student_name_asc', 'student_name_desc')"
                >
                  {{ t('schoolReports.shared.student') }}
                  <ArrowUp v-if="filters.sort_by === 'student_name_asc'" class="size-3.5 text-teal-internity" />
                  <ArrowDown v-else-if="filters.sort_by === 'student_name_desc'" class="size-3.5 text-teal-internity" />
                  <ArrowUpDown v-else class="size-3.5 text-slate-400" />
                </button>
              </TableHead>
              <TableHead>{{ t('schoolReports.shared.classMajor') }}</TableHead>
              <TableHead>{{ t('schoolReports.shared.placement') }}</TableHead>
              <TableHead class="text-right">{{ t('schoolReports.reports.assessments.schoolScore') }}</TableHead>
              <TableHead class="text-right">{{ t('schoolReports.reports.assessments.companyScore') }}</TableHead>
              <TableHead class="text-right">
                <button
                  type="button"
                  class="ml-auto inline-flex items-center justify-end gap-1 font-semibold hover:text-navy-internity"
                  :title="t('schoolReports.reports.assessments.sortBy')"
                  @click="toggleSort('score_desc', 'score_asc')"
                >
                  {{ t('schoolReports.reports.assessments.finalScore') }}
                  <ArrowDown v-if="filters.sort_by === 'score_desc'" class="size-3.5 text-teal-internity" />
                  <ArrowUp v-else-if="filters.sort_by === 'score_asc'" class="size-3.5 text-teal-internity" />
                  <ArrowUpDown v-else class="size-3.5 text-slate-400" />
                </button>
              </TableHead>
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
                    :variant="ASSESSMENT_EVALUATION_VARIANTS[row.evaluation_status ?? 'ungraded'] ?? 'secondary'"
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
