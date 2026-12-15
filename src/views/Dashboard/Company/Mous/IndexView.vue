<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDate } from '@/lib/date';
import { translateOr } from '@/lib/display';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/shared/PageHeader.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { useCompanyMousQuery } from '@/hooks/Company/Mous/mou.queries';
import { MOU_STATUS_VARIANTS } from '@/types/School/Mous/mou';
import { FileSignature, Eye } from '@lucide/vue';
import type { CompanyMou, CompanyMouFilters } from '@/types/Company/Mous/mou';

const { t } = useI18n();
const router = useRouter();

const { pageIndex, perPage, handlePageChange, handlePerPageChange } = usePagination();

const queryFilters = computed<CompanyMouFilters>(() => ({
  page: pageIndex.value,
  per_page: perPage.value,
}));

const { data, isLoading } = useCompanyMousQuery(queryFilters);
const items = computed<CompanyMou[]>(() => data.value?.data?.data ?? []);

const schoolName = (mou: CompanyMou) => mou.school?.name ?? '-';
const statusLabel = (status: string) => translateOr(`companyPortal.mous.status.${status}`, status);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('companyPortal.mous.index.title')"
      :subtitle="t('companyPortal.mous.index.subtitle')"
      :icon="FileSignature"
    />

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('companyPortal.mous.columns.no') }}</TableHead>
              <TableHead>{{ t('companyPortal.mous.columns.mou') }}</TableHead>
              <TableHead>{{ t('companyPortal.mous.columns.school') }}</TableHead>
              <TableHead>{{ t('companyPortal.mous.columns.status') }}</TableHead>
              <TableHead>{{ t('companyPortal.mous.columns.period') }}</TableHead>
              <TableHead>{{ t('companyPortal.mous.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="font-bold text-navy-internity">{{ row.mou_number }}</span>
                    <span class="text-xs text-slate-500">{{ row.title }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <span class="text-sm text-slate-700">{{ schoolName(row) }}</span>
                </TableCell>
                <TableCell>
                  <Badge :variant="MOU_STATUS_VARIANTS[row.status]">{{ statusLabel(row.status) }}</Badge>
                </TableCell>
                <TableCell>
                  <span class="text-sm text-slate-600">{{ t('companyPortal.mous.periodRange', { start: formatDate(row.starts_at), end: formatDate(row.ends_at) }) }}</span>
                </TableCell>
                <TableCell>
                  <Button
                    variant="outline"
                    size="icon"
                    :title="t('companyPortal.mous.index.view')"
                    @click="router.push({ name: 'company.mous.detail', params: { id: row.id } })"
                  >
                    <Eye class="w-4 h-4 text-slate-600" />
                  </Button>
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
