<script setup lang="ts">
import { h, ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { useAuthStore } from '@/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { useAssessmentTemplatesQuery } from '@/hooks/School/AssessmentTemplates/assessmentTemplate.queries';
import { useDeleteAssessmentTemplateMutation } from '@/hooks/School/AssessmentTemplates/assessmentTemplate.mutations';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import { ClipboardList, Plus, Edit, Trash2 } from 'lucide-vue-next';
import { confirmThen } from '@/lib/confirm';
import type { ColumnDef } from '@tanstack/vue-table';
import type { AssessmentTemplate, AssessmentTemplateFilters } from '@/types/School/AssessmentTemplates/assessmentTemplate';
import type { MajorFilters } from '@/types/School/Majors/major';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('school-assessment-templates:create'));
const canUpdate = computed(() => authStore.hasPermission('school-assessment-templates:update'));
const canDelete = computed(() => authStore.hasPermission('school-assessment-templates:delete'));
const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset: resetPagination } = usePagination();

const filters = ref<AssessmentTemplateFilters>({
  search: '',
  major_id: undefined
});
const debouncedSearch = useDebounce(computed(() => filters.value.search ?? ''), 400);

watch(debouncedSearch, resetPage);

const queryFilters = computed<AssessmentTemplateFilters>(() => {
  const f: AssessmentTemplateFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filters.value.major_id) f.major_id = filters.value.major_id;
  return f;
});

const { data, isLoading } = useAssessmentTemplatesQuery(queryFilters);
const canReadMajors = computed(() => authStore.hasPermission('classes:read'));
const majorSearch = ref('');
const majorFilters = computed<MajorFilters>(() => ({ per_page: 20, search: majorSearch.value || undefined }));
const { data: majorsData, isFetching: isFetchingMajors } = canReadMajors.value ? useSchoolMajorsListQuery(undefined, majorFilters) : { data: ref(undefined), isFetching: ref(false) };
const majorOptions = computed(() => (majorsData.value?.data?.data ?? []).map((m) => ({ value: m.id, label: m.name })));
const { mutate: deleteTemplate, isPending: isDeleting } = useDeleteAssessmentTemplateMutation();

const majorFilterValue = computed<number | null>({
  get: () => filters.value.major_id ?? null,
  set: (val) => {
    filters.value.major_id = val === null ? undefined : Number(val);
    resetPage();
  }
});

const hasActiveFilters = computed(() => {
  return (filters.value.search !== undefined && filters.value.search.trim() !== '') || filters.value.major_id !== undefined;
});

const handleResetFilters = () => {
  filters.value = { search: '', major_id: undefined };
  resetPagination();
};

const handleEdit = (id: number) => {
  router.push({ name: 'school.assessment-templates.edit', params: { id } });
};

const handleDelete = (id: number) => {
  confirmThen({
    title: t('schoolFeedback.assessmentTemplates.index.deleteTitle'),
    message: t('schoolFeedback.assessmentTemplates.index.deleteMessage')
  }, () => deleteTemplate(id));
};

const columns = computed<ColumnDef<AssessmentTemplate>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolFeedback.common.number')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * perPage.value + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    accessorKey: 'name',
    header: t('schoolFeedback.assessmentTemplates.index.columns.name'),
    cell: ({ row }) => h('span', { class: 'font-bold text-navy-internity' }, row.original.name)
  },
  {
    id: 'major',
    header: t('schoolFeedback.assessmentTemplates.index.columns.major'),
    cell: ({ row }) => h('span', { class: 'text-sm' }, row.original.major?.name || '-')
  },
  {
    id: 'items_count',
    header: t('schoolFeedback.assessmentTemplates.index.columns.itemsCount'),
    cell: ({ row }) => {
      const count = row.original.items?.length || 0;
      return h(Badge, { variant: 'secondary' }, () => t('schoolFeedback.assessmentTemplates.index.itemsCount', { count }));
    }
  },
  {
    id: 'actions',
    header: t('schoolFeedback.common.actions'),
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('schoolFeedback.common.edit'),
          onClick: () => handleEdit(row.original.id)
        }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })),
        canDelete.value && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: t('schoolFeedback.common.delete'),
          disabled: isDeleting.value,
          onClick: () => handleDelete(row.original.id)
        }, () => h(Trash2, { class: 'w-4 h-4' }))
      ]);
    }
  }
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolFeedback.assessmentTemplates.index.title')"
      :subtitle="t('schoolFeedback.assessmentTemplates.index.subtitle')"
      :icon="ClipboardList"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'school.assessment-templates.create' })">
          <Plus class="w-4 h-4 " /> {{ t('schoolFeedback.assessmentTemplates.index.create') }}
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input 
          v-model="filters.search" 
          :placeholder="t('schoolFeedback.assessmentTemplates.index.searchPlaceholder')"
          class="w-full"
        />
        <AsyncSelect
          v-if="canReadMajors"
          v-model="majorFilterValue"
          v-model:search="majorSearch"
          :options="majorOptions"
          :loading="isFetchingMajors"
          :placeholder="t('schoolFeedback.assessmentTemplates.index.allMajors')"
          clearable
        />
      </div>
    </FilterContainer>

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
    />
  </div>
</template>
