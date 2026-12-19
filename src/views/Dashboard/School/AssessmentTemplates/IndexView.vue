<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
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
import { useAssessmentTemplatesQuery } from '@/hooks/School/AssessmentTemplates/assessmentTemplate.queries';
import { useDeleteAssessmentTemplateMutation, useUpdateAssessmentTemplateMutation } from '@/hooks/School/AssessmentTemplates/assessmentTemplate.mutations';
import { usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { ClipboardList, Plus, Edit, Trash2, Ban, CheckCircle } from '@lucide/vue';
import { confirmThen } from '@/lib/confirm';
import { ASSESSOR_MODES, type AssessmentTemplate, type AssessmentTemplateFilters, type AssessorMode } from '@/types/School/AssessmentTemplates/assessmentTemplate';

type StatusFilter = 'all' | 'active' | 'inactive';

const MODE_VARIANTS: Record<AssessorMode, 'secondary' | 'teal' | 'success'> = {
  school: 'secondary',
  company: 'teal',
  all: 'success',
};

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('school-assessment-templates:create'));
const canUpdate = computed(() => authStore.hasPermission('school-assessment-templates:update'));
const canDelete = computed(() => authStore.hasPermission('school-assessment-templates:delete'));
const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset: resetPagination } = usePagination();

const search = ref('');
const periodId = ref<number | undefined>(undefined);
const academicYearId = ref<number | undefined>(undefined);
const modeFilter = ref<AssessorMode | 'all'>('all');
const statusFilter = ref<StatusFilter>('all');
const debouncedSearch = useDebounce(search, 400);

watch([debouncedSearch, modeFilter, statusFilter], resetPage);

const queryFilters = computed<AssessmentTemplateFilters>(() => {
  const f: AssessmentTemplateFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (periodId.value) f.internship_period_id = periodId.value;
  if (modeFilter.value !== 'all') f.assessor_mode = modeFilter.value;
  if (statusFilter.value !== 'all') f.is_active = statusFilter.value === 'active';
  return f;
});

const { data, isLoading } = useAssessmentTemplatesQuery(queryFilters);
const { data: filterOptions } = authStore.hasPermission('placements:read') ? usePlacementFilterOptionsQuery() : { data: ref(undefined) };
const { mutate: deleteTemplate, isPending: isDeleting } = useDeleteAssessmentTemplateMutation();
const { mutate: updateTemplate, isPending: isUpdating } = useUpdateAssessmentTemplateMutation();
const items = computed<AssessmentTemplate[]>(() => data.value?.data?.data ?? []);

const hasActiveFilters = computed(() =>
  search.value.trim() !== '' || modeFilter.value !== 'all' || statusFilter.value !== 'all'
);

const handleResetFilters = () => {
  search.value = '';
  periodId.value = undefined;
  academicYearId.value = undefined;
  modeFilter.value = 'all';
  statusFilter.value = 'all';
  resetPagination();
};

const handleDelete = (id: number) => {
  confirmThen({
    title: t('assessment.templates.index.deleteTitle'),
    message: t('assessment.templates.index.deleteMessage')
  }, () => deleteTemplate(id));
};

const targetLabel = (isAll: boolean, targetItems: Array<{ name: string }> | undefined, allKey: string) =>
  isAll ? t(allKey) : (targetItems ?? []).map((item) => item.name).join(', ') || '-';
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('assessment.templates.index.title')"
      :subtitle="t('assessment.templates.index.subtitle')"
      :icon="ClipboardList"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'school.assessment-templates.create' })">
          <Plus class="w-4 h-4" /> {{ t('assessment.templates.index.create') }}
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
            v-model:period-id="periodId"
            @update:period-id="resetPage"
          />

          <Input v-model="search" :placeholder="t('assessment.templates.index.searchPlaceholder')" />
          <Select v-model="modeFilter">
            <SelectTrigger><SelectValue :placeholder="t('assessment.templates.index.allModes')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('assessment.templates.index.allModes') }}</SelectItem>
              <SelectItem v-for="mode in ASSESSOR_MODES" :key="mode" :value="mode">{{ t(`assessment.mode.${mode}`) }}</SelectItem>
            </SelectContent>
          </Select>
          <Select v-model="statusFilter">
            <SelectTrigger><SelectValue :placeholder="t('assessment.templates.index.allStatuses')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('assessment.templates.index.allStatuses') }}</SelectItem>
              <SelectItem value="active">{{ t('assessment.templates.status.active') }}</SelectItem>
              <SelectItem value="inactive">{{ t('assessment.templates.status.inactive') }}</SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('assessment.common.number') }}</TableHead>
              <TableHead>{{ t('assessment.templates.index.columns.name') }}</TableHead>
              <TableHead>{{ t('assessment.templates.index.columns.mode') }}</TableHead>
              <TableHead>{{ t('assessment.templates.index.columns.majors') }}</TableHead>
              <TableHead>{{ t('assessment.templates.index.columns.companies') }}</TableHead>
              <TableHead>{{ t('assessment.templates.index.columns.components') }}</TableHead>
              <TableHead>{{ t('assessment.templates.index.columns.status') }}</TableHead>
              <TableHead>{{ t('assessment.common.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="font-bold text-navy-internity">{{ row.name }}</span>
                    <span class="text-xs text-slate-500">{{ row.internship_period?.name || '-' }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge :variant="MODE_VARIANTS[row.assessor_mode]">{{ t(`assessment.mode.${row.assessor_mode}`) }}</Badge>
                </TableCell>
                <TableCell>
                  <span class="text-sm">{{ targetLabel(row.is_all_majors, row.majors, 'assessment.templates.index.allMajors') }}</span>
                </TableCell>
                <TableCell>
                  <span class="text-sm">{{ targetLabel(row.is_all_companies, row.companies, 'assessment.templates.index.allCompanies') }}</span>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary">{{ t('assessment.templates.index.componentsCount', { count: row.components?.length ?? 0 }) }}</Badge>
                </TableCell>
                <TableCell>
                  <Badge :variant="row.is_active ? 'success' : 'secondary'">
                    {{ t(`assessment.templates.status.${row.is_active ? 'active' : 'inactive'}`) }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      v-if="canUpdate"
                      :variant="row.is_active ? 'destructive' : 'outline'"
                      size="icon"
                      :title="t(row.is_active ? 'assessment.templates.index.deactivate' : 'assessment.templates.index.activate')"
                      :aria-label="t(row.is_active ? 'assessment.templates.index.deactivate' : 'assessment.templates.index.activate')"
                      :disabled="isUpdating"
                      @click="updateTemplate({ id: row.id, payload: { is_active: !row.is_active } })"
                    >
                      <Ban v-if="row.is_active" class="w-4 h-4" />
                      <CheckCircle v-else class="w-4 h-4 text-teal-internity" />
                    </Button>
                    <Button
                      v-if="canUpdate"
                      variant="outline"
                      size="icon"
                      :title="t('assessment.common.edit')"
                      @click="router.push({ name: 'school.assessment-templates.edit', params: { id: row.id } })"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canDelete && !row.has_assessments"
                      variant="destructive"
                      size="icon"
                      :title="t('assessment.common.delete')"
                      :disabled="isDeleting"
                      @click="handleDelete(row.id)"
                    >
                      <Trash2 class="w-4 h-4" />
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
