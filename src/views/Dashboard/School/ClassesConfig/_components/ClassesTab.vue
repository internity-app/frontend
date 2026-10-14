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
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '@/components/ui/dialog';
import { Plus, Trash2, Edit, Loader2, Save, X } from 'lucide-vue-next';
import { useSchoolClassesQuery, useSchoolClassDetailQuery } from '@/hooks/School/Classes/schoolClass.queries';
import {
  useCreateSchoolClassMutation,
  useUpdateSchoolClassMutation,
  useDeleteSchoolClassMutation
} from '@/hooks/School/Classes/schoolClass.mutations';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import { useSupervisorsQuery } from '@/hooks/School/Supervisors/supervisor.queries';
import type { ColumnDef } from '@tanstack/vue-table';
import type { SchoolClass } from '@/types/School/Classes/schoolClass';

const { t } = useI18n();
const authStore = useAuthStore();
const pageIndex = ref(1);

const canCreate = computed(() => authStore.hasPermission('classes:create'));
const canUpdate = computed(() => authStore.hasPermission('classes:update'));
const canDelete = computed(() => authStore.hasPermission('classes:delete'));
const filters = ref<{ page: number; search: string; major_id: string; level: string }>({ page: 1, search: '', major_id: 'all', level: 'all' });
const PER_PAGE = 10;
const LEVEL_OPTIONS = ['10', '11', '12', '13'];
const debouncedSearch = useDebounce(toRef(() => filters.value.search), 400);
watch([debouncedSearch, () => filters.value.major_id, () => filters.value.level], () => {
  filters.value.page = 1;
  pageIndex.value = 1;
});
const queryFilters = computed(() => {
  const f: Record<string, string | number> = { page: filters.value.page, per_page: PER_PAGE };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filters.value.major_id !== 'all') f.major_id = Number(filters.value.major_id);
  if (filters.value.level !== 'all') f.level = Number(filters.value.level);
  return f;
});

const hasActiveFilters = computed(() => !!filters.value.search || filters.value.major_id !== 'all' || filters.value.level !== 'all');
const handleResetFilters = () => {
  filters.value = { page: 1, search: '', major_id: 'all', level: 'all' };
  pageIndex.value = 1;
};

const { data, isLoading } = useSchoolClassesQuery(queryFilters);
const { data: majorsData } = useSchoolMajorsListQuery();
/**
 * Store/UpdateClassRequest: wali kelas wajib punya izin classes:read.
 */
const canReadSupervisors = computed(() => authStore.hasPermission('school-users:read'));
const { data: supervisorsData } = useSupervisorsQuery(ref({ per_page: 100, permission: 'classes:read' }), canReadSupervisors);
const { mutate: createClass, isPending: isCreating } = useCreateSchoolClassMutation();
const { mutate: updateClass, isPending: isUpdating } = useUpdateSchoolClassMutation();
const { mutate: deleteClass } = useDeleteSchoolClassMutation();

const majors = computed(() => majorsData.value?.data?.data || []);
const supervisors = computed(() => supervisorsData.value?.data?.data || []);

const isModalOpen = ref(false);
const editingId = ref<number | null>(null);

const schema = computed(() => toTypedSchema(
  z.object({
    major_id: z.string().min(1, t('schoolAcademic.classesConfig.classes.validation.majorRequired')),
    name: z.string().trim().min(1, t('schoolAcademic.classesConfig.classes.validation.nameRequired')).max(100, t('schoolAcademic.classesConfig.classes.validation.nameMax')),
    level: z.enum(['10', '11', '12', '13'], { message: t('schoolAcademic.classesConfig.classes.validation.levelRequired') }),
    homeroom_teacher_id: z.string().optional(),
  })
));

const { handleSubmit: submitForm, errors, resetForm, values, setFieldValue } = useForm({
  validationSchema: schema,
  initialValues: { major_id: '', name: '', level: undefined, homeroom_teacher_id: 'none' },
});

const openCreate = () => {
  editingId.value = null;
  resetForm({ values: { major_id: '', name: '', level: undefined, homeroom_teacher_id: 'none' } });
  isModalOpen.value = true;
};

const openEdit = (item: SchoolClass) => {
  editingId.value = item.id;
  isPrefilled.value = false;
  isModalOpen.value = true;
};

const isPrefilled = ref(false);
const { data: detailData, isFetching: isFetchingDetail } = useSchoolClassDetailQuery(editingId);
const isLoadingDetail = computed(() => editingId.value !== null && !isPrefilled.value);
watchEffect(() => {
  const item = detailData.value?.data;
  if (isPrefilled.value || isFetchingDetail.value || !item || item.id !== editingId.value) return;
  resetForm({ values: {
    major_id: item.major ? String(item.major.id) : '',
    name: item.name,
    level: String(item.level) as '10' | '11' | '12' | '13',
    homeroom_teacher_id: item.homeroom_teacher ? String(item.homeroom_teacher.id) : 'none',
  } });
  isPrefilled.value = true;
});

const handleSubmit = submitForm((formValues) => {
  const teacherId = formValues.homeroom_teacher_id;
  const payload = {
    major_id: Number(formValues.major_id),
    name: formValues.name,
    level: Number(formValues.level),
    homeroom_teacher_id: teacherId && teacherId !== 'none' ? Number(teacherId) : null,
  };

  if (editingId.value) {
    updateClass({ id: editingId.value, payload }, {
      onSuccess: () => { isModalOpen.value = false; }
    });
  } else {
    createClass(payload, {
      onSuccess: () => { isModalOpen.value = false; }
    });
  }
});

const handleDelete = async (id: number) => {
  if (await confirmDialog({ title: t('ui.confirm.title'), message: t('schoolAcademic.classesConfig.classes.confirmDelete') })) {
    deleteClass(id);
  }
};

const columns = computed<ColumnDef<SchoolClass>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolAcademic.classesConfig.classes.columns.no')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * 10 + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    accessorKey: 'name',
    header: t('schoolAcademic.classesConfig.classes.columns.name'),
    cell: ({ row }) => h('span', { class: 'font-medium text-slate-800' }, row.original.name)
  },
  {
    accessorKey: 'level',
    header: t('schoolAcademic.classesConfig.classes.columns.level'),
    cell: ({ row }) => h(Badge, { variant: 'outline' }, () => t('schoolAcademic.classesConfig.classes.levelLabel', { level: row.original.level }))
  },
  {
    id: 'major',
    header: t('schoolAcademic.classesConfig.classes.columns.major'),
    cell: ({ row }) => h('span', { class: 'text-slate-600' },
      row.original.major?.name || '—'
    )
  },
  {
    id: 'homeroom_teacher',
    header: t('schoolAcademic.classesConfig.classes.columns.homeroomTeacher'),
    cell: ({ row }) => h('span', { class: 'text-slate-600' },
      row.original.homeroom_teacher?.full_name || '—'
    )
  },
  {
    id: 'actions',
    header: t('schoolAcademic.classesConfig.classes.columns.actions'),
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('schoolAcademic.classesConfig.classes.editTitle'),
          onClick: () => openEdit(row.original)
        }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })),
        canDelete.value && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: t('schoolAcademic.classesConfig.classes.deleteTitle'),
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
      <h3 class="text-base font-bold text-navy-internity">{{ t('schoolAcademic.classesConfig.classes.heading') }}</h3>
      <Button v-if="canCreate" variant="navy" @click="openCreate">
        <Plus class="w-4 h-4" />
        {{ t('schoolAcademic.classesConfig.classes.add') }}
      </Button>
    </div>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Input v-model="filters.search" :placeholder="t('schoolAcademic.classesConfig.classes.searchPlaceholder')" class="w-full" />
        <Select v-model="filters.major_id">
          <SelectTrigger class="w-full">
            <SelectValue :placeholder="t('schoolAcademic.classesConfig.classes.filters.major')" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{{ t('schoolAcademic.classesConfig.classes.filters.allMajors') }}</SelectItem>
            <SelectItem v-for="mj in majors" :key="mj.id" :value="String(mj.id)">{{ mj.name }} ({{ mj.code }})</SelectItem>
          </SelectContent>
        </Select>
        <Select v-model="filters.level">
          <SelectTrigger class="w-full">
            <SelectValue :placeholder="t('schoolAcademic.classesConfig.classes.filters.level')" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{{ t('schoolAcademic.classesConfig.classes.filters.allLevels') }}</SelectItem>
            <SelectItem v-for="lvl in LEVEL_OPTIONS" :key="lvl" :value="lvl">{{ t('schoolAcademic.classesConfig.classes.levelLabel', { level: lvl }) }}</SelectItem>
          </SelectContent>
        </Select>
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
          <DialogTitle>{{ editingId ? t('schoolAcademic.classesConfig.classes.editTitle') : t('schoolAcademic.classesConfig.classes.add') }}</DialogTitle>
          <DialogDescription>
            {{ editingId ? t('schoolAcademic.classesConfig.classes.dialog.editDesc') : t('schoolAcademic.classesConfig.classes.dialog.addDesc') }}
          </DialogDescription>
        </DialogHeader>

        <div v-if="isLoadingDetail" class="flex justify-center py-8"><Loader2 class="w-6 h-6 animate-spin text-teal-600" /></div>
        <form v-else @submit.prevent="handleSubmit" class="space-y-4">
          <div class="space-y-2">
            <Label for="cl-major">{{ t('schoolAcademic.classesConfig.classes.form.major') }} <span class="text-red-500">*</span></Label>
            <Select :model-value="values.major_id" @update:model-value="(val) => setFieldValue('major_id', String(val ?? ''))">
              <SelectTrigger>
                <SelectValue :placeholder="t('schoolAcademic.classesConfig.classes.form.majorPlaceholder')" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem
                  v-for="mj in majors"
                  :key="mj.id"
                  :value="String(mj.id)"
                >
                  {{ mj.name }} ({{ mj.code }})
                </SelectItem>
              </SelectContent>
            </Select>
            <p v-if="errors.major_id" class="text-xs text-red-500">{{ errors.major_id }}</p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label for="cl-name">{{ t('schoolAcademic.classesConfig.classes.form.name') }} <span class="text-red-500">*</span></Label>
              <Input id="cl-name" :model-value="values.name" @update:model-value="(val) => setFieldValue('name', String(val ?? ''))" :placeholder="t('schoolAcademic.classesConfig.classes.form.namePlaceholder')" />
              <p v-if="errors.name" class="text-xs text-red-500">{{ errors.name }}</p>
            </div>
            <div class="space-y-2">
              <Label for="cl-level">{{ t('schoolAcademic.classesConfig.classes.form.level') }} <span class="text-red-500">*</span></Label>
              <Select :model-value="values.level" @update:model-value="(val) => setFieldValue('level', String(val ?? '') as '10' | '11' | '12' | '13')">
                <SelectTrigger>
                  <SelectValue :placeholder="t('schoolAcademic.classesConfig.classes.form.levelPlaceholder')" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem v-for="lvl in LEVEL_OPTIONS" :key="lvl" :value="lvl">{{ t('schoolAcademic.classesConfig.classes.levelLabel', { level: lvl }) }}</SelectItem>
                </SelectContent>
              </Select>
              <p v-if="errors.level" class="text-xs text-red-500">{{ errors.level }}</p>
            </div>
          </div>

          <div class="space-y-2">
            <Label for="cl-teacher">{{ t('schoolAcademic.classesConfig.classes.form.homeroomTeacher') }}</Label>
            <Select :model-value="values.homeroom_teacher_id" @update:model-value="(val) => setFieldValue('homeroom_teacher_id', String(val ?? 'none'))">
              <SelectTrigger>
                <SelectValue :placeholder="t('schoolAcademic.classesConfig.classes.form.homeroomPlaceholder')" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">{{ t('schoolAcademic.classesConfig.classes.form.none') }}</SelectItem>
                <SelectItem
                  v-for="sv in supervisors"
                  :key="sv.id"
                  :value="String(sv.id)"
                >
                  {{ sv.full_name }} ({{ sv.employee_number }})
                </SelectItem>
              </SelectContent>
            </Select>
            <p v-if="errors.homeroom_teacher_id" class="text-xs text-red-500">{{ errors.homeroom_teacher_id }}</p>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" @click="isModalOpen = false">
              <X class="w-4 h-4" />
              {{ t('common.actions.cancel') }}
            </Button>
            <Button type="submit" variant="navy" :disabled="isCreating || isUpdating">
              <Loader2 v-if="isCreating || isUpdating" class="w-4 h-4 animate-spin" />
              <Save v-else class="w-4 h-4" />
              {{ editingId ? t('common.actions.save') : t('schoolAcademic.classesConfig.classes.submitAdd') }}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  </div>
</template>
