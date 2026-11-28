<script setup lang="ts">
import { formatDate } from '@/lib/date';
import { ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/shared/AcademicPeriodFilter.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { formatScore, getScoreVariant } from '@/lib/display';
import { useCompanyAssessmentsQuery, useCompanyAssessmentFilterOptionsQuery } from '@/hooks/Company/Assessments/assessment.queries';
import { ClipboardCheck, Plus, Eye } from '@lucide/vue';
import type { PlacementAssessment } from '@/types/School/Assessments/assessment';
import type { CompanyAssessmentFilters } from '@/types/Company/Assessments/assessment';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.isCompanyUser && authStore.hasPermission('industry-assessments:create'));
const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset: resetPagination } = usePagination();

const filters = ref<CompanyAssessmentFilters>({
  search: '',
  internship_period_id: undefined,
  assessment_template_id: undefined,
});
const academicYearId = ref<number | undefined>(undefined);

const debouncedSearch = useDebounce(computed(() => filters.value.search ?? ''), 400);
watch(debouncedSearch, resetPage);

const queryFilters = computed(() => {
  const f: CompanyAssessmentFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filters.value.internship_period_id) f.internship_period_id = filters.value.internship_period_id;
  if (filters.value.assessment_template_id) f.assessment_template_id = filters.value.assessment_template_id;
  return f;
});

const { data, isLoading } = useCompanyAssessmentsQuery(queryFilters);
const { data: filterOptions } = useCompanyAssessmentFilterOptionsQuery();
const items = computed<PlacementAssessment[]>(() => data.value?.data?.data ?? []);

const templateOptions = computed(() => {
  const list = filterOptions.value?.data?.assessment_templates ?? [];
  return filters.value.internship_period_id
    ? list.filter((tpl) => tpl.internship_period_id === filters.value.internship_period_id)
    : list;
});

const handlePeriodChange = () => {
  if (
    filters.value.assessment_template_id
    && !templateOptions.value.some((tpl) => tpl.id === filters.value.assessment_template_id)
  ) {
    filters.value.assessment_template_id = undefined;
  }
  resetPage();
};

const handleTemplateChange = (value: unknown) => {
  filters.value.assessment_template_id = value === 'all' ? undefined : Number(value);
  resetPage();
};

const hasActiveFilters = computed(() =>
  (filters.value.search ?? '').trim() !== ''
  || filters.value.assessment_template_id !== undefined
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

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <AcademicPeriodFilter
            :academic-years="filterOptions?.data?.academic_years || []"
            :periods="filterOptions?.data?.internship_periods || []"
            v-model:academic-year-id="academicYearId"
            v-model:period-id="filters.internship_period_id"
            @update:period-id="handlePeriodChange"
          />

          <Select
            v-if="templateOptions.length"
            :model-value="filters.assessment_template_id ? String(filters.assessment_template_id) : 'all'"
            @update:model-value="handleTemplateChange"
          >
            <SelectTrigger>
              <SelectValue :placeholder="t('assessment.company.index.templateFilter')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('assessment.company.index.allTemplates') }}</SelectItem>
              <SelectItem v-for="tpl in templateOptions" :key="tpl.id" :value="String(tpl.id)">
                {{ tpl.name }}
              </SelectItem>
            </SelectContent>
          </Select>

          <Input
            v-model="filters.search"
            :placeholder="t('assessment.company.index.searchPlaceholder')"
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
              <TableHead>{{ t('assessment.columns.companyScore') }}</TableHead>
              <TableHead>{{ t('assessment.columns.submitted') }}</TableHead>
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
                  <Badge :variant="getScoreVariant(row.company_score)">
                    {{ formatScore(row.company_score) }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <span class="text-sm">{{ formatDate(row.created_at) }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      :title="t('assessment.common.viewDetail')"
                      @click="router.push({ name: 'company.assessments.detail', params: { id: row.id } })"
                    >
                      <Eye class="w-4 h-4 text-slate-600" />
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
