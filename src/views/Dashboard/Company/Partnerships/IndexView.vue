<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatDate } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/shared/PageHeader.vue';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { usePartnershipsQuery } from '@/hooks/Company/Partnerships/partnership.queries';
import { PARTNERSHIP_STATUS_VARIANTS } from '@/types/Company/Partnerships/partnership';
import { Handshake } from '@lucide/vue';
import type { Partnership, PartnershipFilters } from '@/types/Company/Partnerships/partnership';

const { t, te } = useI18n();

const { pageIndex, perPage, handlePageChange, handlePerPageChange } = usePagination();

const queryFilters = computed<PartnershipFilters>(() => ({ page: pageIndex.value, per_page: perPage.value }));

const { data, isLoading } = usePartnershipsQuery(queryFilters);
const items = computed<Partnership[]>(() => data.value?.data?.data ?? []);

const statusLabel = (status: string) => (te(`companyPortal.partnerships.status.${status}`) ? t(`companyPortal.partnerships.status.${status}`) : status);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('companyPortal.partnerships.index.title')"
      :subtitle="t('companyPortal.partnerships.index.subtitle')"
      :icon="Handshake"
    />

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('companyPortal.partnerships.columns.no') }}</TableHead>
              <TableHead>{{ t('companyPortal.partnerships.columns.school') }}</TableHead>
              <TableHead>{{ t('companyPortal.partnerships.columns.status') }}</TableHead>
              <TableHead>{{ t('companyPortal.partnerships.columns.quota') }}</TableHead>
              <TableHead>{{ t('companyPortal.partnerships.columns.mou') }}</TableHead>
              <TableHead>{{ t('companyPortal.partnerships.columns.notes') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <span class="font-bold text-navy-internity">{{ row.school.name }}</span>
                </TableCell>
                <TableCell>
                  <Badge :variant="PARTNERSHIP_STATUS_VARIANTS[row.status]">{{ statusLabel(row.status) }}</Badge>
                </TableCell>
                <TableCell>
                  <span class="text-sm text-slate-700">{{ row.allocated_quota ?? '-' }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span v-if="row.mou_number" class="text-sm text-slate-700">{{ row.mou_number }}</span>
                    <span v-else class="text-sm text-slate-400">{{ t('common.noMou') }}</span>
                    <span v-if="row.mou_starts_at || row.mou_ends_at" class="text-xs text-slate-500">
                      {{ formatDate(row.mou_starts_at) }} - {{ formatDate(row.mou_ends_at) }}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <span class="text-sm text-slate-600">{{ row.notes || '-' }}</span>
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
  </div>
</template>
