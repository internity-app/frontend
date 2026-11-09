<script setup lang="ts">
import { h, ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDate } from '@/lib/date';
import { useAuthStore } from '@/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCompanyMousQuery } from '@/hooks/Company/Mous/mou.queries';
import { usePartnershipsQuery } from '@/hooks/Company/Partnerships/partnership.queries';
import { MOU_STATUS_VARIANTS } from '@/types/School/Mous/mou';
import { FileSignature, Eye } from '@lucide/vue';
import type { ColumnDef } from '@tanstack/vue-table';
import type { CompanyMou, CompanyMouFilters } from '@/types/Company/Mous/mou';
import type { PartnershipFilters } from '@/types/Company/Partnerships/partnership';

const { t, te } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const schoolId = ref<number | null>(null);

watch(schoolId, resetPage);

const queryFilters = computed<CompanyMouFilters>(() => {
  const f: CompanyMouFilters = { page: pageIndex.value, per_page: perPage.value };
  if (schoolId.value) f.school_id = schoolId.value;
  return f;
});

const { data, isLoading } = useCompanyMousQuery(queryFilters);

const canReadPartnerships = computed(() => authStore.hasPermission('partnerships:read'));
const schoolOptionFilters = ref<PartnershipFilters>({ per_page: 100 });
const { data: partnershipsData } = usePartnershipsQuery(schoolOptionFilters, canReadPartnerships);
const schools = computed(() => (partnershipsData.value?.data?.data ?? []).map((p) => p.school));

const schoolName = (mou: CompanyMou) => mou.school?.name ?? '-';
const statusLabel = (status: string) => (te(`companyPortal.mous.status.${status}`) ? t(`companyPortal.mous.status.${status}`) : status);

const hasActiveFilters = computed(() => schoolId.value !== null);

const handleResetFilters = () => {
  schoolId.value = null;
  resetPage();
};

const columns = computed<ColumnDef<CompanyMou>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('companyPortal.mous.columns.no')),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  {
    id: 'mou',
    header: t('companyPortal.mous.columns.mou'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.mou_number),
      h('span', { class: 'text-xs text-slate-500' }, row.original.title),
    ]),
  },
  {
    id: 'school',
    header: t('companyPortal.mous.columns.school'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700' }, schoolName(row.original)),
  },
  {
    accessorKey: 'status',
    header: t('companyPortal.mous.columns.status'),
    cell: ({ row }) => h(Badge, { variant: MOU_STATUS_VARIANTS[row.original.status] }, () => statusLabel(row.original.status)),
  },
  {
    id: 'period',
    header: t('companyPortal.mous.columns.period'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-600' }, `${formatDate(row.original.starts_at)} - ${formatDate(row.original.ends_at)}`),
  },
  {
    id: 'actions',
    header: t('companyPortal.mous.columns.actions'),
    cell: ({ row }) => h(Button, {
      variant: 'outline',
      size: 'icon',
      title: t('companyPortal.mous.index.view'),
      onClick: () => router.push({ name: 'company.mous.detail', params: { id: row.original.id } }),
    }, () => h(Eye, { class: 'w-4 h-4 text-slate-600' })),
  },
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('companyPortal.mous.index.title')"
      :subtitle="t('companyPortal.mous.index.subtitle')"
      :icon="FileSignature"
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
    >
      <template v-if="canReadPartnerships" #toolbar>
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Select
            :model-value="schoolId ? String(schoolId) : 'all'"
            @update:model-value="(v) => schoolId = v === 'all' ? null : Number(v)"
          >
            <SelectTrigger>
              <SelectValue :placeholder="t('companyPortal.mous.index.schoolPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('companyPortal.mous.index.allSchools') }}</SelectItem>
              <SelectItem v-for="school in schools" :key="school.id" :value="String(school.id)">{{ school.name }}</SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </template>
    </BaseTable>
  </div>
</template>
