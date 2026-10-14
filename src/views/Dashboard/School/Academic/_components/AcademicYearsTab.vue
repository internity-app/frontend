<script setup lang="ts">
import { confirmDialog } from '@/lib/confirm';
import { h, ref, computed, toRef, watch, watchEffect } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '@/components/ui/dialog';
import { Plus, Trash2, Edit, Loader2, Save, X } from 'lucide-vue-next';
import { useAcademicYearsQuery, useAcademicYearDetailQuery } from '@/hooks/School/Academic/academic.queries';
import {
  useCreateAcademicYearMutation,
  useUpdateAcademicYearMutation,
  useDeleteAcademicYearMutation
} from '@/hooks/School/Academic/academic.mutations';
import type { ColumnDef } from '@tanstack/vue-table';
import type { AcademicYear, CreateAcademicYearPayload } from '@/types/School/Academic/academic';

const { t } = useI18n();
const authStore = useAuthStore();
const pageIndex = ref(1);

const canCreate = computed(() => authStore.hasPermission('academic-years:create'));
const canUpdate = computed(() => authStore.hasPermission('academic-years:update'));
const canDelete = computed(() => authStore.hasPermission('academic-years:delete'));
const filters = ref<Record<string, string | number>>({ page: 1, search: '' });
const PER_PAGE = 10;
const debouncedSearch = useDebounce(toRef(() => String(filters.value.search ?? '')), 400);
watch(debouncedSearch, () => {
  filters.value.page = 1;
  pageIndex.value = 1;
});
const queryFilters = computed(() => {
  const f: Record<string, string | number> = { page: filters.value.page, per_page: PER_PAGE };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  return f;
});

const hasActiveFilters = computed(() => !!filters.value.search);
const handleResetFilters = () => {
  filters.value = { page: 1, search: '' };
  pageIndex.value = 1;
};

const { data, isLoading } = useAcademicYearsQuery(queryFilters);
const { mutate: createYear, isPending: isCreating } = useCreateAcademicYearMutation();
const { mutate: updateYear, isPending: isUpdating } = useUpdateAcademicYearMutation();
const { mutate: deleteYear } = useDeleteAcademicYearMutation();

const isModalOpen = ref(false);
const editingId = ref<number | null>(null);

const schema = computed(() => toTypedSchema(
  z.object({
    name: z.string().trim().min(1, t('schoolAcademic.academic.years.validation.nameRequired')).max(100, t('schoolAcademic.academic.years.validation.nameMax')),
    is_active: z.boolean().optional(),
  })
));

const { handleSubmit: submitForm, errors, resetForm, values, setFieldValue } = useForm({
  validationSchema: schema,
  initialValues: { name: '', is_active: false },
});

const openCreate = () => {
  editingId.value = null;
  resetForm({ values: { name: '', is_active: false } });
  isModalOpen.value = true;
};

const openEdit = (item: AcademicYear) => {
  editingId.value = item.id;
  isPrefilled.value = false;
  isModalOpen.value = true;
};

const isPrefilled = ref(false);
const { data: detailData, isFetching: isFetchingDetail } = useAcademicYearDetailQuery(editingId);
const isLoadingDetail = computed(() => editingId.value !== null && !isPrefilled.value);
watchEffect(() => {
  const item = detailData.value?.data;
  if (isPrefilled.value || isFetchingDetail.value || !item || item.id !== editingId.value) return;
  resetForm({ values: { name: item.name, is_active: item.is_active } });
  isPrefilled.value = true;
});

const handleSubmit = submitForm((formValues) => {
  const payload: CreateAcademicYearPayload = {
    name: formValues.name,
    is_active: formValues.is_active ?? false,
  };
  if (editingId.value) {
    updateYear({ id: editingId.value, payload }, {
      onSuccess: () => { isModalOpen.value = false; }
    });
  } else {
    createYear(payload, {
      onSuccess: () => { isModalOpen.value = false; }
    });
  }
});

const handleDelete = async (id: number) => {
  if (await confirmDialog({ title: t('ui.confirm.title'), message: t('schoolAcademic.academic.years.confirmDelete') })) {
    deleteYear(id);
  }
};

const columns = computed<ColumnDef<AcademicYear>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolAcademic.academic.years.columns.no')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * 10 + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    accessorKey: 'name',
    header: t('schoolAcademic.academic.years.columns.name'),
    cell: ({ row }) => h('span', { class: 'font-medium text-slate-800' }, row.original.name)
  },
  {
    accessorKey: 'is_active',
    header: t('schoolAcademic.academic.years.columns.status'),
    cell: ({ row }) => h(Badge, {
      variant: row.original.is_active ? 'success' : 'secondary'
    }, () => row.original.is_active ? t('schoolAcademic.academic.years.status.active') : t('schoolAcademic.academic.years.status.inactive'))
  },
  {
    id: 'actions',
    header: t('schoolAcademic.academic.years.columns.actions'),
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('schoolAcademic.academic.years.editTitle'),
          onClick: () => openEdit(row.original)
        }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })),
        canDelete.value && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: t('schoolAcademic.academic.years.deleteTitle'),
          onClick: () => handleDelete(row.original.id)
        }, () => h(Trash2, { class: 'w-4 h-4' }))
      ]);
    }
  }
]);

const handlePageChange = (newPage: number) => {
  filters.value.page = newPage;
  pageIndex.value = newPage;
};
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-5 py-4 shadow-sm">
      <h3 class="text-base font-bold text-navy-internity">{{ t('schoolAcademic.academic.years.heading') }}</h3>
      <Button v-if="canCreate" variant="navy" @click="openCreate">
        <Plus class="w-4 h-4" />
        {{ t('schoolAcademic.academic.years.add') }}
      </Button>
    </div>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex-1">
        <Input v-model="filters.search" :placeholder="t('schoolAcademic.academic.years.searchPlaceholder')" class="w-full" />
      </div>
    </FilterContainer>

    <BaseTable
      :columns="columns"
      :data="data?.data?.data || []"
      :is-loading="isLoading"
      :page-index="pageIndex"
      :page-count="data?.data?.meta?.last_page || 1"
      :total-data="data?.data?.meta?.total"
      :per-page="10"
      :can-previous-page="pageIndex > 1"
      :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
      @update:page-index="handlePageChange"
    />

    <Dialog :open="isModalOpen" @update:open="isModalOpen = $event">
      <DialogContent class="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{{ editingId ? t('schoolAcademic.academic.years.editTitle') : t('schoolAcademic.academic.years.add') }}</DialogTitle>
          <DialogDescription>
            {{ editingId ? t('schoolAcademic.academic.years.dialog.editDesc') : t('schoolAcademic.academic.years.dialog.addDesc') }}
          </DialogDescription>
        </DialogHeader>

        <div v-if="isLoadingDetail" class="flex justify-center py-8"><Loader2 class="w-6 h-6 animate-spin text-teal-600" /></div>
        <form v-else @submit.prevent="handleSubmit" class="space-y-4">
          <div class="space-y-2">
            <Label for="ay-name">{{ t('schoolAcademic.academic.years.form.name') }} <span class="text-red-500">*</span></Label>
            <Input id="ay-name" :model-value="values.name" @update:model-value="(val) => setFieldValue('name', String(val ?? ''))" :placeholder="t('schoolAcademic.academic.years.form.namePlaceholder')" />
            <p v-if="errors.name" class="text-xs text-red-500">{{ errors.name }}</p>
          </div>

          <div class="flex items-center gap-2">
            <input
              id="ay-active"
              type="checkbox"
              :checked="values.is_active"
              @change="(e) => setFieldValue('is_active', (e.target as HTMLInputElement).checked)"
              class="h-4 w-4 rounded border-slate-300 text-teal-internity focus:ring-teal-internity"
            />
            <Label for="ay-active" class="cursor-pointer">{{ t('schoolAcademic.academic.years.form.activeLabel') }}</Label>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" @click="isModalOpen = false">
              <X class="w-4 h-4" />
              {{ t('common.actions.cancel') }}
            </Button>
            <Button type="submit" variant="navy" :disabled="isCreating || isUpdating">
              <Loader2 v-if="isCreating || isUpdating" class="w-4 h-4 animate-spin" />
              <Save v-else class="w-4 h-4" />
              {{ editingId ? t('common.actions.save') : t('schoolAcademic.academic.years.submitAdd') }}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  </div>
</template>
