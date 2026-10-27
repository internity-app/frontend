<script setup lang="ts">
import { h, ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDate } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { confirmThen } from '@/lib/confirm';
import { useFeedbacksQuery } from '@/hooks/School/Feedbacks/feedback.queries';
import { useDeleteFeedbackMutation } from '@/hooks/School/Feedbacks/feedback.mutations';
import { usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { ClipboardList, Plus, Edit, Eye, Trash2, PenLine } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import { FEEDBACK_TARGET_ROLE_OPTIONS } from '@/types/School/Feedbacks/feedback';
import type { Feedback, FeedbackFilters, FeedbackTargetRole } from '@/types/School/Feedbacks/feedback';

const { t, te } = useI18n();
const router = useRouter();

const targetRoleLabel = (role: string) => (te(`schoolFeedback.feedbacks.targetRole.${role}`) ? t(`schoolFeedback.feedbacks.targetRole.${role}`) : role);
const authStore = useAuthStore();

/**
 * Backend memakai permission `feedbacks:create` untuk membuat, mengubah, DAN menghapus survei
 * (tidak ada `feedbacks:update` / `feedbacks:delete`).
 */
const canManage = computed(() => authStore.hasPermission('feedbacks:create'));
const canRead = computed(() => authStore.hasPermission('feedbacks:read'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset: resetPagination } = usePagination();

const filters = ref<FeedbackFilters>({
  search: '',
  target_role: undefined,
  is_active: undefined,
  internship_period_id: undefined,
});
const academicYearId = ref<number | undefined>(undefined);

const queryFilters = computed(() => {
  const f: FeedbackFilters = { page: pageIndex.value, per_page: perPage.value };
  if (filters.value.search) f.search = filters.value.search;
  if (filters.value.target_role) f.target_role = filters.value.target_role;
  if (filters.value.is_active !== undefined) f.is_active = filters.value.is_active;
  if (filters.value.internship_period_id) f.internship_period_id = filters.value.internship_period_id;
  return f;
});

const { data, isLoading } = useFeedbacksQuery(queryFilters);
const canReadPlacements = computed(() => authStore.hasPermission('placements:read'));
const { data: filterOptions } = usePlacementFilterOptionsQuery(canReadPlacements);
const { mutate: deleteFeedback, isPending: isDeleting } = useDeleteFeedbackMutation();

const hasActiveFilters = computed(() => {
  return (
    (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
    filters.value.target_role !== undefined ||
    filters.value.is_active !== undefined
  );
});

const handleResetFilters = () => {
  filters.value = { search: '', target_role: undefined, is_active: undefined, internship_period_id: undefined };
  academicYearId.value = undefined;
  resetPagination();
};

const handleDelete = (feedback: Feedback) => {
  confirmThen({
    title: t('schoolFeedback.feedbacks.index.deleteTitle'),
    message: t('schoolFeedback.feedbacks.index.deleteMessage', { title: feedback.title }),
  }, () => deleteFeedback(feedback.id));
};

const columns = computed<ColumnDef<Feedback>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolFeedback.common.number')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * perPage.value + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    accessorKey: 'title',
    header: t('schoolFeedback.feedbacks.index.columns.title'),
    cell: ({ row }) => h('span', { class: 'font-bold text-navy-internity' }, row.original.title),
  },
  {
    id: 'period',
    header: t('schoolFeedback.feedbacks.index.columns.period'),
    cell: ({ row }) => h('span', { class: 'text-xs text-slate-600' }, row.original.internship_period?.name || '-'),
  },
  {
    accessorKey: 'target_role',
    header: t('schoolFeedback.feedbacks.index.columns.target'),
    cell: ({ row }) => h(Badge, { variant: 'outline' }, () => targetRoleLabel(row.original.target_role)),
  },
  {
    id: 'questions',
    header: t('schoolFeedback.feedbacks.index.columns.questions'),
    cell: ({ row }) => h('span', { class: 'text-sm' }, t('schoolFeedback.feedbacks.index.questionsCount', { count: row.original.questions?.length ?? 0 })),
  },
  {
    accessorKey: 'is_active',
    header: t('schoolFeedback.feedbacks.index.columns.status'),
    cell: ({ row }) => h(Badge, { variant: row.original.is_active ? 'success' : 'secondary' }, () => (row.original.is_active ? t('schoolFeedback.common.active') : t('schoolFeedback.common.inactive'))),
  },
  {
    id: 'created_at',
    header: t('schoolFeedback.feedbacks.index.columns.created'),
    cell: ({ row }) => h('span', { class: 'text-xs text-slate-600' }, formatDate(row.original.created_at)),
  },
  {
    id: 'actions',
    header: t('schoolFeedback.common.actions'),
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        canRead.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('schoolFeedback.feedbacks.index.detailResponse'),
          onClick: () => router.push({ name: 'school.feedbacks.detail', params: { id: row.original.id } }),
        }, () => h(Eye, { class: 'w-4 h-4' })),
        canManage.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('schoolFeedback.common.edit'),
          onClick: () => router.push({ name: 'school.feedbacks.edit', params: { id: row.original.id } }),
        }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })),
        canManage.value && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: t('schoolFeedback.common.delete'),
          disabled: isDeleting.value,
          onClick: () => handleDelete(row.original),
        }, () => h(Trash2, { class: 'w-4 h-4' })),
      ]);
    },
  },
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolFeedback.feedbacks.index.title')"
      :subtitle="t('schoolFeedback.feedbacks.index.subtitle')"
      :icon="ClipboardList"
    >
      <template #action>
        <div class="flex gap-2">
          <Button v-if="canRead && authStore.isSchoolSupervisor" variant="outline" @click="router.push({ name: 'school.feedbacks.fill' })">
            <PenLine class="w-4 h-4 " /> {{ t('schoolFeedback.feedbacks.index.fill') }}
          </Button>
          <Button v-if="canManage" variant="navy" @click="router.push({ name: 'school.feedbacks.create' })">
            <Plus class="w-4 h-4 " /> {{ t('schoolFeedback.feedbacks.index.create') }}
          </Button>
        </div>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <AcademicPeriodFilter
        v-if="canReadPlacements"
        :academic-years="filterOptions?.data?.academic_years || []"
        :periods="filterOptions?.data?.internship_periods || []"
        v-model:academic-year-id="academicYearId"
        v-model:period-id="filters.internship_period_id"
        @update:period-id="resetPage"
      />

      <div class="flex flex-col sm:flex-row gap-4 flex-wrap">
        <div class="flex-1 min-w-64">
          <Input
            v-model="filters.search"
            :placeholder="t('schoolFeedback.feedbacks.index.searchPlaceholder')"
            class="w-full"
            @update:model-value="resetPage"
          />
        </div>

        <div class="w-full sm:w-56">
          <Select
            :model-value="filters.target_role ?? 'all'"
            @update:model-value="(v) => { filters.target_role = v === 'all' ? undefined : (String(v) as FeedbackTargetRole); resetPage(); }"
          >
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolFeedback.feedbacks.index.targetPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolFeedback.feedbacks.index.allTargets') }}</SelectItem>
              <SelectItem v-for="role in FEEDBACK_TARGET_ROLE_OPTIONS" :key="role" :value="role">
                {{ targetRoleLabel(role) }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="w-full sm:w-48">
          <Select
            :model-value="filters.is_active === undefined ? 'all' : String(filters.is_active)"
            @update:model-value="(v) => { filters.is_active = v === 'all' ? undefined : (Number(v) === 1 ? 1 : 0); resetPage(); }"
          >
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolFeedback.feedbacks.index.statusPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolFeedback.feedbacks.index.allStatuses') }}</SelectItem>
              <SelectItem value="1">{{ t('schoolFeedback.common.active') }}</SelectItem>
              <SelectItem value="0">{{ t('schoolFeedback.common.inactive') }}</SelectItem>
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
      :per-page="perPage"
      :can-previous-page="pageIndex > 1"
      :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
      @update:page-index="handlePageChange"
      @update:per-page="handlePerPageChange"
    />
  </div>
</template>
