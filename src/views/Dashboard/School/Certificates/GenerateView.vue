<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import BulkResultDialog from '@/components/shared/BulkResultDialog.vue';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AcademicPeriodFilter from '@/components/shared/AcademicPeriodFilter.vue';
import {
  useAssessmentReportQuery,
  useAssessmentReportFilterOptionsQuery,
} from '@/hooks/School/Reports/Assessments/assessmentReport.queries';
import { useGenerateCertificateMutation, useBulkGenerateCertificatesMutation } from '@/hooks/School/Certificates/certificate.mutations';
import { useCertificateTemplateOptionsQuery } from '@/hooks/School/CertificateTemplates/certificateTemplate.queries';
import { useAuthStore } from '@/lib/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import { BULK_MAX_ITEMS, useBulkSelection } from '@/composables/Common/useBulkSelection';
import { formatScore, getPlacementStatusLabel, getScoreVariant } from '@/lib/display';
import { Award, FilePlus2, Loader2 } from '@lucide/vue';
import type { BulkResult } from '@/types/api';
import type { PlacementStatus } from '@/types/School/Placements/placement';
import type {
  AssessmentReportFilters,
  AssessmentReportFilterOptionsParams,
  AssessmentReportItem,
} from '@/types/School/Reports/Assessments/assessmentReport';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const USE_ACTIVE_TEMPLATE = 'active';
const DEFAULT_STATUS: PlacementStatus = 'Active';
const CERTIFICATE_STATUS_OPTIONS: PlacementStatus[] = ['Active', 'Completed'];

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination(20);

const search = ref('');
const statusFilter = ref<PlacementStatus | undefined>(DEFAULT_STATUS);
const debouncedSearch = useDebounce(search, 400);
const templateChoice = ref(USE_ACTIVE_TEMPLATE);
const selection = useBulkSelection();
const { selectedIds } = selection;

const academicYearId = ref<number | undefined>(undefined);
const periodId = ref<number | undefined>(undefined);
const majorId = ref<number | null>(null);
const classId = ref<number | null>(null);

const queryFilters = computed<AssessmentReportFilters>(() => {
  const f: AssessmentReportFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (statusFilter.value) f.status = statusFilter.value;
  if (periodId.value) f.internship_period_id = periodId.value;
  if (majorId.value) f.major_id = majorId.value;
  if (classId.value) f.class_id = classId.value;
  return f;
});

const optionParams = computed<AssessmentReportFilterOptionsParams>(() => ({
  ...(majorId.value ? { major_id: majorId.value } : {}),
}));

const { data: reportOptions } = useAssessmentReportFilterOptionsQuery(optionParams);
const academicYears = computed(() => reportOptions.value?.data?.academic_years ?? []);
const periods = computed(() => reportOptions.value?.data?.internship_periods ?? []);
const majors = computed(() => reportOptions.value?.data?.majors ?? []);
const classes = computed(() => reportOptions.value?.data?.classes ?? []);

const handleMajorChange = (value: unknown) => {
  majorId.value = value === 'all' ? null : Number(value);
  classId.value = null;
  resetPage();
};

const handleClassChange = (value: unknown) => {
  classId.value = value === 'all' ? null : Number(value);
  resetPage();
};

const { data, isLoading } = useAssessmentReportQuery(queryFilters);

const canReadTemplates = computed(() => authStore.hasPermission('certificate-templates:read'));
const { data: templatesData } = useCertificateTemplateOptionsQuery(canReadTemplates);
const templates = computed(() => templatesData.value?.data ?? []);

const lacksActiveTemplate = computed(() => templatesData.value !== undefined
  && templateChoice.value === USE_ACTIVE_TEMPLATE
  && !templates.value.some((tpl) => tpl.is_active));

const { mutate: generateCertificate, isPending: isGenerating } = useGenerateCertificateMutation();
const { mutate: bulkGenerate, isPending: isBulkGenerating } = useBulkGenerateCertificatesMutation();
const isPending = computed(() => isGenerating.value || isBulkGenerating.value);

const rows = computed<AssessmentReportItem[]>(() => data.value?.data?.data ?? []);

const isSelectable = (item: AssessmentReportItem) =>
  item.id !== null && item.is_complete && (item.status === 'Active' || item.status === 'Completed');

const selectableIds = computed<number[]>(() =>
  rows.value.filter(isSelectable).map((item) => item.id).filter((id): id is number => id !== null)
);
const allSelected = computed(() => selectableIds.value.length > 0 && selectableIds.value.every(selection.isSelected));
const someSelected = computed(() => !allSelected.value && selectableIds.value.some(selection.isSelected));

const hasActiveFilters = computed(() =>
  search.value.trim() !== ''
  || statusFilter.value !== DEFAULT_STATUS
  || !!majorId.value
  || !!classId.value
);

watch(debouncedSearch, resetPage);

const handleResetFilters = () => {
  search.value = '';
  statusFilter.value = DEFAULT_STATUS;
  academicYearId.value = undefined;
  periodId.value = undefined;
  majorId.value = null;
  classId.value = null;
  resetPage();
};

const bulkResult = ref<BulkResult | null>(null);
const showResult = ref(false);

const goToList = () => router.push({ name: 'school.certificates' });

const onSubmit = () => {
  if (selectedIds.value.length === 0) return;
  const certificateTemplateId = templateChoice.value !== USE_ACTIVE_TEMPLATE ? Number(templateChoice.value) : undefined;
  const templatePayload = certificateTemplateId ? { certificate_template_id: certificateTemplateId } : {};

  if (selectedIds.value.length === 1) {
    generateCertificate({ internship_placement_id: selectedIds.value[0], ...templatePayload }, { onSuccess: goToList });
    return;
  }
  bulkGenerate({ internship_placement_ids: selectedIds.value, ...templatePayload }, {
    onSuccess: (res) => {
      if (res.data.skipped.length === 0) {
        goToList();
        return;
      }
      bulkResult.value = res.data;
      showResult.value = true;
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolPlacement.certificates.generate.title')"
      :subtitle="t('schoolPlacement.certificates.generate.description')"
      backUrl="/dashboard/school/certificates"
      :icon="Award"
    />

    <section class="bg-white rounded-md border shadow-sm p-6 space-y-4">
      <div v-if="canReadTemplates" class="space-y-2 w-full">
        <Label>{{ t('schoolPlacement.certificates.generate.template') }}</Label>
        <Select v-model="templateChoice">
          <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem :value="USE_ACTIVE_TEMPLATE">{{ t('schoolPlacement.certificates.generate.useActiveTemplate') }}</SelectItem>
            <SelectItem v-for="tpl in templates" :key="tpl.id" :value="String(tpl.id)">{{ tpl.title }}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <p v-if="lacksActiveTemplate" class="text-sm font-medium text-amber-600">
        {{ t('schoolPlacement.certificates.generate.noActiveTemplate') }}
        <RouterLink :to="{ name: 'school.certificate-templates' }" class="font-semibold text-teal-internity hover:underline">
          {{ t('schoolPlacement.certificates.generate.openTemplates') }}
        </RouterLink>
      </p>

      <p class="text-xs text-slate-500">{{ t('schoolPlacement.certificates.generate.numberingHint') }}</p>

      <div class="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <div class="flex flex-wrap items-center gap-3">
          <span class="text-sm font-semibold text-navy-internity">{{ t('schoolPlacement.certificates.generate.selectedCount', { count: selectedIds.length }) }}</span>
          <span v-if="selection.limitReached.value" class="text-xs text-slate-600">{{ t('ui.bulk.limitReached', { max: BULK_MAX_ITEMS }) }}</span>
        </div>
        <div class="flex flex-wrap gap-3">
          <Button type="button" variant="outline" @click="goToList">{{ t('schoolPlacement.certificates.generate.cancel') }}</Button>
          <Button type="button" variant="navy" :disabled="selectedIds.length === 0 || isPending || lacksActiveTemplate" @click="onSubmit">
            <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
            <FilePlus2 v-else class="w-4 h-4" />
            {{ t('schoolPlacement.certificates.generate.submit') }}
          </Button>
        </div>
      </div>
    </section>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Input v-model="search" :placeholder="t('schoolPlacement.certificates.generate.searchPlaceholder')" />
          <Select
            :model-value="statusFilter ?? 'all'"
            @update:model-value="(v) => { statusFilter = v === 'all' ? undefined : (String(v) as PlacementStatus); resetPage(); }"
          >
            <SelectTrigger>
              <SelectValue :placeholder="t('schoolPlacement.placements.index.statusPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPlacement.placements.index.allStatuses') }}</SelectItem>
              <SelectItem v-for="st in CERTIFICATE_STATUS_OPTIONS" :key="st" :value="st">
                {{ getPlacementStatusLabel(st) }}
              </SelectItem>
            </SelectContent>
          </Select>
          <AcademicPeriodFilter
            v-if="academicYears.length || periods.length"
            :academic-years="academicYears"
            :periods="periods"
            v-model:academic-year-id="academicYearId"
            v-model:period-id="periodId"
            @update:period-id="resetPage"
          />
          <Select
            v-if="majors.length"
            :model-value="majorId ? String(majorId) : 'all'"
            @update:model-value="handleMajorChange"
          >
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolPeople.shared.major')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolReports.shared.allMajors') }}</SelectItem>
              <SelectItem v-for="mj in majors" :key="mj.id" :value="String(mj.id)">{{ mj.name }}</SelectItem>
            </SelectContent>
          </Select>
          <Select
            v-if="classes.length"
            :model-value="classId ? String(classId) : 'all'"
            @update:model-value="handleClassChange"
          >
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolPeople.shared.class')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolReports.shared.allClasses') }}</SelectItem>
              <SelectItem v-for="cl in classes" :key="cl.id" :value="String(cl.id)">{{ cl.name }}</SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="w-10 text-center">
                <input
                  type="checkbox"
                  class="size-4 cursor-pointer rounded border-slate-300 text-teal-internity focus:ring-teal-internity disabled:cursor-not-allowed disabled:opacity-40"
                  :checked="allSelected"
                  :indeterminate="someSelected"
                  :disabled="selectableIds.length === 0 || isPending"
                  :title="t('schoolPlacement.certificates.generate.selectAll')"
                  @change="selection.toggleAll(selectableIds)"
                />
              </TableHead>
              <TableHead>{{ t('schoolPlacement.certificates.generate.columns.student') }}</TableHead>
              <TableHead>{{ t('schoolPlacement.certificates.generate.columns.placement') }}</TableHead>
              <TableHead>{{ t('schoolPlacement.certificates.generate.columns.scorePredicate') }}</TableHead>
              <TableHead>{{ t('schoolPlacement.certificates.generate.columns.assessment') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="rows.length">
              <TableRow v-for="(row, idx) in rows" :key="row.id ?? row.student?.id ?? idx">
                <TableCell class="text-center">
                  <input
                    v-if="row.id !== null && isSelectable(row)"
                    type="checkbox"
                    class="size-4 cursor-pointer rounded border-slate-300 text-teal-internity focus:ring-teal-internity disabled:cursor-not-allowed disabled:opacity-40"
                    :checked="selection.isSelected(row.id)"
                    :disabled="isPending || !selection.canSelect(row.id)"
                    @change="selection.toggle(row.id)"
                  />
                </TableCell>
                <TableCell>
                  <div class="flex flex-col gap-0.5">
                    <span class="font-bold text-navy-internity">{{ row.student?.name || '-' }}</span>
                    <span v-if="row.student?.nis" class="flex gap-1.5 text-xs">
                      <span class="text-slate-400">{{ t('ui.studentIdentity.nis') }}</span>
                      <span class="text-slate-600">{{ row.student.nis }}</span>
                    </span>
                    <span v-if="row.student?.class" class="flex gap-1.5 text-xs">
                      <span class="text-slate-400">{{ t('ui.studentIdentity.class') }}</span>
                      <span class="text-slate-600">{{ row.student.class }}</span>
                    </span>
                    <span v-if="row.student?.major" class="flex gap-1.5 text-xs">
                      <span class="text-slate-400">{{ t('ui.studentIdentity.major') }}</span>
                      <span class="text-slate-600">{{ row.student.major }}</span>
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="text-sm font-semibold text-navy-internity">{{ row.company?.name || '-' }}</span>
                    <span v-if="row.company_branch?.name" class="text-xs text-slate-500">{{ row.company_branch.name }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="text-sm font-bold text-navy-internity">{{ formatScore(row.final_score) }}</span>
                    <span class="text-xs text-slate-500">{{ row.predicate || '-' }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge :variant="row.is_complete ? getScoreVariant(row.final_score) : 'warningSoft'">
                    {{ t(row.is_complete ? 'schoolPlacement.certificates.generate.assessmentComplete' : 'schoolPlacement.certificates.generate.assessmentIncomplete') }}
                  </Badge>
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

    <BulkResultDialog
      v-model:open="showResult"
      :title="t('schoolPlacement.certificates.bulk.result.generateTitle')"
      :result="bulkResult"
      @update:open="(open) => { if (!open) goToList(); }"
    />
  </div>
</template>
