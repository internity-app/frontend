<script setup lang="ts">
import { h, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatDate } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/ui/PageHeader.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Badge } from '@/components/ui/badge';
import { usePartnershipsQuery } from '@/hooks/Company/Partnerships/partnership.queries';
import { PARTNERSHIP_STATUS_VARIANTS } from '@/types/Company/Partnerships/partnership';
import { Handshake } from '@lucide/vue';
import type { ColumnDef } from '@tanstack/vue-table';
import type { Partnership, PartnershipFilters } from '@/types/Company/Partnerships/partnership';

const { t, te } = useI18n();

const { pageIndex, perPage, handlePageChange, handlePerPageChange } = usePagination();

const queryFilters = computed<PartnershipFilters>(() => ({ page: pageIndex.value, per_page: perPage.value }));

const { data, isLoading } = usePartnershipsQuery(queryFilters);

const statusLabel = (status: string) => (te(`companyPortal.partnerships.status.${status}`) ? t(`companyPortal.partnerships.status.${status}`) : status);

const columns = computed<ColumnDef<Partnership>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('companyPortal.partnerships.columns.no')),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  {
    id: 'school',
    header: t('companyPortal.partnerships.columns.school'),
    cell: ({ row }) => h('span', { class: 'font-bold text-navy-internity' }, row.original.school.name),
  },
  {
    accessorKey: 'status',
    header: t('companyPortal.partnerships.columns.status'),
    cell: ({ row }) => h(Badge, { variant: PARTNERSHIP_STATUS_VARIANTS[row.original.status] }, () => statusLabel(row.original.status)),
  },
  {
    id: 'quota',
    header: t('companyPortal.partnerships.columns.quota'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700' }, row.original.allocated_quota ?? '-'),
  },
  {
    id: 'mou',
    header: t('companyPortal.partnerships.columns.mou'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      row.original.mou_number
        ? h('span', { class: 'text-sm text-slate-700' }, row.original.mou_number)
        : h('span', { class: 'text-sm text-slate-400' }, t('common.noMou')),
      row.original.mou_starts_at || row.original.mou_ends_at
        ? h('span', { class: 'text-xs text-slate-500' }, `${formatDate(row.original.mou_starts_at)} - ${formatDate(row.original.mou_ends_at)}`)
        : null,
    ]),
  },
  {
    id: 'notes',
    header: t('companyPortal.partnerships.columns.notes'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-600' }, row.original.notes || '-'),
  },
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('companyPortal.partnerships.index.title')"
      :subtitle="t('companyPortal.partnerships.index.subtitle')"
      :icon="Handshake"
    />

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
