<script setup lang="ts">
import { h, ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { formatDate } from '@/lib/date';
import { useAuthStore } from '@/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useMousQuery } from '@/hooks/School/Mous/mou.queries';
import { useSubmitMouMutation } from '@/hooks/School/Mous/mou.mutations';
import { confirmThen } from '@/lib/confirm';
import { useSearchCompanyDirectoryQuery } from '@/hooks/School/Companies/company.queries';
import { MOU_STATUS_OPTIONS, MOU_STATUS_VARIANTS } from '@/types/School/Mous/mou';
import { FileSignature, Plus, Eye, Send } from '@lucide/vue';
import type { ColumnDef } from '@tanstack/vue-table';
import type { Mou, MouFilters, MouStatus } from '@/types/School/Mous/mou';

const { t, te } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('mous:create'));
const canSubmit = computed(() => authStore.hasPermission('mous:update') || authStore.hasPermission('mous:create'));

const { mutate: submitMou, isPending: isSubmitting } = useSubmitMouMutation();
const handleSubmitRow = (id: number) => {
  confirmThen({ title: t('ui.confirm.title'), message: t('schoolMous.detail.submitConfirm'), confirmText: t('schoolMous.detail.submit'), variant: 'navy' }, () => submitMou(id));
};

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const search = ref('');
const filterStatus = ref<'all' | MouStatus>('all');
const companyId = ref<number | null>(null);
const companySearch = ref('');
const debouncedSearch = useDebounce(search, 400);

const statusLabel = (status: string) => (te(`schoolMous.status.${status}`) ? t(`schoolMous.status.${status}`) : status);

const queryFilters = computed<MouFilters>(() => {
  const f: MouFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filterStatus.value !== 'all') f.status = filterStatus.value;
  if (companyId.value) f.company_id = companyId.value;
  return f;
});

watch([debouncedSearch, filterStatus, companyId], resetPage);

const { data, isLoading } = useMousQuery(queryFilters);
const { data: companiesData, isFetching: isFetchingCompanies } = authStore.hasPermission('companies:read')
  ? useSearchCompanyDirectoryQuery(companySearch, 10, 0)
  : { data: ref(undefined), isFetching: ref(false) };
const companyOptions = computed(() => (companiesData.value?.data ?? []).map((c) => ({ value: c.id, label: c.name })));

const hasActiveFilters = computed(() => search.value.trim() !== '' || filterStatus.value !== 'all' || companyId.value !== null);

const handleResetFilters = () => {
  search.value = '';
  filterStatus.value = 'all';
  companyId.value = null;
  resetPage();
};

const columns = computed<ColumnDef<Mou>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolMous.index.columns.number')),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  { accessorKey: 'mou_number', header: t('schoolMous.index.columns.mouNumber') },
  { accessorKey: 'title', header: t('schoolMous.index.columns.title') },
  {
    id: 'company',
    header: t('schoolMous.index.columns.company'),
    cell: ({ row }) => h('span', row.original.company?.name ?? '-'),
  },
  {
    accessorKey: 'status',
    header: t('schoolMous.index.columns.status'),
    cell: ({ row }) => h(Badge, { variant: MOU_STATUS_VARIANTS[row.original.status] }, () => statusLabel(row.original.status)),
  },
  {
    id: 'period',
    header: t('schoolMous.index.columns.period'),
    cell: ({ row }) => h('span', `${formatDate(row.original.starts_at)} - ${formatDate(row.original.ends_at)}`),
  },
  {
    id: 'actions',
    header: t('schoolMous.index.columns.actions'),
    cell: ({ row }) => {
      const mou = row.original;
      return h('div', { class: 'flex gap-2' }, [
        h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('schoolMous.index.view'),
          onClick: () => router.push({ name: 'school.mous.detail', params: { id: mou.id } })
        }, () => h(Eye, { class: 'w-4 h-4 text-slate-600' })),
        canSubmit.value && (mou.status === 'draft' || mou.status === 'rejected') && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('schoolMous.detail.submit'),
          disabled: isSubmitting.value,
          onClick: () => handleSubmitRow(mou.id),
        }, () => h(Send, { class: 'w-4 h-4 text-teal-internity' })),
      ]);
    },
  }
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolMous.index.title')"
      :subtitle="t('schoolMous.index.subtitle')"
      :icon="FileSignature"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'school.mous.create' })">
          <Plus class="w-4 h-4" />
          {{ t('schoolMous.index.create') }}
        </Button>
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
          <Input v-model="search" :placeholder="t('schoolMous.index.searchPlaceholder')" />
          <Select v-model="filterStatus">
            <SelectTrigger>
              <SelectValue :placeholder="t('schoolMous.index.statusPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolMous.index.allStatuses') }}</SelectItem>
              <SelectItem v-for="status in MOU_STATUS_OPTIONS" :key="status" :value="status">{{ statusLabel(status) }}</SelectItem>
            </SelectContent>
          </Select>
          <AsyncSelect
            v-model:search="companySearch"
            :model-value="companyId"
            :options="companyOptions"
            :loading="isFetchingCompanies"
            :placeholder="t('schoolMous.index.companyPlaceholder')"
            clearable
            @update:model-value="(val) => companyId = val === null ? null : Number(val)"
          />
        </FilterContainer>
      </template>
    </BaseTable>
  </div>
</template>
