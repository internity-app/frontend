<script setup lang="ts">
import { confirmThen } from '@/lib/confirm';
import { ref, computed, toRef, watch, watchEffect } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import SearchInput from '@/components/shared/SearchInput.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '@/components/ui/dialog';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { Plus, Trash2, Edit, Loader2, Save, X } from '@lucide/vue';
import { useAcademicYearsQuery, useAcademicYearDetailQuery } from '@/hooks/School/Academic/academic.queries';
import {
  useCreateAcademicYearMutation,
  useUpdateAcademicYearMutation,
  useDeleteAcademicYearMutation
} from '@/hooks/School/Academic/academic.mutations';
import type { AcademicYear, CreateAcademicYearPayload } from '@/types/School/Academic/academic';

const { t } = useI18n();
const authStore = useAuthStore();
const { pageIndex, perPage, resetPage, handlePageChange } = usePagination();

const canCreate = computed(() => authStore.hasPermission('academic-years:create'));
const canUpdate = computed(() => authStore.hasPermission('academic-years:update'));
const canDelete = computed(() => authStore.hasPermission('academic-years:delete'));
const filters = ref<{ search: string }>({ search: '' });
const debouncedSearch = useDebounce(toRef(() => String(filters.value.search ?? '')), 400);
watch(debouncedSearch, resetPage);
const queryFilters = computed(() => {
  const f: Record<string, string | number> = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  return f;
});

const hasActiveFilters = computed(() => !!filters.value.search);
const handleResetFilters = () => {
  filters.value = { search: '' };
  resetPage();
};

const { data, isLoading } = useAcademicYearsQuery(queryFilters);
const items = computed<AcademicYear[]>(() => data.value?.data?.data ?? []);
const { mutate: createYear, isPending: isCreating } = useCreateAcademicYearMutation();
const { mutate: updateYear, isPending: isUpdating } = useUpdateAcademicYearMutation();
const { mutate: deleteYear } = useDeleteAcademicYearMutation();

const isModalOpen = ref(false);
const editingId = ref<number | null>(null);

const schema = computed(() =>
  z.object({
    name: z.string().trim().min(1, t('schoolAcademic.academic.years.validation.nameRequired')).max(100, t('schoolAcademic.academic.years.validation.nameMax')),
    is_active: z.boolean().optional(),
  })
);

const { handleSubmit: submitForm, resetForm, values } = useZodForm({
  schema,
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

const handleDelete = (id: number) => {
  confirmThen({ title: t('ui.confirm.title'), message: t('schoolAcademic.academic.years.confirmDelete') }, () => deleteYear(id));
};
</script>

<template>
  <div>
    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4 flex flex-col gap-4">
        <h3 class="text-lg font-bold text-navy-internity">{{ t('schoolAcademic.academic.years.heading') }}</h3>
        <div class="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div class="min-w-0 flex-1">
            <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
              <SearchInput v-model="filters.search" :placeholder="t('schoolAcademic.academic.years.searchPlaceholder')" />
            </FilterContainer>
          </div>
          <div v-if="canCreate" class="flex shrink-0 items-center justify-end gap-2">
            <Button variant="navy" @click="openCreate">
              <Plus class="w-4 h-4" />
              {{ t('schoolAcademic.academic.years.add') }}
            </Button>
          </div>
        </div>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('schoolAcademic.academic.years.columns.no') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.academic.years.columns.name') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.academic.years.columns.status') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.academic.years.columns.actions') }}</TableHead>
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
                  <Badge :variant="row.is_active ? 'successSoft' : 'neutralSoft'" class="font-semibold">
                    {{ row.is_active ? t('schoolAcademic.academic.years.status.active') : t('schoolAcademic.academic.years.status.inactive') }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      v-if="canUpdate"
                      variant="outline"
                      size="icon-sm"
                      :title="t('schoolAcademic.academic.years.editTitle')"
                      @click="openEdit(row)"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canDelete"
                      variant="destructive"
                      size="icon-sm"
                      :title="t('schoolAcademic.academic.years.deleteTitle')"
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
            <Input id="ay-name" :model-value="values.name" @update:model-value="(val) => (values.name = String(val ?? ''))" :placeholder="t('schoolAcademic.academic.years.form.namePlaceholder')" />
          </div>

          <div class="flex items-center gap-2">
            <input
              id="ay-active"
              type="checkbox"
              :checked="values.is_active"
              @change="(e) => (values.is_active = (e.target as HTMLInputElement).checked)"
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
