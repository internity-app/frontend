<script setup lang="ts">
import { confirmThen } from '@/lib/confirm';
import { ref, computed, toRef, watch, watchEffect } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { formatDate } from '@/lib/date';
import { useAuthStore } from '@/lib/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import SearchInput from '@/components/shared/SearchInput.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { DateInput } from '@/components/ui/date-input';
import { Label } from '@/components/ui/label';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '@/components/ui/dialog';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { Plus, Trash2, Edit, Loader2, Save, X } from '@lucide/vue';
import { useInternshipPeriodsQuery, useAcademicYearsListQuery, useInternshipPeriodDetailQuery } from '@/hooks/School/Academic/academic.queries';
import {
  useCreateInternshipPeriodMutation,
  useUpdateInternshipPeriodMutation,
  useDeleteInternshipPeriodMutation
} from '@/hooks/School/Academic/academic.mutations';
import type { InternshipPeriod, CreateInternshipPeriodPayload, AcademicYearFilters } from '@/types/School/Academic/academic';

const { t } = useI18n();
const authStore = useAuthStore();
const { pageIndex, perPage, resetPage, handlePageChange } = usePagination();

const canCreate = computed(() => authStore.hasPermission('academic-years:create'));
const canUpdate = computed(() => authStore.hasPermission('academic-years:update'));
const canDelete = computed(() => authStore.hasPermission('academic-years:delete'));
const filters = ref<{ search: string; academic_year_id: number | null }>({ search: '', academic_year_id: null });
const debouncedSearch = useDebounce(toRef(() => filters.value.search), 400);
watch([debouncedSearch, () => filters.value.academic_year_id], resetPage);
const queryFilters = computed(() => {
  const f: Record<string, string | number> = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filters.value.academic_year_id !== null) f.academic_year_id = filters.value.academic_year_id;
  return f;
});

const hasActiveFilters = computed(() => !!filters.value.search || filters.value.academic_year_id !== null);
const handleResetFilters = () => {
  filters.value = { search: '', academic_year_id: null };
  resetPage();
};

const { data, isLoading } = useInternshipPeriodsQuery(queryFilters);
const items = computed<InternshipPeriod[]>(() => data.value?.data?.data ?? []);
const academicYearSearch = ref('');
const academicYearFilters = computed<AcademicYearFilters>(() => ({ per_page: 20, search: academicYearSearch.value || undefined }));
const { data: academicYearsData, isFetching: isFetchingAcademicYears } = useAcademicYearsListQuery(academicYearFilters);
const { mutate: createPeriod, isPending: isCreating } = useCreateInternshipPeriodMutation();
const { mutate: updatePeriod, isPending: isUpdating } = useUpdateInternshipPeriodMutation();
const { mutate: deletePeriod } = useDeleteInternshipPeriodMutation();

const academicYearOptions = computed(() => (academicYearsData.value?.data?.data || []).map((ay) => ({ value: ay.id, label: ay.name })));

const isModalOpen = ref(false);
const editingId = ref<number | null>(null);

const schema = computed(() =>
  z.object({
    academic_year_id: z.string().min(1, t('schoolAcademic.academic.periods.validation.yearRequired')),
    name: z.string().trim().min(1, t('schoolAcademic.academic.periods.validation.nameRequired')).max(100, t('schoolAcademic.academic.periods.validation.nameMax')),
    start_date: z.string().min(1, t('schoolAcademic.academic.periods.validation.startRequired')),
    end_date: z.string().min(1, t('schoolAcademic.academic.periods.validation.endRequired')),
    is_active: z.boolean().optional(),
  }).refine(
    (v) => !v.start_date || !v.end_date || v.end_date >= v.start_date,
    { message: t('schoolAcademic.academic.periods.validation.endAfterStart'), path: ['end_date'] }
  )
);

const emptyValues = { academic_year_id: '', name: '', start_date: '', end_date: '', is_active: false };

const { handleSubmit: submitForm, resetForm, values } = useZodForm({
  schema,
  initialValues: emptyValues,
});

const openCreate = () => {
  editingId.value = null;
  resetForm({ values: { ...emptyValues } });
  isModalOpen.value = true;
};

const openEdit = (item: InternshipPeriod) => {
  editingId.value = item.id;
  isPrefilled.value = false;
  isModalOpen.value = true;
};

const isPrefilled = ref(false);
const { data: detailData, isFetching: isFetchingDetail } = useInternshipPeriodDetailQuery(editingId);
const isLoadingDetail = computed(() => editingId.value !== null && !isPrefilled.value);
watchEffect(() => {
  const item = detailData.value?.data;
  if (isPrefilled.value || isFetchingDetail.value || !item || item.id !== editingId.value) return;
  resetForm({ values: {
    academic_year_id: item.academic_year ? String(item.academic_year.id) : '',
    name: item.name,
    start_date: item.start_date.slice(0, 10),
    end_date: item.end_date.slice(0, 10),
    is_active: item.is_active,
  } });
  isPrefilled.value = true;
});

const handleSubmit = submitForm((formValues) => {
  const payload: CreateInternshipPeriodPayload = {
    academic_year_id: Number(formValues.academic_year_id),
    name: formValues.name,
    start_date: formValues.start_date,
    end_date: formValues.end_date,
    is_active: formValues.is_active ?? false,
  };

  if (editingId.value) {
    updatePeriod({ id: editingId.value, payload }, {
      onSuccess: () => { isModalOpen.value = false; }
    });
  } else {
    createPeriod(payload, {
      onSuccess: () => { isModalOpen.value = false; }
    });
  }
});

const handleDelete = (id: number) => {
  confirmThen({ title: t('ui.confirm.title'), message: t('schoolAcademic.academic.periods.confirmDelete') }, () => deletePeriod(id));
};
</script>

<template>
  <div>
    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4 flex flex-col gap-4">
        <h3 class="text-lg font-bold text-navy-internity">{{ t('schoolAcademic.academic.periods.heading') }}</h3>
        <div class="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div class="min-w-0 flex-1">
            <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
              <SearchInput v-model="filters.search" :placeholder="t('schoolAcademic.academic.periods.searchPlaceholder')" />
              <AsyncSelect
                v-model="filters.academic_year_id"
                v-model:search="academicYearSearch"
                :options="academicYearOptions"
                :loading="isFetchingAcademicYears"
                :placeholder="t('ui.filters.academicYear')"
                clearable
              />
            </FilterContainer>
          </div>
          <div v-if="canCreate" class="flex shrink-0 items-center justify-end gap-2">
            <Button variant="navy" @click="openCreate">
              <Plus class="w-4 h-4" />
              {{ t('schoolAcademic.academic.periods.add') }}
            </Button>
          </div>
        </div>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('schoolAcademic.academic.periods.columns.no') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.academic.periods.columns.name') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.academic.periods.columns.academicYear') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.academic.periods.columns.dateRange') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.academic.periods.columns.status') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.academic.periods.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <span class="font-semibold text-navy-internity">{{ row.name }}</span>
                </TableCell>
                <TableCell>
                  <span class="font-medium text-navy-internity">{{ row.academic_year?.name || '-' }}</span>
                </TableCell>
                <TableCell>
                  <span class="text-slate-700">
                    {{ t('schoolAcademic.academic.periods.dateRangeValue', {
                      start: formatDate(row.start_date),
                      end: formatDate(row.end_date),
                    }) }}
                  </span>
                </TableCell>
                <TableCell>
                  <Badge :variant="row.is_active ? 'successSoft' : 'neutralSoft'" class="font-semibold">
                    {{ row.is_active ? t('schoolAcademic.academic.periods.status.active') : t('schoolAcademic.academic.periods.status.inactive') }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      v-if="canUpdate"
                      variant="outline"
                      size="icon-sm"
                      :title="t('schoolAcademic.academic.periods.editTitle')"
                      @click="openEdit(row)"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canDelete"
                      variant="destructive"
                      size="icon-sm"
                      :title="t('schoolAcademic.academic.periods.deleteTitle')"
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
      />
    </div>

    <Dialog :open="isModalOpen" @update:open="isModalOpen = $event">
      <DialogContent class="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{{ editingId ? t('schoolAcademic.academic.periods.editTitle') : t('schoolAcademic.academic.periods.addTitle') }}</DialogTitle>
          <DialogDescription>
            {{ editingId ? t('schoolAcademic.academic.periods.dialog.editDesc') : t('schoolAcademic.academic.periods.dialog.addDesc') }}
          </DialogDescription>
        </DialogHeader>

        <div v-if="isLoadingDetail" class="flex justify-center py-8"><Loader2 class="w-6 h-6 animate-spin text-teal-600" /></div>
        <form v-else @submit.prevent="handleSubmit" class="space-y-4">
          <div class="space-y-2">
            <Label for="ip-ay">{{ t('schoolAcademic.academic.periods.form.academicYear') }} <span class="text-red-500">*</span></Label>
            <AsyncSelect
              v-model:search="academicYearSearch"
              :model-value="values.academic_year_id ? Number(values.academic_year_id) : null"
              :options="academicYearOptions"
              :selected-label="detailData?.data?.academic_year?.name"
              :loading="isFetchingAcademicYears"
              :placeholder="t('schoolAcademic.academic.periods.form.academicYearPlaceholder')"
              @update:model-value="(val) => (values.academic_year_id = val === null ? '' : String(val))"
            />
          </div>

          <div class="space-y-2">
            <Label for="ip-name">{{ t('schoolAcademic.academic.periods.form.name') }} <span class="text-red-500">*</span></Label>
            <Input id="ip-name" :model-value="values.name" @update:model-value="(val) => (values.name = String(val ?? ''))" :placeholder="t('schoolAcademic.academic.periods.form.namePlaceholder')" />
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label for="ip-start">{{ t('schoolAcademic.academic.periods.form.startDate') }} <span class="text-red-500">*</span></Label>
              <DateInput id="ip-start" v-model="values.start_date" />
            </div>
            <div class="space-y-2">
              <Label for="ip-end">{{ t('schoolAcademic.academic.periods.form.endDate') }} <span class="text-red-500">*</span></Label>
              <DateInput id="ip-end" v-model="values.end_date" />
            </div>
          </div>

          <div class="flex items-center gap-2">
            <input
              id="ip-active"
              type="checkbox"
              :checked="values.is_active"
              @change="(e) => (values.is_active = (e.target as HTMLInputElement).checked)"
              class="h-4 w-4 rounded border-slate-300 text-teal-internity focus:ring-teal-internity"
            />
            <Label for="ip-active" class="cursor-pointer">{{ t('schoolAcademic.academic.periods.form.activeLabel') }}</Label>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" @click="isModalOpen = false">
              <X class="w-4 h-4" />
              {{ t('common.actions.cancel') }}
            </Button>
            <Button type="submit" variant="navy" :disabled="isCreating || isUpdating">
              <Loader2 v-if="isCreating || isUpdating" class="w-4 h-4 animate-spin" />
              <Save v-else class="w-4 h-4" />
              {{ editingId ? t('common.actions.save') : t('schoolAcademic.academic.periods.submitAdd') }}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  </div>
</template>
