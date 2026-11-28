<script setup lang="ts">
import { confirmThen } from '@/lib/confirm';
import { ref, computed, toRef, watch, watchEffect } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import { Badge } from '@/components/ui/badge';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import SearchInput from '@/components/shared/SearchInput.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { Edit, Loader2, Plus, Save, Trash2, X } from '@lucide/vue';
import { useSkillProgramDetailQuery, useSkillProgramsQuery } from '@/hooks/School/SkillPrograms/skillProgram.queries';
import {
  useCreateSkillProgramMutation,
  useDeleteSkillProgramMutation,
  useUpdateSkillProgramMutation,
} from '@/hooks/School/SkillPrograms/skillProgram.mutations';
import type { CreateSkillProgramPayload, SkillProgram, SkillProgramFilters } from '@/types/School/SkillPrograms/skillProgram';

const { t } = useI18n();
const authStore = useAuthStore();
const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();

const canCreate = computed(() => authStore.hasPermission('classes:create'));
const canUpdate = computed(() => authStore.hasPermission('classes:update'));
const canDelete = computed(() => authStore.hasPermission('classes:delete'));

const filters = ref<{ search: string }>({ search: '' });
const debouncedSearch = useDebounce(toRef(() => String(filters.value.search ?? '')), 400);
watch(debouncedSearch, resetPage);

const queryFilters = computed<SkillProgramFilters>(() => {
  const f: SkillProgramFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  return f;
});

const hasActiveFilters = computed(() => !!filters.value.search);
const handleResetFilters = () => {
  filters.value = { search: '' };
  resetPage();
};

const { data, isLoading } = useSkillProgramsQuery(queryFilters);
const items = computed<SkillProgram[]>(() => data.value?.data?.data ?? []);
const { mutate: createSkillProgram, isPending: isCreating } = useCreateSkillProgramMutation();
const { mutate: updateSkillProgram, isPending: isUpdating } = useUpdateSkillProgramMutation();
const { mutate: deleteSkillProgram } = useDeleteSkillProgramMutation();

const isModalOpen = ref(false);
const editingId = ref<number | null>(null);
const isPrefilled = ref(false);

const schema = computed(() =>
  z.object({
    code: z
      .string()
      .trim()
      .min(1, t('schoolAcademic.classesConfig.skillPrograms.validation.codeRequired'))
      .max(20, t('schoolAcademic.classesConfig.skillPrograms.validation.codeMax')),
    name: z
      .string()
      .trim()
      .min(1, t('schoolAcademic.classesConfig.skillPrograms.validation.nameRequired'))
      .max(100, t('schoolAcademic.classesConfig.skillPrograms.validation.nameMax')),
    description: z.string().optional(),
  }),
);

const { handleSubmit: submitForm, resetForm, values } = useZodForm({
  schema,
  initialValues: { code: '', name: '', description: '' },
});

const openCreate = () => {
  editingId.value = null;
  resetForm({ values: { code: '', name: '', description: '' } });
  isModalOpen.value = true;
};

const openEdit = (item: SkillProgram) => {
  if (editingId.value === item.id && isDetailError.value) refetchDetail();
  editingId.value = item.id;
  isPrefilled.value = false;
  isModalOpen.value = true;
};

const { data: detailData, isFetching: isFetchingDetail, isError: isDetailError, refetch: refetchDetail } = useSkillProgramDetailQuery(editingId);
const isLoadingDetail = computed(() => editingId.value !== null && !isPrefilled.value);
watch(() => isDetailError.value && !isFetchingDetail.value, (failed) => {
  if (failed && isLoadingDetail.value) isModalOpen.value = false;
});
watchEffect(() => {
  const item = detailData.value?.data;
  if (isPrefilled.value || isFetchingDetail.value || !item || item.id !== editingId.value) return;
  resetForm({
    values: {
      code: item.code,
      name: item.name,
      description: item.description ?? '',
    },
  });
  isPrefilled.value = true;
});

const handleSubmit = submitForm((formValues) => {
  const payload: CreateSkillProgramPayload = {
    code: formValues.code.trim(),
    name: formValues.name.trim(),
    description: formValues.description?.trim() || null,
  };

  if (editingId.value) {
    updateSkillProgram(
      { id: editingId.value, payload },
      {
        onSuccess: () => {
          isModalOpen.value = false;
        },
      },
    );
  } else {
    createSkillProgram(payload, {
      onSuccess: () => {
        isModalOpen.value = false;
      },
    });
  }
});

const handleDelete = (id: number) => {
  confirmThen(
    { title: t('ui.confirm.title'), message: t('schoolAcademic.classesConfig.skillPrograms.confirmDelete') },
    () => deleteSkillProgram(id),
  );
};
</script>

<template>
  <div>
    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4 flex flex-col gap-4">
        <h3 class="text-lg font-bold text-navy-internity">{{ t('schoolAcademic.classesConfig.skillPrograms.heading') }}</h3>
        <div class="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div class="min-w-0 flex-1">
            <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
              <SearchInput v-model="filters.search" :placeholder="t('schoolAcademic.classesConfig.skillPrograms.searchPlaceholder')" />
            </FilterContainer>
          </div>
          <div v-if="canCreate" class="flex shrink-0 items-center justify-end gap-2">
            <Button variant="navy" @click="openCreate">
              <Plus class="w-4 h-4" />
              {{ t('schoolAcademic.classesConfig.skillPrograms.add') }}
            </Button>
          </div>
        </div>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('schoolAcademic.classesConfig.skillPrograms.columns.no') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.classesConfig.skillPrograms.columns.code') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.classesConfig.skillPrograms.columns.name') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.classesConfig.skillPrograms.columns.description') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.classesConfig.skillPrograms.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <Badge variant="neutralSoft" class="font-semibold text-navy-internity">{{ row.code }}</Badge>
                </TableCell>
                <TableCell>
                  <span class="font-semibold text-navy-internity">{{ row.name }}</span>
                </TableCell>
                <TableCell>
                  <span class="line-clamp-2 text-slate-600">{{ row.description || '—' }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      v-if="canUpdate"
                      variant="outline"
                      size="icon-sm"
                      :title="t('schoolAcademic.classesConfig.skillPrograms.editTitle')"
                      @click="openEdit(row)"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canDelete"
                      variant="destructive"
                      size="icon-sm"
                      :title="t('schoolAcademic.classesConfig.skillPrograms.deleteTitle')"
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

    <Dialog :open="isModalOpen" @update:open="isModalOpen = $event">
      <DialogContent class="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {{ editingId ? t('schoolAcademic.classesConfig.skillPrograms.editTitle') : t('schoolAcademic.classesConfig.skillPrograms.add') }}
          </DialogTitle>
          <DialogDescription>
            {{ editingId ? t('schoolAcademic.classesConfig.skillPrograms.dialog.editDesc') : t('schoolAcademic.classesConfig.skillPrograms.dialog.addDesc') }}
          </DialogDescription>
        </DialogHeader>

        <div v-if="isLoadingDetail" class="flex justify-center py-8"><Loader2 class="w-6 h-6 animate-spin text-teal-internity" /></div>
        <form v-else @submit.prevent="handleSubmit" class="space-y-4">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label for="sp-code">{{ t('schoolAcademic.classesConfig.skillPrograms.form.code') }} <span class="text-red-500">*</span></Label>
              <Input
                id="sp-code"
                :model-value="values.code"
                :placeholder="t('schoolAcademic.classesConfig.skillPrograms.form.codePlaceholder')"
                @update:model-value="(val) => (values.code = String(val ?? ''))"
              />
            </div>
            <div class="space-y-2">
              <Label for="sp-name">{{ t('schoolAcademic.classesConfig.skillPrograms.form.name') }} <span class="text-red-500">*</span></Label>
              <Input
                id="sp-name"
                :model-value="values.name"
                :placeholder="t('schoolAcademic.classesConfig.skillPrograms.form.namePlaceholder')"
                @update:model-value="(val) => (values.name = String(val ?? ''))"
              />
            </div>
          </div>

          <div class="space-y-2">
            <Label for="sp-desc">{{ t('schoolAcademic.classesConfig.skillPrograms.form.description') }}</Label>
            <Textarea
              id="sp-desc"
              :model-value="values.description ?? ''"
              :placeholder="t('schoolAcademic.classesConfig.skillPrograms.form.descriptionPlaceholder')"
              @update:model-value="(val) => (values.description = String(val ?? ''))"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" @click="isModalOpen = false">
              <X class="w-4 h-4" />
              {{ t('common.actions.cancel') }}
            </Button>
            <Button type="submit" variant="navy" :disabled="isCreating || isUpdating">
              <Loader2 v-if="isCreating || isUpdating" class="w-4 h-4 animate-spin" />
              <Save v-else class="w-4 h-4" />
              {{ editingId ? t('common.actions.save') : t('schoolAcademic.classesConfig.skillPrograms.submitAdd') }}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  </div>
</template>
