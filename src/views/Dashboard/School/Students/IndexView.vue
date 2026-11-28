<script setup lang="ts">
import { ref, computed, toRef, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { usePagination } from '@/composables/Common/usePagination';
import { useAuthStore } from '@/lib/stores/auth';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import ExportFormatMenu from '@/components/shared/ExportFormatMenu.vue';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { useStudentsQuery } from '@/hooks/School/Students/student.queries';
import { useDeleteStudentMutation, useExportStudentsMutation } from '@/hooks/School/Students/student.mutations';
import { confirmThen } from '@/lib/confirm';
import { useSchoolClassesQuery } from '@/hooks/School/Classes/schoolClass.queries';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import ImportStudentModal from './_components/ImportStudentModal.vue';
import { Users, Plus, Edit, Upload, Eye, Trash2 } from '@lucide/vue';
import { STUDENT_STATUS_OPTIONS, STUDENT_STATUS_VARIANTS } from '@/types/School/Students/student';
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

const debouncedSearch = useDebounce(toRef(() => filters.value.search ?? ''), 400);

watch(debouncedSearch, resetPage);

const queryFilters = computed<StudentFilters>(() => {
  const f: StudentFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filters.value.major_id) f.major_id = filters.value.major_id;
  if (filters.value.class_id) f.class_id = filters.value.class_id;
  if (filters.value.status) f.status = filters.value.status;
  if (filters.value.has_active_placement !== undefined) f.has_active_placement = filters.value.has_active_placement;
  return f;
});

const { data, isLoading } = useStudentsQuery(queryFilters);
const items = computed<Student[]>(() => data.value?.data?.data ?? []);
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
    !!filters.value.status ||
    filters.value.has_active_placement !== undefined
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

const handlePlacementChange = (value: unknown) => {
  filters.value.has_active_placement = value === 'with' ? true : value === 'without' ? false : undefined;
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

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Input
            v-model="filters.search"
            :placeholder="t('schoolPeople.students.index.searchPlaceholder')"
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

          <Select
            :model-value="filters.has_active_placement === undefined ? 'all' : filters.has_active_placement ? 'with' : 'without'"
            @update:model-value="handlePlacementChange"
          >
            <SelectTrigger>
              <SelectValue :placeholder="t('schoolPeople.students.index.placementPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPeople.students.index.allPlacements') }}</SelectItem>
              <SelectItem value="with">{{ t('schoolPeople.students.index.withActivePlacement') }}</SelectItem>
              <SelectItem value="without">{{ t('schoolPeople.students.index.withoutActivePlacement') }}</SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('schoolPeople.shared.no') }}</TableHead>
              <TableHead>{{ t('schoolPeople.shared.nis') }}</TableHead>
              <TableHead>{{ t('schoolPeople.students.index.columns.name') }}</TableHead>
              <TableHead>{{ t('schoolPeople.shared.class') }}</TableHead>
              <TableHead>{{ t('schoolPeople.shared.major') }}</TableHead>
              <TableHead>{{ t('schoolPeople.shared.status') }}</TableHead>
              <TableHead>{{ t('schoolPeople.shared.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <span class="font-semibold text-slate-700">{{ row.student_number }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="font-bold text-navy-internity">{{ row.full_name || '-' }}</span>
                    <span class="text-xs text-slate-500">{{ row.email || '-' }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <span class="text-sm">{{ row.class?.name || '-' }}</span>
                </TableCell>
                <TableCell>
                  <span class="text-sm">{{ row.class?.major?.name || '-' }}</span>
                </TableCell>
                <TableCell>
                  <Badge v-if="row.status" :variant="STUDENT_STATUS_VARIANTS[row.status]">{{ statusLabel(row.status) }}</Badge>
                  <span v-else class="text-sm">-</span>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      :title="t('schoolPeople.shared.detail')"
                      @click="router.push({ name: 'school.students.detail', params: { id: row.id } })"
                    >
                      <Eye class="w-4 h-4 text-slate-600" />
                    </Button>
                    <Button
                      v-if="canUpdate"
                      variant="outline"
                      size="icon"
                      :title="t('schoolPeople.shared.edit')"
                      @click="handleEdit(row.id)"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canDelete"
                      variant="destructive"
                      size="icon"
                      :title="t('schoolPeople.shared.delete')"
                      :disabled="isDeleting"
                      @click="handleDelete(row)"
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

    <ImportStudentModal v-model:open="showImportModal" />
  </div>
</template>
