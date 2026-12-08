<script setup lang="ts">
import { formatDate } from '@/lib/date';
import { ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { useAuthStore } from '@/lib/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import AcademicPeriodFilter from '@/components/shared/AcademicPeriodFilter.vue';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { useAssessmentTemplatesQuery } from '@/hooks/School/AssessmentTemplates/assessmentTemplate.queries';
import type { AssessmentTemplateFilters } from '@/types/School/AssessmentTemplates/assessmentTemplate';
import { formatScore, getScoreVariant } from '@/lib/display';
import { useAssessmentsQuery } from '@/hooks/School/Assessments/assessment.queries';
import { usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { ClipboardCheck, Plus, Edit, Eye } from '@lucide/vue';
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
  if (filters.value.assessment_template_id) f.assessment_template_id = filters.value.assessment_template_id;
  return f;
});

const { data, isLoading } = useAssessmentsQuery(queryFilters);
const items = computed<PlacementAssessment[]>(() => data.value?.data?.data ?? []);
const { data: filterOptions } = authStore.hasPermission('placements:read') ? usePlacementFilterOptionsQuery() : { data: ref(undefined) };

const canReadTemplates = authStore.hasPermission('school-assessment-templates:read');
const templateSearch = ref('');
const templateFilters = computed<AssessmentTemplateFilters>(() => ({
  per_page: 20,
  search: templateSearch.value || undefined,
  internship_period_id: filters.value.internship_period_id,
}));
const { data: templatesData, isFetching: isFetchingTemplates } = canReadTemplates ? useAssessmentTemplatesQuery(templateFilters) : { data: ref(undefined), isFetching: ref(false) };
const templateOptions = computed(() => (templatesData.value?.data?.data ?? []).map((template) => ({ value: template.id, label: template.name })));

const handleTemplateChange = (value: string | number | null) => {
  filters.value.assessment_template_id = value === null ? undefined : Number(value);
  resetPage();
};

const hasActiveFilters = computed(() =>
  (filters.value.search ?? '').trim() !== ''
  || !!filters.value.assessment_template_id
);

const handleResetFilters = () => {
  filters.value = { search: '', internship_period_id: undefined, assessment_template_id: undefined };
  academicYearId.value = undefined;
  resetPagination();
};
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

          <AsyncSelect
            v-if="canReadTemplates"
            v-model:search="templateSearch"
            :model-value="filters.assessment_template_id ?? null"
            :options="templateOptions"
            :loading="isFetchingTemplates"
            :placeholder="t('assessment.school.index.templateFilter')"
            clearable
            @update:model-value="handleTemplateChange"
          />

          <Input
            v-model="filters.search"
            :placeholder="t('assessment.school.index.searchPlaceholder')"
          />
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('assessment.common.number') }}</TableHead>
              <TableHead>{{ t('assessment.columns.student') }}</TableHead>
              <TableHead>{{ t('assessment.columns.template') }}</TableHead>
              <TableHead>{{ t('assessment.columns.schoolScore') }}</TableHead>
              <TableHead>{{ t('assessment.columns.companyScore') }}</TableHead>
              <TableHead>{{ t('assessment.columns.totalScore') }}</TableHead>
              <TableHead>{{ t('assessment.columns.updated') }}</TableHead>
              <TableHead>{{ t('assessment.common.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="font-bold text-navy-internity">{{ row.internship_placement?.student?.full_name || '-' }}</span>
                    <span class="text-xs text-slate-500">{{ row.internship_placement?.student?.student_number || '-' }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <span class="text-sm">{{ row.assessment_template?.name || '-' }}</span>
                </TableCell>
                <TableCell>
                  <Badge :variant="getScoreVariant(row.school_score)">{{ formatScore(row.school_score) }}</Badge>
                </TableCell>
                <TableCell>
                  <Badge :variant="getScoreVariant(row.company_score)">{{ formatScore(row.company_score) }}</Badge>
                </TableCell>
                <TableCell>
                  <Badge :variant="getScoreVariant(row.total_score)">{{ formatScore(row.total_score) }}</Badge>
                </TableCell>
                <TableCell>
                  <span class="text-sm">{{ formatDate(row.updated_at) }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      :title="t('assessment.common.viewDetail')"
                      :aria-label="t('assessment.common.viewDetail')"
                      @click="router.push({ name: 'school.assessments.detail', params: { id: row.id } })"
                    >
                      <Eye class="w-4 h-4 text-navy-internity" />
                    </Button>
                    <Button
                      v-if="canUpdate && !row.is_locked"
                      variant="outline"
                      size="icon"
                      :title="t('assessment.school.index.correct')"
                      @click="router.push({ name: 'school.assessments.edit', params: { id: row.id } })"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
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
