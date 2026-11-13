<script setup lang="ts">
import { h, ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { usePagination } from '@/composables/Common/usePagination';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import ExportFormatMenu from '@/components/ui/ExportFormatMenu.vue';import { useStudentsQuery } from '@/hooks/School/Students/student.queries';
import { useDeleteStudentMutation, useExportStudentsMutation } from '@/hooks/School/Students/student.mutations';
import { confirmThen } from '@/lib/confirm';
import { useSchoolClassesQuery } from '@/hooks/School/Classes/schoolClass.queries';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import ImportStudentModal from './_components/ImportStudentModal.vue';
import { Users, Plus, Edit, Upload, Eye, Trash2 } from '@lucide/vue';
import type { ColumnDef } from '@tanstack/vue-table';
import { STUDENT_STATUS_OPTIONS } from '@/types/School/Students/student';
import type { Student, StudentFilters, StudentStatus } from '@/types/School/Students/student';
import type { ReportExportFormat } from '@/types/api';
import type { MajorFilters } from '@/types/School/Majors/major';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('students:create'));
const canUpdate = computed(() => authStore.hasPermission('students:update'));
const canDelete = computed(() => authStore.hasPermission('students:delete'));
const canExport = computed(() => authStore.hasPermission('students:export'));
const showImportModal = ref(false);
const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset: resetPagination } = usePagination();

const filters = ref<StudentFilters>({
  search: ''
});

const queryFilters = computed<StudentFilters>(() => {
  const f: StudentFilters = { page: pageIndex.value, per_page: perPage.value };
  if (filters.value.search) f.search = filters.value.search;
  if (filters.value.major_id) f.major_id = filters.value.major_id;
  if (filters.value.class_id) f.class_id = filters.value.class_id;
  if (filters.value.status) f.status = filters.value.status;
  return f;
});

const { data, isLoading } = useStudentsQuery(queryFilters);
const { mutate: exportStudents, isPending: isExporting } = useExportStudentsMutation();

const handleExport = (format: ReportExportFormat) => {
  const { page, per_page, ...activeFilters } = queryFilters.value;
  exportStudents({ ...activeFilters, format });
};

const majorSearch = ref('');
const majorFilters = computed<MajorFilters>(() => ({ per_page: 20, search: majorSearch.value || undefined }));
const canReadClasses = computed(() => authStore.hasPermission('classes:read'));
const { data: majorsData, isFetching: isFetchingMajors } = canReadClasses.value ? useSchoolMajorsListQuery(undefined, majorFilters) : { data: ref(undefined), isFetching: ref(false) };
const majorOptions = computed(() => (majorsData.value?.data?.data ?? []).map((m) => ({ value: m.id, label: m.name })));
const classSearch = ref('');
const classFilters = computed<Record<string, string | number>>(() => {
  const f: Record<string, string | number> = { per_page: 20 };
  if (filters.value.major_id) f.major_id = filters.value.major_id;
  if (classSearch.value) f.search = classSearch.value;
  return f;
});
const { data: classesData, isFetching: isFetchingClasses } = canReadClasses.value ? useSchoolClassesQuery(classFilters) : { data: ref(undefined), isFetching: ref(false) };
const classOptions = computed(() => (classesData.value?.data?.data ?? []).map((c) => ({ value: c.id, label: c.name })));

const hasActiveFilters = computed(() => {
  return (
    (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
    !!filters.value.major_id ||
    !!filters.value.class_id ||
    !!filters.value.status
  );
});

const handleResetFilters = () => {
  filters.value = { search: '' };
  resetPagination();
};

const handleMajorChange = (value: string | number | null) => {
  filters.value.major_id = value === null ? undefined : Number(value);
  filters.value.class_id = undefined;
  resetPage();
};

const handleClassChange = (value: string | number | null) => {
  filters.value.class_id = value === null ? undefined : Number(value);
  resetPage();
};

const handleStatusChange = (value: unknown) => {
  filters.value.status = value === 'all' ? undefined : (String(value) as StudentStatus);
  resetPage();
};

const handleEdit = (id: number) => {
  router.push({ name: 'school.students.edit', params: { id } });
};

const { mutate: deleteStudent, isPending: isDeleting } = useDeleteStudentMutation();

const handleDelete = (student: Student) => {
  confirmThen({
    title: t('schoolPeople.students.index.deleteConfirm.title'),
    message: t('schoolPeople.students.index.deleteConfirm.message', {
      name: student.full_name ?? t('schoolPeople.students.index.deleteConfirm.fallbackName')
    }),
    confirmText: t('schoolPeople.students.index.deleteConfirm.confirm'),
    variant: 'destructive'
  }, () => deleteStudent(student.id));
};

const statusLabel = (status: StudentStatus) => t(`schoolPeople.students.status.${status}`);

const STATUS_BADGE_VARIANTS: Record<StudentStatus, BadgeVariants['variant']> = {
  Active: 'success',
  Alumni: 'secondary',
  Inactive: 'destructive'
};

const columns = computed<ColumnDef<Student>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolPeople.shared.no')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * perPage.value + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    accessorKey: 'student_number',
    header: t('schoolPeople.shared.nis'),
    cell: ({ row }) => h('span', { class: 'font-semibold text-slate-700' }, row.original.student_number)
  },
  {
    id: 'full_name',
    header: t('schoolPeople.students.index.columns.name'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.full_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.email || '-')
    ])
  },
  {
    id: 'class',
    header: t('schoolPeople.shared.class'),
    cell: ({ row }) => h('span', { class: 'text-sm' }, row.original.class?.name || '-')
  },
  {
    id: 'major',
    header: t('schoolPeople.shared.major'),
    cell: ({ row }) => h('span', { class: 'text-sm' }, row.original.class?.major?.name || '-')
  },
  {
    accessorKey: 'status',
    header: t('schoolPeople.shared.status'),
    cell: ({ row }) => {
      const status = row.original.status;
      if (!status) return h('span', { class: 'text-sm' }, '-');
      return h(Badge, { variant: STATUS_BADGE_VARIANTS[status] }, () => statusLabel(status));
    }
  },
  {
    id: 'actions',
    header: t('schoolPeople.shared.actions'),
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('schoolPeople.shared.detail'),
          onClick: () => router.push({ name: 'school.students.detail', params: { id: row.original.id } })
        }, () => h(Eye, { class: 'w-4 h-4 text-slate-600' })),
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('schoolPeople.shared.edit'),
          onClick: () => handleEdit(row.original.id)
        }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })),
        canDelete.value && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: t('schoolPeople.shared.delete'),
          disabled: isDeleting.value,
          onClick: () => handleDelete(row.original)
        }, () => h(Trash2, { class: 'w-4 h-4' }))
      ]);
    }
  }
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolPeople.students.index.title')"
      :subtitle="t('schoolPeople.students.index.subtitle')"
      :icon="Users"
    >
      <template #action>
        <div class="flex flex-wrap gap-2">
          <ExportFormatMenu v-if="canExport" :label="t('schoolPeople.students.index.export')" :loading="isExporting" @select="handleExport" />
          <Button v-if="canCreate && authStore.hasPermission('classes:read')" variant="navy" @click="router.push({ name: 'school.students.create' })">
            <Plus class="w-4 h-4 " /> {{ t('schoolPeople.students.index.add') }}
          </Button>
          <Button v-if="canCreate" variant="gradientNavy" @click="showImportModal = true">
            <Upload class="w-4 h-4 " /> {{ t('schoolPeople.students.index.import') }}
          </Button>
        </div>
      </template>
    </PageHeader>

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
      @update:per-page="handlePerPageChange"
    >
      <template #toolbar>
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Input
            v-model="filters.search"
            :placeholder="t('schoolPeople.students.index.searchPlaceholder')"
            @update:model-value="resetPage"
          />

          <AsyncSelect
            v-if="canReadClasses"
            v-model:search="majorSearch"
            :model-value="filters.major_id ?? null"
            :options="majorOptions"
            :loading="isFetchingMajors"
            :placeholder="t('schoolPeople.shared.major')"
            clearable
            @update:model-value="handleMajorChange"
          />

          <AsyncSelect
            v-if="canReadClasses"
            v-model:search="classSearch"
            :model-value="filters.class_id ?? null"
            :options="classOptions"
            :loading="isFetchingClasses"
            :placeholder="t('schoolPeople.shared.class')"
            clearable
            @update:model-value="handleClassChange"
          />

          <Select
            :model-value="filters.status ?? 'all'"
            @update:model-value="handleStatusChange"
          >
            <SelectTrigger>
              <SelectValue :placeholder="t('schoolPeople.shared.status')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPeople.students.index.allStatuses') }}</SelectItem>
              <SelectItem v-for="st in STUDENT_STATUS_OPTIONS" :key="st" :value="st">
                {{ statusLabel(st) }}
              </SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </template>
    </BaseTable>

    <ImportStudentModal v-model:open="showImportModal" />
  </div>
</template>
