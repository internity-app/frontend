<script setup lang="ts">
import { h, ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useStudentsQuery } from '@/hooks/School/Students/student.queries';
import { useDeleteStudentMutation } from '@/hooks/School/Students/student.mutations';
import { confirmDialog } from '@/lib/confirm';
import { useSchoolClassesQuery } from '@/hooks/School/Classes/schoolClass.queries';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import ImportStudentModal from './_components/ImportStudentModal.vue';
import { Users, Plus, Edit, FileUp, Eye, Trash2 } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import { STUDENT_STATUS_OPTIONS } from '@/types/School/Students/student';
import type { Student, StudentFilters, StudentStatus } from '@/types/School/Students/student';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('students:create'));
const canUpdate = computed(() => authStore.hasPermission('students:update'));
const canDelete = computed(() => authStore.hasPermission('students:delete'));
const showImportModal = ref(false);
const pageIndex = ref(1);

const filters = ref<StudentFilters>({
  page: 1,
  per_page: 10,
  search: ''
});

const queryFilters = computed<StudentFilters>(() => {
  const f: StudentFilters = { page: filters.value.page || 1, per_page: filters.value.per_page || 10 };
  if (filters.value.search) f.search = filters.value.search;
  if (filters.value.major_id) f.major_id = filters.value.major_id;
  if (filters.value.class_id) f.class_id = filters.value.class_id;
  if (filters.value.status) f.status = filters.value.status;
  return f;
});

const { data, isLoading } = useStudentsQuery(queryFilters);

const { data: majorsData } = useSchoolMajorsListQuery();
const classFilters = computed<Record<string, string | number>>(() => {
  const f: Record<string, string | number> = { per_page: 100 };
  if (filters.value.major_id) f.major_id = filters.value.major_id;
  return f;
});
const { data: classesData } = useSchoolClassesQuery(classFilters);

const hasActiveFilters = computed(() => {
  return (
    (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
    !!filters.value.major_id ||
    !!filters.value.class_id ||
    !!filters.value.status
  );
});

const resetPage = () => {
  filters.value.page = 1;
  pageIndex.value = 1;
};

const handleResetFilters = () => {
  filters.value = { page: 1, per_page: 10, search: '' };
  pageIndex.value = 1;
};

const handlePageChange = (newPage: number) => {
  filters.value.page = newPage;
  pageIndex.value = newPage;
};

const handlePerPageChange = (newPerPage: number) => {
  filters.value.per_page = newPerPage;
  filters.value.page = 1;
  pageIndex.value = 1;
};

const handleMajorChange = (value: unknown) => {
  filters.value.major_id = value === 'all' ? undefined : Number(value);
  filters.value.class_id = undefined;
  resetPage();
};

const handleClassChange = (value: unknown) => {
  filters.value.class_id = value === 'all' ? undefined : Number(value);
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

const handleDelete = async (student: Student) => {
  const confirmed = await confirmDialog({
    title: t('schoolPeople.students.index.deleteConfirm.title'),
    message: t('schoolPeople.students.index.deleteConfirm.message', {
      name: student.full_name ?? t('schoolPeople.students.index.deleteConfirm.fallbackName')
    }),
    confirmText: t('schoolPeople.students.index.deleteConfirm.confirm'),
    variant: 'destructive'
  });
  if (confirmed) deleteStudent(student.id);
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
      const index = (pageIndex.value - 1) * (filters.value.per_page || 10) + row.index + 1;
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
        }, () => h(Eye, { class: 'w-4 h-4' })),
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
        <div class="flex gap-2">
          <Button v-if="canCreate" variant="outline" @click="showImportModal = true">
            <FileUp class="w-4 h-4 " /> {{ t('schoolPeople.students.index.import') }}
          </Button>
          <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'school.students.create' })">
            <Plus class="w-4 h-4 " /> {{ t('schoolPeople.students.index.add') }}
          </Button>
        </div>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4 flex-wrap">
        <div class="flex-1 min-w-64">
          <Input
            v-model="filters.search"
            :placeholder="t('schoolPeople.students.index.searchPlaceholder')"
            class="w-full"
            @update:model-value="resetPage"
          />
        </div>

        <div class="w-full sm:w-56">
          <Select
            :model-value="filters.major_id ? String(filters.major_id) : 'all'"
            @update:model-value="handleMajorChange"
          >
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolPeople.shared.major')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPeople.students.index.allMajors') }}</SelectItem>
              <SelectItem v-for="mj in majorsData?.data?.data || []" :key="mj.id" :value="String(mj.id)">
                {{ mj.name }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="w-full sm:w-48">
          <Select
            :model-value="filters.class_id ? String(filters.class_id) : 'all'"
            @update:model-value="handleClassChange"
          >
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolPeople.shared.class')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPeople.students.index.allClasses') }}</SelectItem>
              <SelectItem v-for="cls in classesData?.data?.data || []" :key="cls.id" :value="String(cls.id)">
                {{ cls.name }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="w-full sm:w-48">
          <Select
            :model-value="filters.status ?? 'all'"
            @update:model-value="handleStatusChange"
          >
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolPeople.shared.status')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPeople.students.index.allStatuses') }}</SelectItem>
              <SelectItem v-for="st in STUDENT_STATUS_OPTIONS" :key="st" :value="st">
                {{ statusLabel(st) }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </FilterContainer>

    <BaseTable
      :columns="columns"
      :data="data?.data?.data || []"
      :is-loading="isLoading"
      :page-index="pageIndex"
      :page-count="data?.data?.meta?.last_page || 1"
      :total-data="data?.data?.meta?.total"
      :per-page="filters.per_page || 10"
      :can-previous-page="pageIndex > 1"
      :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
      @update:page-index="handlePageChange"
      @update:per-page="handlePerPageChange"
    />

    <ImportStudentModal v-model:open="showImportModal" />
  </div>
</template>
