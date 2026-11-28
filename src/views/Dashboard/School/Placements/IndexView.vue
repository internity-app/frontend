<script setup lang="ts">
import { formatDate } from '@/lib/date';
import { ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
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
import { usePlacementsQuery, usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { useDeletePlacementMutation } from '@/hooks/School/Placements/placement.mutations';
import ExportPlacementDialog from './_components/ExportPlacementDialog.vue';
import { MapPin, Plus, Eye, Edit, Trash2, Download, Layers } from '@lucide/vue';
import { usePagination } from '@/composables/Common/usePagination';
import { confirmThen } from '@/lib/confirm';
import { getDurationDays, getPlacementLocation, getPlacementStatusLabel, getPlacementStatusVariant } from '@/lib/display';
import { useAuthStore } from '@/lib/stores/auth';
import { PLACEMENT_STATUS_OPTIONS } from '@/types/School/Placements/placement';
import type { Placement, PlacementFilters } from '@/types/School/Placements/placement';

const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('placements:create'));
const canUpdate = computed(() => authStore.hasPermission('placements:update'));
const canDelete = computed(() => authStore.hasPermission('placements:delete'));
const canExport = computed(() => authStore.hasPermission('placements:export'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset: resetPagination } = usePagination();
const showExportDialog = ref(false);

const filters = ref<PlacementFilters>({
  search: '',
  status: undefined,
  company_id: undefined,
  internship_period_id: undefined,
  school_supervisor_id: undefined
});
const academicYearId = ref<number | undefined>(undefined);

const debouncedSearch = useDebounce(computed(() => filters.value.search ?? ''), 400);

watch(debouncedSearch, resetPage);

const queryFilters = computed(() => {
  const f: PlacementFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filters.value.status) f.status = filters.value.status;
  if (filters.value.company_id) f.company_id = filters.value.company_id;
  if (filters.value.internship_period_id) f.internship_period_id = filters.value.internship_period_id;
  if (filters.value.school_supervisor_id) f.school_supervisor_id = filters.value.school_supervisor_id;
  return f;
});

const { data, isLoading } = usePlacementsQuery(queryFilters);
const items = computed<Placement[]>(() => data.value?.data?.data ?? []);
const { data: filterOptions } = usePlacementFilterOptionsQuery();
const { mutate: deletePlacement, isPending: isDeleting } = useDeletePlacementMutation();

const hasActiveFilters = computed(() => {
  return (
    (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
    filters.value.status !== undefined ||
    filters.value.company_id !== undefined ||
    filters.value.school_supervisor_id !== undefined
  );
});

const handleResetFilters = () => {
  filters.value = { search: '', status: undefined, company_id: undefined, internship_period_id: undefined, school_supervisor_id: undefined };
  academicYearId.value = undefined;
  resetPagination();
};

const handleDetail = (id: number) => {
  router.push({ name: 'school.placements.detail', params: { id } });
};

const handleEdit = (id: number) => {
  router.push({ name: 'school.placements.edit', params: { id } });
};

const handleDelete = (id: number) => {
  confirmThen({
    title: t('schoolPlacement.placements.index.deleteConfirm.title'),
    message: t('schoolPlacement.placements.index.deleteConfirm.message')
  }, () => deletePlacement(id));
};

const locationOf = (row: Placement) => getPlacementLocation(row);
const durationOf = (row: Placement) => getDurationDays(row.start_date, row.end_date);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolPlacement.placements.index.title')"
      :subtitle="t('schoolPlacement.placements.index.subtitle')"
      :icon="MapPin"
    >
      <template #action>
        <div class="flex flex-wrap gap-2">
          <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'school.placements.create' })">
            <Plus class="w-4 h-4 " /> {{ t('schoolPlacement.placements.index.addManual') }}
          </Button>
          <Button v-if="canCreate" variant="gradientTeal" @click="router.push({ name: 'school.placements.bulk' })">
            <Layers class="w-4 h-4 " /> {{ t('schoolPlacement.bulk.entry') }}
          </Button>
          <Button v-if="canExport" variant="gradientTeal" @click="showExportDialog = true">
            <Download class="w-4 h-4 " /> {{ t('schoolPlacement.placements.index.export') }}
          </Button>
        </div>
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
            :placeholder="t('schoolPlacement.placements.index.searchPlaceholder')"
          />

          <Select
            :model-value="filters.status ?? 'all'"
            @update:model-value="(v) => { filters.status = v === 'all' ? undefined : String(v); resetPage(); }"
          >
            <SelectTrigger>
              <SelectValue :placeholder="t('schoolPlacement.placements.index.statusPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPlacement.placements.index.allStatuses') }}</SelectItem>
              <SelectItem v-for="st in PLACEMENT_STATUS_OPTIONS" :key="st" :value="st">
                {{ getPlacementStatusLabel(st) }}
              </SelectItem>
            </SelectContent>
          </Select>

          <PlacementOptionSelect
            v-model="filters.company_id"
            kind="company"
            :placeholder="t('schoolPlacement.placements.index.companyPlaceholder')"
            @update:model-value="resetPage"
          />

          <PlacementOptionSelect
            v-model="filters.school_supervisor_id"
            kind="supervisor"
            :placeholder="t('schoolPlacement.placements.index.supervisorPlaceholder')"
            @update:model-value="resetPage"
          />
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('schoolPlacement.placements.columns.no') }}</TableHead>
              <TableHead>{{ t('schoolPlacement.placements.columns.student') }}</TableHead>
              <TableHead>{{ t('schoolPlacement.placements.columns.placement') }}</TableHead>
              <TableHead>{{ t('schoolPlacement.placements.columns.period') }}</TableHead>
              <TableHead>{{ t('schoolPlacement.placements.columns.duration') }}</TableHead>
              <TableHead>{{ t('schoolPlacement.placements.columns.status') }}</TableHead>
              <TableHead>{{ t('schoolPlacement.placements.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="font-bold text-navy-internity">{{ row.student?.full_name || '-' }}</span>
                    <span class="text-xs text-slate-500">{{ row.student?.student_number || '-' }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="text-sm font-semibold text-navy-internity">{{ locationOf(row).title }}</span>
                    <span class="text-xs text-slate-500">{{ locationOf(row).subtitle }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <span class="text-xs text-slate-600">{{ row.internship_period?.name || '-' }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="text-sm text-slate-700">{{ formatDate(row.start_date) }} - {{ formatDate(row.end_date) }}</span>
                    <span v-if="durationOf(row)" class="text-xs text-slate-500">{{ t('schoolPlacement.placements.days', { count: durationOf(row) }) }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge :variant="getPlacementStatusVariant(row.status)">{{ getPlacementStatusLabel(row.status) }}</Badge>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      :title="t('schoolPlacement.placements.index.detail')"
                      @click="handleDetail(row.id)"
                    >
                      <Eye class="w-4 h-4 text-slate-600" />
                    </Button>
                    <Button
                      v-if="canUpdate"
                      variant="outline"
                      size="icon"
                      :title="t('schoolPlacement.placements.index.edit')"
                      @click="handleEdit(row.id)"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canDelete"
                      variant="destructive"
                      size="icon"
                      :title="t('schoolPlacement.placements.index.delete')"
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

    <ExportPlacementDialog
      v-if="canExport"
      v-model:open="showExportDialog"
      :company-id="filters.company_id"
      :status="filters.status"
      :school-supervisor-id="filters.school_supervisor_id"
    />
  </div>
</template>
