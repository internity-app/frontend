<script setup lang="ts">
import { confirmThen } from '@/lib/confirm';
import { h, ref, computed, toRef, watch, watchEffect } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { formatDate } from '@/lib/date';
import { useAuthStore } from '@/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import { useForm } from 'vee-validate';
import * as z from 'zod';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import TableSectionCard from '@/components/ui/TableSectionCard.vue';
import SearchInput from '@/components/ui/SearchInput.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { DateInput } from '@/components/ui/date-input';
import { Label } from '@/components/ui/label';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '@/components/ui/dialog';
import { Plus, Trash2, Edit, Loader2, Save, X } from '@lucide/vue';
import { useInternshipPeriodsQuery, useAcademicYearsListQuery, useInternshipPeriodDetailQuery } from '@/hooks/School/Academic/academic.queries';
import {
  useCreateInternshipPeriodMutation,
  useUpdateInternshipPeriodMutation,
  useDeleteInternshipPeriodMutation
} from '@/hooks/School/Academic/academic.mutations';
import type { ColumnDef } from '@tanstack/vue-table';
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

const { handleSubmit: submitForm, errors, resetForm, values, setFieldValue } = useForm({
  validationSchema: schema,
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

const columns = computed<ColumnDef<InternshipPeriod>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolAcademic.academic.periods.columns.no')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * perPage.value + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    accessorKey: 'name',
    header: t('schoolAcademic.academic.periods.columns.name'),
    cell: ({ row }) => h('span', { class: 'font-semibold text-navy-internity' }, row.original.name)
  },
  {
    id: 'academic_year',
    header: t('schoolAcademic.academic.periods.columns.academicYear'),
    cell: ({ row }) => h('span', { class: 'font-medium text-navy-internity' },
      row.original.academic_year?.name || '-'
    )
  },
  {
    id: 'date_range',
    header: t('schoolAcademic.academic.periods.columns.dateRange'),
    cell: ({ row }) => h('span', { class: 'text-slate-700' }, t('schoolAcademic.academic.periods.dateRangeValue', {
      start: formatDate(row.original.start_date),
      end: formatDate(row.original.end_date),
    }))
  },
  {
    accessorKey: 'is_active',
    header: t('schoolAcademic.academic.periods.columns.status'),
    cell: ({ row }) => h(Badge, {
      variant: row.original.is_active ? 'successSoft' : 'neutralSoft',
      class: 'font-semibold',
    }, () => row.original.is_active ? t('schoolAcademic.academic.periods.status.active') : t('schoolAcademic.academic.periods.status.inactive'))
  },
  {
    id: 'actions',
    header: t('schoolAcademic.academic.periods.columns.actions'),
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon-sm',
          title: t('schoolAcademic.academic.periods.editTitle'),
          onClick: () => openEdit(row.original)
        }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })),
        canDelete.value && h(Button, {
          variant: 'destructive',
          size: 'icon-sm',
          title: t('schoolAcademic.academic.periods.deleteTitle'),
          onClick: () => handleDelete(row.original.id)
        }, () => h(Trash2, { class: 'w-4 h-4' }))
      ]);
    }
  }
]);
</script>

<template>
  <TableSectionCard :title="t('schoolAcademic.academic.periods.heading')">
    <template #controls>
      <FilterContainer
        class="w-full gap-2 border-0 bg-transparent p-0 shadow-none md:w-lg"
        :has-active-filters="hasActiveFilters"
        @reset="handleResetFilters"
      >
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
      <Button v-if="canCreate" variant="teal" @click="openCreate">
        <Plus class="w-4 h-4" />
        {{ t('schoolAcademic.academic.periods.add') }}
      </Button>
    </template>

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
    />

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
              @update:model-value="(val) => setFieldValue('academic_year_id', val === null ? '' : String(val))"
            />
            <p v-if="errors.academic_year_id" class="text-xs text-red-500">{{ errors.academic_year_id }}</p>
          </div>

          <div class="space-y-2">
            <Label for="ip-name">{{ t('schoolAcademic.academic.periods.form.name') }} <span class="text-red-500">*</span></Label>
            <Input id="ip-name" :model-value="values.name" @update:model-value="(val) => setFieldValue('name', String(val ?? ''))" :placeholder="t('schoolAcademic.academic.periods.form.namePlaceholder')" />
            <p v-if="errors.name" class="text-xs text-red-500">{{ errors.name }}</p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label for="ip-start">{{ t('schoolAcademic.academic.periods.form.startDate') }} <span class="text-red-500">*</span></Label>
              <DateInput id="ip-start" :model-value="values.start_date" @update:model-value="(val) => setFieldValue('start_date', val)" />
              <p v-if="errors.start_date" class="text-xs text-red-500">{{ errors.start_date }}</p>
            </div>
            <div class="space-y-2">
              <Label for="ip-end">{{ t('schoolAcademic.academic.periods.form.endDate') }} <span class="text-red-500">*</span></Label>
              <DateInput id="ip-end" :model-value="values.end_date" @update:model-value="(val) => setFieldValue('end_date', val)" />
              <p v-if="errors.end_date" class="text-xs text-red-500">{{ errors.end_date }}</p>
            </div>
          </div>

          <div class="flex items-center gap-2">
            <input
              id="ip-active"
              type="checkbox"
              :checked="values.is_active"
              @change="(e) => setFieldValue('is_active', (e.target as HTMLInputElement).checked)"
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
  </TableSectionCard>
</template>
