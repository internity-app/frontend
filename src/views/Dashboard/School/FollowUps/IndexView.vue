<script setup lang="ts">
import { h, ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useFollowUpsQuery, useFollowUpFilterOptionsQuery } from '@/hooks/School/FollowUps/followUp.queries';
import { useDeleteFollowUpMutation } from '@/hooks/School/FollowUps/followUp.mutations';
import { MessageSquareText, Plus, Edit, Trash2 } from 'lucide-vue-next';
import { confirmDialog } from '@/lib/confirm';
import { FOLLOW_UP_CATEGORY_BADGE } from './_components/followUpHelpers';
import type { ColumnDef } from '@tanstack/vue-table';
import type { FollowUp, FollowUpFilters } from '@/types/School/FollowUps/followUp';

const { t, te } = useI18n();
const router = useRouter();

const categoryLabel = (value: string, fallback?: string) =>
  te(`schoolFeedback.followUps.category.${value}`) ? t(`schoolFeedback.followUps.category.${value}`) : (fallback ?? value);
const statusLabel = (value: string, fallback?: string) =>
  te(`schoolFeedback.followUps.status.${value}`) ? t(`schoolFeedback.followUps.status.${value}`) : (fallback ?? value);
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('follow-ups:create'));
const canUpdate = computed(() => authStore.hasPermission('follow-ups:update'));
const canDelete = computed(() => authStore.hasPermission('follow-ups:delete'));

/**
 * FollowUpController::index membuang meta paginator, jadi tabel tanpa pagination
 * dan meminta 100 data sekaligus.
 */
const FOLLOW_UP_LIMIT = 100;

const filters = ref<FollowUpFilters>({
  search: '',
  category: undefined,
  status: undefined,
  internship_period_id: undefined
});

const academicYearId = ref<number | undefined>(undefined);

const debouncedSearch = useDebounce(computed(() => filters.value.search ?? ''), 400);

const queryFilters = computed(() => {
  const f: FollowUpFilters = { per_page: FOLLOW_UP_LIMIT };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filters.value.category) f.category = filters.value.category;
  if (filters.value.status) f.status = filters.value.status;
  if (filters.value.internship_period_id) f.internship_period_id = filters.value.internship_period_id;
  return f;
});

const { data, isLoading } = useFollowUpsQuery(queryFilters);
const { data: filterOptions } = useFollowUpFilterOptionsQuery();
const { mutate: deleteFollowUp, isPending: isDeleting } = useDeleteFollowUpMutation();

const rows = computed(() => data.value?.data ?? []);

const hasActiveFilters = computed(() => {
  return (
    (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
    filters.value.category !== undefined ||
    filters.value.status !== undefined ||
    filters.value.internship_period_id !== undefined
  );
});

const handleResetFilters = () => {
  filters.value = { search: '', category: undefined, status: undefined, internship_period_id: undefined };
  academicYearId.value = undefined;
};

const handleEdit = (id: number) => {
  router.push({ name: 'school.follow-ups.edit', params: { id } });
};

const handleDelete = async (id: number) => {
  const confirmed = await confirmDialog({
    title: t('schoolFeedback.followUps.index.deleteTitle'),
    message: t('schoolFeedback.followUps.index.deleteMessage')
  });
  if (confirmed) {
    deleteFollowUp(id);
  }
};

const columns = computed<ColumnDef<FollowUp>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolFeedback.common.number')),
    cell: ({ row }) => h('div', { class: 'text-center' }, row.index + 1),
  },
  {
    id: 'placement',
    header: t('schoolFeedback.followUps.index.columns.placement'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.student_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.company_name || '-')
    ])
  },
  {
    accessorKey: 'category',
    header: t('schoolFeedback.followUps.index.columns.category'),
    cell: ({ row }) => {
      const badge = FOLLOW_UP_CATEGORY_BADGE[row.original.category];
      return h(Badge, { variant: badge?.variant ?? 'outline', class: 'gap-1.5 px-2.5 py-1' }, () => [
        badge ? h(badge.icon, { class: 'w-3.5 h-3.5' }) : null,
        categoryLabel(row.original.category),
      ]);
    }
  },
  {
    accessorKey: 'content',
    header: t('schoolFeedback.followUps.index.columns.content'),
    cell: ({ row }) => h('span', { class: 'text-sm line-clamp-2' }, row.original.content)
  },
  {
    accessorKey: 'status',
    header: t('schoolFeedback.followUps.index.columns.status'),
    cell: ({ row }) => h(
      Badge,
      { variant: row.original.status === 'Completed' ? 'success' : 'warning' },
      () => statusLabel(row.original.status)
    )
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
      :title="t('schoolFeedback.followUps.index.title')"
      :subtitle="t('schoolFeedback.followUps.index.subtitle')"
      :icon="MessageSquareText"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'school.follow-ups.create' })">
          <Plus class="w-4 h-4 " /> {{ t('schoolFeedback.followUps.index.create') }}
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <AcademicPeriodFilter
        :academic-years="filterOptions?.data?.academic_years || []"
        :periods="filterOptions?.data?.internship_periods || []"
        v-model:academic-year-id="academicYearId"
        v-model:period-id="filters.internship_period_id"
      />

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Input
          v-model="filters.search"
          :placeholder="t('schoolFeedback.followUps.index.searchPlaceholder')"
          class="w-full"
        />

        <Select
          :model-value="filters.category ?? 'all'"
          @update:model-value="(v) => { filters.category = v === 'all' ? undefined : String(v); }"
        >
          <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolFeedback.followUps.index.categoryPlaceholder')" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{{ t('schoolFeedback.followUps.index.allCategories') }}</SelectItem>
            <SelectItem v-for="cat in filterOptions?.data?.categories || []" :key="cat.value" :value="cat.value">
              {{ categoryLabel(cat.value, cat.label) }}
            </SelectItem>
          </SelectContent>
        </Select>

        <Select
          :model-value="filters.status ?? 'all'"
          @update:model-value="(v) => { filters.status = v === 'all' ? undefined : String(v); }"
        >
          <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolFeedback.followUps.index.statusPlaceholder')" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{{ t('schoolFeedback.followUps.index.allStatuses') }}</SelectItem>
            <SelectItem v-for="st in filterOptions?.data?.statuses || []" :key="st.value" :value="st.value">
              {{ statusLabel(st.value, st.label) }}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
    </FilterContainer>

    <BaseTable
      :columns="columns"
      :data="rows"
      :is-loading="isLoading"
    />
  </div>
</template>
