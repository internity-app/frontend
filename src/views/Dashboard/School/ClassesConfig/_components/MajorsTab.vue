<script setup lang="ts">
import { confirmDialog } from '@/lib/confirm';
import { h, ref, computed, toRef, watch, watchEffect } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import { Badge } from '@/components/ui/badge';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '@/components/ui/dialog';
import { Plus, Trash2, Edit, Loader2, Save, X } from 'lucide-vue-next';
import { useSchoolMajorsQuery, useMajorDetailQuery } from '@/hooks/School/Majors/major.queries';
import {
  useCreateMajorMutation,
  useUpdateMajorMutation,
  useDeleteMajorMutation
} from '@/hooks/School/Majors/major.mutations';
import { useSupervisorsQuery } from '@/hooks/School/Supervisors/supervisor.queries';
import type { ColumnDef } from '@tanstack/vue-table';
import type { Major, CreateMajorPayload } from '@/types/School/Majors/major';

const { t } = useI18n();
const authStore = useAuthStore();
const pageIndex = ref(1);

const canCreate = computed(() => authStore.hasPermission('classes:create'));
const canUpdate = computed(() => authStore.hasPermission('classes:update'));
const canDelete = computed(() => authStore.hasPermission('classes:delete'));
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

const { data, isLoading } = useSchoolMajorsQuery(queryFilters);
/**
 * Store/UpdateMajorRequest: kepala program wajib punya izin school-assessment-templates:create.
 */
const canReadSupervisors = computed(() => authStore.hasPermission('school-users:read'));
const { data: supervisorsData } = useSupervisorsQuery(ref({ per_page: 100, permission: 'school-assessment-templates:create' }), canReadSupervisors);
const { mutate: createMajor, isPending: isCreating } = useCreateMajorMutation();
const { mutate: updateMajor, isPending: isUpdating } = useUpdateMajorMutation();
const { mutate: deleteMajor } = useDeleteMajorMutation();

const supervisors = computed(() => supervisorsData.value?.data?.data || []);

const isModalOpen = ref(false);
const editingId = ref<number | null>(null);

const schema = computed(() => toTypedSchema(
  z.object({
    code: z.string().trim().min(1, t('schoolAcademic.classesConfig.majors.validation.codeRequired')).max(20, t('schoolAcademic.classesConfig.majors.validation.codeMax')),
    name: z.string().trim().min(1, t('schoolAcademic.classesConfig.majors.validation.nameRequired')).max(100, t('schoolAcademic.classesConfig.majors.validation.nameMax')),
    description: z.string().optional(),
    head_of_major_id: z.string().optional(),
  })
));

const { handleSubmit: submitForm, errors, resetForm, values, setFieldValue } = useForm({
  validationSchema: schema,
  initialValues: { code: '', name: '', description: '', head_of_major_id: 'none' },
});

const openCreate = () => {
  editingId.value = null;
  resetForm({ values: { code: '', name: '', description: '', head_of_major_id: 'none' } });
  isModalOpen.value = true;
};

const openEdit = (item: Major) => {
  editingId.value = item.id;
  isPrefilled.value = false;
  isModalOpen.value = true;
};

const isPrefilled = ref(false);
const { data: detailData, isFetching: isFetchingDetail } = useMajorDetailQuery(editingId);
const isLoadingDetail = computed(() => editingId.value !== null && !isPrefilled.value);
watchEffect(() => {
  const item = detailData.value?.data;
  if (isPrefilled.value || isFetchingDetail.value || !item || item.id !== editingId.value) return;
  resetForm({ values: {
    code: item.code,
    name: item.name,
    description: item.description ?? '',
    head_of_major_id: item.head_of_major ? String(item.head_of_major.id) : 'none',
  } });
  isPrefilled.value = true;
});

const handleSubmit = submitForm((formValues) => {
  const headId = formValues.head_of_major_id;
  const payload: CreateMajorPayload = {
    code: formValues.code,
    name: formValues.name,
    description: formValues.description?.trim() || null,
    head_of_major_id: headId && headId !== 'none' ? Number(headId) : null,
  };

  if (editingId.value) {
    updateMajor({ id: editingId.value, payload }, {
      onSuccess: () => { isModalOpen.value = false; }
    });
  } else {
    createMajor(payload, {
      onSuccess: () => { isModalOpen.value = false; }
    });
  }
});

const handleDelete = async (id: number) => {
  if (await confirmDialog({ title: t('ui.confirm.title'), message: t('schoolAcademic.classesConfig.majors.confirmDelete') })) {
    deleteMajor(id);
  }
};

const columns = computed<ColumnDef<Major>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolAcademic.classesConfig.majors.columns.no')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * 10 + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    accessorKey: 'code',
    header: t('schoolAcademic.classesConfig.majors.columns.code'),
    cell: ({ row }) => h(Badge, { variant: 'secondary', class: 'font-mono' }, () => row.original.code)
  },
  {
    accessorKey: 'name',
    header: t('schoolAcademic.classesConfig.majors.columns.name'),
    cell: ({ row }) => h('span', { class: 'font-medium text-slate-800' }, row.original.name)
  },
  {
    id: 'head_of_major',
    header: t('schoolAcademic.classesConfig.majors.columns.headOfMajor'),
    cell: ({ row }) => h('span', { class: 'text-slate-600' },
      row.original.head_of_major?.full_name || '—'
    )
  },
  {
    id: 'actions',
    header: t('schoolAcademic.classesConfig.majors.columns.actions'),
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('schoolAcademic.classesConfig.majors.editTitle'),
          onClick: () => openEdit(row.original)
        }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })),
        canDelete.value && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: t('schoolAcademic.classesConfig.majors.deleteTitle'),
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
      <h3 class="text-base font-bold text-navy-internity">{{ t('schoolAcademic.classesConfig.majors.heading') }}</h3>
      <Button v-if="canCreate" variant="navy" @click="openCreate">
        <Plus class="w-4 h-4" />
        {{ t('schoolAcademic.classesConfig.majors.add') }}
      </Button>
    </div>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex-1">
        <Input v-model="filters.search" :placeholder="t('schoolAcademic.classesConfig.majors.searchPlaceholder')" class="w-full" />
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
      <DialogContent class="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{{ editingId ? t('schoolAcademic.classesConfig.majors.editTitle') : t('schoolAcademic.classesConfig.majors.add') }}</DialogTitle>
          <DialogDescription>
            {{ editingId ? t('schoolAcademic.classesConfig.majors.dialog.editDesc') : t('schoolAcademic.classesConfig.majors.dialog.addDesc') }}
          </DialogDescription>
        </DialogHeader>

        <div v-if="isLoadingDetail" class="flex justify-center py-8"><Loader2 class="w-6 h-6 animate-spin text-teal-600" /></div>
        <form v-else @submit.prevent="handleSubmit" class="space-y-4">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label for="mj-code">{{ t('schoolAcademic.classesConfig.majors.form.code') }} <span class="text-red-500">*</span></Label>
              <Input id="mj-code" :model-value="values.code" @update:model-value="(val) => setFieldValue('code', String(val ?? ''))" :placeholder="t('schoolAcademic.classesConfig.majors.form.codePlaceholder')" />
              <p v-if="errors.code" class="text-xs text-red-500">{{ errors.code }}</p>
            </div>
            <div class="space-y-2">
              <Label for="mj-name">{{ t('schoolAcademic.classesConfig.majors.form.name') }} <span class="text-red-500">*</span></Label>
              <Input id="mj-name" :model-value="values.name" @update:model-value="(val) => setFieldValue('name', String(val ?? ''))" :placeholder="t('schoolAcademic.classesConfig.majors.form.namePlaceholder')" />
              <p v-if="errors.name" class="text-xs text-red-500">{{ errors.name }}</p>
            </div>
          </div>

          <div class="space-y-2">
            <Label for="mj-desc">{{ t('schoolAcademic.classesConfig.majors.form.description') }}</Label>
            <Textarea id="mj-desc" :model-value="values.description ?? ''" @update:model-value="(val) => setFieldValue('description', String(val ?? ''))" :placeholder="t('schoolAcademic.classesConfig.majors.form.descriptionPlaceholder')" />
          </div>

          <div class="space-y-2">
            <Label for="mj-head">{{ t('schoolAcademic.classesConfig.majors.form.headOfMajor') }}</Label>
            <Select :model-value="values.head_of_major_id" @update:model-value="(val) => setFieldValue('head_of_major_id', String(val ?? 'none'))">
              <SelectTrigger>
                <SelectValue :placeholder="t('schoolAcademic.classesConfig.majors.form.headPlaceholder')" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">{{ t('schoolAcademic.classesConfig.majors.form.none') }}</SelectItem>
                <SelectItem
                  v-for="sv in supervisors"
                  :key="sv.id"
                  :value="String(sv.id)"
                >
                  {{ sv.full_name }} ({{ sv.employee_number }})
                </SelectItem>
              </SelectContent>
            </Select>
            <p v-if="errors.head_of_major_id" class="text-xs text-red-500">{{ errors.head_of_major_id }}</p>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" @click="isModalOpen = false">
              <X class="w-4 h-4" />
              {{ t('common.actions.cancel') }}
            </Button>
            <Button type="submit" variant="navy" :disabled="isCreating || isUpdating">
              <Loader2 v-if="isCreating || isUpdating" class="w-4 h-4 animate-spin" />
              <Save v-else class="w-4 h-4" />
              {{ editingId ? t('common.actions.save') : t('schoolAcademic.classesConfig.majors.submitAdd') }}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  </div>
</template>
