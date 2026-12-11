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
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '@/components/ui/dialog';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { Plus, Trash2, Edit, Loader2, Save, X } from '@lucide/vue';
import { useSchoolClassesQuery, useSchoolClassDetailQuery } from '@/hooks/School/Classes/schoolClass.queries';
import {
  useCreateSchoolClassMutation,
  useUpdateSchoolClassMutation,
  useDeleteSchoolClassMutation
} from '@/hooks/School/Classes/schoolClass.mutations';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { useSupervisorsQuery } from '@/hooks/School/Supervisors/supervisor.queries';
import type { SupervisorFilters } from '@/types/School/Supervisors/supervisor';
import type { MajorFilters } from '@/types/School/Majors/major';
import type { SchoolClass } from '@/types/School/Classes/schoolClass';

const { t } = useI18n();
const authStore = useAuthStore();
const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();

const canCreate = computed(() => authStore.hasPermission('classes:create'));
const canUpdate = computed(() => authStore.hasPermission('classes:update'));
const canDelete = computed(() => authStore.hasPermission('classes:delete'));
const canReadSupervisors = computed(() => authStore.hasPermission('school-users:read'));
const filters = ref<{ search: string; major_id: number | null; level: string }>({ search: '', major_id: null, level: 'all' });
const LEVEL_OPTIONS = ['10', '11', '12', '13'];
const debouncedSearch = useDebounce(toRef(() => filters.value.search), 400);
watch([debouncedSearch, () => filters.value.major_id, () => filters.value.level], resetPage);
const queryFilters = computed(() => {
  const f: Record<string, string | number> = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filters.value.major_id !== null) f.major_id = filters.value.major_id;
  if (filters.value.level !== 'all') f.level = Number(filters.value.level);
  return f;
});

const hasActiveFilters = computed(() => !!filters.value.search || filters.value.major_id !== null || filters.value.level !== 'all');
const handleResetFilters = () => {
  filters.value = { search: '', major_id: null, level: 'all' };
  resetPage();
};

const { data, isLoading } = useSchoolClassesQuery(queryFilters);
const items = computed<SchoolClass[]>(() => data.value?.data?.data ?? []);
const majorSearch = ref('');
const majorFilters = computed<MajorFilters>(() => ({ per_page: 20, search: majorSearch.value || undefined }));
const { data: majorsData, isFetching: isFetchingMajors } = useSchoolMajorsListQuery(undefined, majorFilters);
const supervisorSearch = ref('');
const supervisorFilters = computed<SupervisorFilters>(() => ({
  per_page: 20,
  permission: 'classes:read',
  search: supervisorSearch.value || undefined
}));
const { data: supervisorsData, isFetching: isFetchingSupervisors } = canReadSupervisors.value ? useSupervisorsQuery(supervisorFilters) : { data: ref(undefined), isFetching: ref(false) };
const { mutate: createClass, isPending: isCreating } = useCreateSchoolClassMutation();
const { mutate: updateClass, isPending: isUpdating } = useUpdateSchoolClassMutation();
const { mutate: deleteClass } = useDeleteSchoolClassMutation();

const majorOptions = computed(() => (majorsData.value?.data?.data ?? []).map((mj) => ({ value: mj.id, label: `${mj.name} (${mj.code})` })));
const supervisorOptions = computed(() => (supervisorsData.value?.data?.data ?? []).map((sv) => ({
  value: sv.id,
  label: `${sv.full_name ?? ''} (${sv.employee_number})`
})));

const isModalOpen = ref(false);
const editingId = ref<number | null>(null);

const schema = computed(() =>
  z.object({
    major_id: z.string().min(1, t('schoolAcademic.classesConfig.classes.validation.majorRequired')),
    name: z.string().trim().min(1, t('schoolAcademic.classesConfig.classes.validation.nameRequired')).max(100, t('schoolAcademic.classesConfig.classes.validation.nameMax')),
    level: z.enum(['10', '11', '12', '13'], { message: t('schoolAcademic.classesConfig.classes.validation.levelRequired') }),
    homeroom_teacher_id: z.string().optional(),
  })
);

const { handleSubmit: submitForm, resetForm, values } = useZodForm({
  schema,
  initialValues: { major_id: '', name: '', level: undefined, homeroom_teacher_id: 'none' },
});

const openCreate = () => {
  editingId.value = null;
  resetForm({ values: { major_id: '', name: '', level: undefined, homeroom_teacher_id: 'none' } });
  isModalOpen.value = true;
};

const openEdit = (item: SchoolClass) => {
  if (editingId.value === item.id && isDetailError.value) refetchDetail();
  editingId.value = item.id;
  isPrefilled.value = false;
  isModalOpen.value = true;
};

const isPrefilled = ref(false);
const { data: detailData, isFetching: isFetchingDetail, isError: isDetailError, refetch: refetchDetail } = useSchoolClassDetailQuery(editingId);
const isLoadingDetail = computed(() => editingId.value !== null && !isPrefilled.value);
watch(() => isDetailError.value && !isFetchingDetail.value, (failed) => {
  if (failed && isLoadingDetail.value) isModalOpen.value = false;
});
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

const majorLabel = computed(() => {
  const major = detailData.value?.data?.major;
  return major ? `${major.name} (${major.code})` : '';
});

const homeroomLabel = computed(() => {
  const teacher = detailData.value?.data?.homeroom_teacher;
  return teacher ? `${teacher.full_name ?? ''} (${teacher.employee_number})` : '';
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

const handleDelete = (id: number) => {
  confirmThen({ title: t('ui.confirm.title'), message: t('schoolAcademic.classesConfig.classes.confirmDelete') }, () => deleteClass(id));
};
</script>

<template>
  <div>
    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4 flex flex-col gap-4">
        <h3 class="text-lg font-bold text-navy-internity">{{ t('schoolAcademic.classesConfig.classes.heading') }}</h3>
        <div class="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div class="min-w-0 flex-1">
            <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
              <SearchInput v-model="filters.search" :placeholder="t('schoolAcademic.classesConfig.classes.searchPlaceholder')" />
              <AsyncSelect
                v-model="filters.major_id"
                v-model:search="majorSearch"
                :options="majorOptions"
                :loading="isFetchingMajors"
                :placeholder="t('schoolAcademic.classesConfig.classes.filters.major')"
                clearable
              />
              <Select v-model="filters.level">
                <SelectTrigger class="w-full">
                  <SelectValue :placeholder="t('schoolAcademic.classesConfig.classes.filters.level')" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{{ t('schoolAcademic.classesConfig.classes.filters.allLevels') }}</SelectItem>
                  <SelectItem v-for="lvl in LEVEL_OPTIONS" :key="lvl" :value="lvl">{{ t('schoolAcademic.classesConfig.classes.levelLabel', { level: lvl }) }}</SelectItem>
                </SelectContent>
              </Select>
            </FilterContainer>
          </div>
          <div v-if="canCreate" class="flex shrink-0 items-center justify-end gap-2">
            <Button variant="navy" @click="openCreate">
              <Plus class="w-4 h-4" />
              {{ t('schoolAcademic.classesConfig.classes.add') }}
            </Button>
          </div>
        </div>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('schoolAcademic.classesConfig.classes.columns.no') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.classesConfig.classes.columns.name') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.classesConfig.classes.columns.level') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.classesConfig.classes.columns.major') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.classesConfig.classes.columns.homeroomTeacher') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.classesConfig.classes.columns.actions') }}</TableHead>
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
                  <Badge variant="outline" class="border-slate-300 bg-white font-semibold text-navy-internity">
                    {{ t('schoolAcademic.classesConfig.classes.levelLabel', { level: row.level }) }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <span class="text-slate-700">
                    {{ row.major ? (row.major.code ? `${row.major.code} — ${row.major.name}` : row.major.name) : '—' }}
                  </span>
                </TableCell>
                <TableCell>
                  <span class="text-slate-700">{{ row.homeroom_teacher?.full_name || '—' }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      v-if="canUpdate"
                      variant="outline"
                      size="icon-sm"
                      :title="t('schoolAcademic.classesConfig.classes.editTitle')"
                      @click="openEdit(row)"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canDelete"
                      variant="destructive"
                      size="icon-sm"
                      :title="t('schoolAcademic.classesConfig.classes.deleteTitle')"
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
          <DialogTitle>{{ editingId ? t('schoolAcademic.classesConfig.classes.editTitle') : t('schoolAcademic.classesConfig.classes.add') }}</DialogTitle>
          <DialogDescription>
            {{ editingId ? t('schoolAcademic.classesConfig.classes.dialog.editDesc') : t('schoolAcademic.classesConfig.classes.dialog.addDesc') }}
          </DialogDescription>
        </DialogHeader>

        <div v-if="isLoadingDetail" class="flex justify-center py-8"><Loader2 class="w-6 h-6 animate-spin text-teal-internity" /></div>
        <form v-else @submit.prevent="handleSubmit" class="space-y-4">
          <div class="space-y-2">
            <Label for="cl-major">{{ t('schoolAcademic.classesConfig.classes.form.major') }} <span class="text-red-500">*</span></Label>
            <AsyncSelect
              v-model:search="majorSearch"
              :model-value="values.major_id ? Number(values.major_id) : null"
              :options="majorOptions"
              :selected-label="majorLabel"
              :loading="isFetchingMajors"
              :placeholder="t('schoolAcademic.classesConfig.classes.form.majorPlaceholder')"
              @update:model-value="(val) => (values.major_id = val === null ? '' : String(val))"
            />
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label for="cl-name">{{ t('schoolAcademic.classesConfig.classes.form.name') }} <span class="text-red-500">*</span></Label>
              <Input id="cl-name" :model-value="values.name" @update:model-value="(val) => (values.name = String(val ?? ''))" :placeholder="t('schoolAcademic.classesConfig.classes.form.namePlaceholder')" />
            </div>
            <div class="space-y-2">
              <Label for="cl-level">{{ t('schoolAcademic.classesConfig.classes.form.level') }} <span class="text-red-500">*</span></Label>
              <Select :model-value="values.level" @update:model-value="(val) => (values.level = String(val ?? '') as '10' | '11' | '12' | '13')">
                <SelectTrigger>
                  <SelectValue :placeholder="t('schoolAcademic.classesConfig.classes.form.levelPlaceholder')" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem v-for="lvl in LEVEL_OPTIONS" :key="lvl" :value="lvl">{{ t('schoolAcademic.classesConfig.classes.levelLabel', { level: lvl }) }}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div v-if="canReadSupervisors" class="space-y-2">
            <Label for="cl-teacher">{{ t('schoolAcademic.classesConfig.classes.form.homeroomTeacher') }}</Label>
            <AsyncSelect
              v-model:search="supervisorSearch"
              :model-value="values.homeroom_teacher_id && values.homeroom_teacher_id !== 'none' ? Number(values.homeroom_teacher_id) : null"
              :options="supervisorOptions"
              :selected-label="homeroomLabel"
              :loading="isFetchingSupervisors"
              :placeholder="t('schoolAcademic.classesConfig.classes.form.homeroomPlaceholder')"
              clearable
              @update:model-value="(val) => (values.homeroom_teacher_id = val === null ? 'none' : String(val))"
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
              {{ editingId ? t('common.actions.save') : t('schoolAcademic.classesConfig.classes.submitAdd') }}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  </div>
</template>
