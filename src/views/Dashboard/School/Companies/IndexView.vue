<script setup lang="ts">
import { formatDate } from '@/lib/date';
import { h, ref, computed } from 'vue';
import { confirmThen } from '@/lib/confirm';
import { usePagination } from '@/composables/Common/usePagination';

import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { useAuthStore } from '@/stores/auth';
import { Plus, Search, Edit,Trash2, Upload, Eye, MailPlus, Globe, Mail } from '@lucide/vue';
import ImportCompanyModal from './_components/ImportCompanyModal.vue';

import { useSchoolCompaniesQuery } from '@/hooks/School/Companies/company.queries';
import { useSchoolCategoriesListQuery } from '@/hooks/School/Categories/category.queries';
import { useDeleteCompanyMutation, useExportCompaniesMutation } from '@/hooks/School/Companies/company.mutations';
import ExportFormatMenu from '@/components/ui/ExportFormatMenu.vue';import type { ColumnDef } from '@tanstack/vue-table';
import { Badge } from '@/components/ui/badge';
import { PARTNERSHIP_STATUS_BADGE, type PartnershipStatus } from '@/types/School/Companies/company';
import type { Company, CompanyFilters } from '@/types/School/Companies/company';
import type { ReportExportFormat } from '@/types/api';

const router = useRouter();
const { t, te } = useI18n();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('companies:create'));
const canUpdate = computed(() => authStore.hasPermission('companies:update'));
const canDelete = computed(() => authStore.hasPermission('companies:delete'));
const canConnect = computed(() => canCreate.value || canUpdate.value);
const canExport = computed(() => authStore.hasPermission('companies:export'));
const isImportModalOpen = ref(false);

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const search = ref('');
const filterStatus = ref<PartnershipStatus | 'all'>('all');
const filterCategory = ref<string>('all');
const filterMapping = ref<'all' | 'mapped' | 'unmapped'>('all');
const isMajorHead = computed(() => (authStore.user?.profile?.head_of_major_ids?.length ?? 0) > 0);
const defaultScope = isMajorHead.value ? 'majors' : 'all';
const filterScope = ref<'majors' | 'all'>(defaultScope);

const debouncedSearch = useDebounce(search, 400);

const canReadCategories = authStore.hasPermission('categories:read');
const { data: categoriesData } = canReadCategories ? useSchoolCategoriesListQuery() : { data: ref(undefined) };
const categoryOptions = computed(() => categoriesData.value?.data?.data ?? []);

const queryFilters = computed(() => {
  const f: CompanyFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filterStatus.value !== 'all') f.partnership_status = filterStatus.value;
  if (filterCategory.value !== 'all') f.category_id = Number(filterCategory.value);
  if (filterMapping.value !== 'all') f.has_categories = filterMapping.value === 'mapped';
  if (filterScope.value === 'all') f.scope = 'all';
  return f;
});

const hasActiveFilters = computed(() =>
  search.value.trim() !== '' || filterStatus.value !== 'all' || filterCategory.value !== 'all' || filterMapping.value !== 'all' || filterScope.value !== defaultScope
);

const handleResetFilters = () => {
  search.value = '';
  filterStatus.value = 'all';
  filterCategory.value = 'all';
  filterMapping.value = 'all';
  filterScope.value = defaultScope;
  resetPage();
};

const handleStatusChange = (value: unknown) => {
  filterStatus.value = value as PartnershipStatus | 'all';
  resetPage();
};

const handleCategoryChange = (value: unknown) => {
  filterCategory.value = String(value);
  resetPage();
};

const handleMappingChange = (value: unknown) => {
  filterMapping.value = value === 'mapped' || value === 'unmapped' ? value : 'all';
  resetPage();
};

const handleScopeChange = (value: unknown) => {
  filterScope.value = value === 'all' ? 'all' : 'majors';
  resetPage();
};

const MAX_VISIBLE_CATEGORIES = 2;

const { data, isLoading } = useSchoolCompaniesQuery(queryFilters);
const deleteMutation = useDeleteCompanyMutation();
const { mutate: exportCompanies, isPending: isExporting } = useExportCompaniesMutation();

const handleExport = (format: ReportExportFormat) => {
  const { page, per_page, ...activeFilters } = queryFilters.value;
  exportCompanies({ ...activeFilters, format });
};

const openCreate = () => {
  router.push({ name: 'school.companies.create' });
};

const openEdit = (item: Company) => {
  router.push({ name: 'school.companies.edit', params: { id: item.id } });
};

const handleDelete = (item: Company) => {
  confirmThen({
    title: t('schoolPlacement.companies.index.deleteConfirm.title'),
    message: t('schoolPlacement.companies.index.deleteConfirm.message', { name: item.name })
  }, () => deleteMutation.mutate(item.id));
};

const normalizeUrl = (website: string) => (website.startsWith('http') ? website : `https://${website}`);

const getPartnershipLabel = (status: PartnershipStatus) => {
  const key = `schoolPlacement.companies.partnershipStatus.${status}`;
  return te(key) ? t(key) : status;
};

const columns = computed<ColumnDef<Company>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolPlacement.companies.index.columns.no')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * perPage.value + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    accessorKey: 'name',
    header: t('schoolPlacement.companies.index.columns.company'),
    cell: ({ row }) => {
      const company = row.original;
      return h('div', { class: 'flex flex-col gap-0.5' }, [
        h('span', { class: 'font-bold text-navy-internity' }, company.name),
        company.email
          ? h('span', { class: 'flex items-center gap-1 text-xs text-slate-500' }, [h(Mail, { class: 'w-3 h-3' }), company.email])
          : null,
        company.website
          ? h('a', {
              href: normalizeUrl(company.website),
              target: '_blank',
              rel: 'noopener noreferrer',
              class: 'flex items-center gap-1 text-xs text-teal-600 hover:underline'
            }, [h(Globe, { class: 'w-3 h-3' }), company.website])
          : null
      ]);
    }
  },
  {
    accessorKey: 'partnership_status',
    header: t('schoolPlacement.companies.index.columns.partnership'),
    cell: ({ row }) => {
      const status = row.original.partnership_status;
      const badge = status ? PARTNERSHIP_STATUS_BADGE[status] : null;

      return h(Badge, { variant: badge?.variant ?? 'outline' }, () => status ? getPartnershipLabel(status) : t('schoolPlacement.companies.notPartner'));
    }
  },
  {
    id: 'categories',
    header: t('schoolPlacement.companies.index.columns.categories'),
    cell: ({ row }) => {
      const categories = row.original.categories ?? [];
      if (categories.length === 0) {
        return h('span', { class: 'text-xs text-slate-400' }, t('schoolPlacement.companies.index.noCategory'));
      }
      const hidden = categories.length - MAX_VISIBLE_CATEGORIES;
      return h('div', { class: 'flex max-w-56 flex-wrap gap-1', title: categories.map((category) => category.name).join(', ') }, [
        ...categories.slice(0, MAX_VISIBLE_CATEGORIES).map((category) => h(Badge, { key: category.id, variant: 'tealSoft' }, () => category.name)),
        hidden > 0 ? h(Badge, { variant: 'neutralSoft' }, () => `+${hidden}`) : null
      ]);
    }
  },
  {
    id: 'mou',
    header: t('schoolPlacement.companies.index.columns.mou'),
    cell: ({ row }) => {
      const company = row.original;
      if (!company.mou_number && !company.mou_starts_at && !company.mou_ends_at) {
        return h('span', { class: 'text-sm text-slate-400' }, t('common.noMou'));
      }
      return h('div', { class: 'flex flex-col' }, [
        h('span', { class: 'text-sm font-medium text-slate-700' }, company.mou_number || t('common.noMou')),
        h('span', { class: 'text-xs text-slate-500' }, `${formatDate(company.mou_starts_at)} - ${formatDate(company.mou_ends_at)}`)
      ]);
    }
  },
  {
    id: 'quota',
    header: t('schoolPlacement.companies.index.columns.quota'),
    cell: ({ row }) => {
      const { student_quota: quota, active_placements_count: used } = row.original;
      if (quota === null) {
        return h('div', { class: 'flex flex-col' }, [
          h('span', { class: 'text-sm text-slate-600' }, t('schoolPlacement.companies.index.activeStudents', { count: used })),
          h('span', { class: 'text-xs text-slate-400' }, t('schoolPlacement.companies.index.quotaUnlimited'))
        ]);
      }

      const percent = quota > 0 ? Math.min(100, Math.round((used / quota) * 100)) : 0;
      const isFull = quota > 0 && used >= quota;
      const barColor = isFull ? 'bg-red-500' : percent >= 75 ? 'bg-amber-500' : 'bg-teal-internity';

      return h('div', { class: 'flex flex-col gap-1' }, [
        h('div', { class: 'flex items-center gap-2' }, [
          h('span', { class: 'text-sm font-semibold text-slate-700' }, `${used} / ${quota}`),
          isFull ? h(Badge, { variant: 'destructive' }, () => t('schoolPlacement.companies.index.full')) : null
        ]),
        h('div', { class: 'h-1.5 w-24 overflow-hidden rounded-full bg-slate-100' }, [
          h('div', { class: `h-full rounded-full ${barColor}`, style: { width: `${percent}%` } })
        ])
      ]);
    }
  },
  {
    accessorKey: 'created_at',
    header: t('schoolPlacement.companies.index.columns.createdAt'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-600' }, formatDate(row.original.created_at))
  },
  {
    id: 'actions',
    header: t('schoolPlacement.companies.index.columns.actions'),
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('schoolPlacement.companies.index.actionDetail'),
          onClick: () => router.push({ name: 'school.companies.detail', params: { id: row.original.id } })
        }, () => h(Eye, { class: 'w-4 h-4 text-slate-600' })),
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('schoolPlacement.companies.index.actionEdit'),
          onClick: () => openEdit(row.original)
        }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })),
        canDelete.value && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: t('schoolPlacement.companies.index.actionDelete'),
          onClick: () => handleDelete(row.original)
        }, () => h(Trash2, { class: 'w-4 h-4' }))
      ]);
    }
  }
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader :title="t('schoolPlacement.companies.index.title')" :subtitle="t('schoolPlacement.companies.index.subtitle')">
      <template #action>
        <ExportFormatMenu v-if="canExport" :label="t('schoolPlacement.companies.index.export')" :loading="isExporting" @select="handleExport" />
        <Button v-if="canCreate" variant="navy" @click="openCreate">
          <Plus class="w-4 h-4" />
          {{ t('schoolPlacement.companies.index.add') }}
        </Button>
        <Button variant="outline" @click="$router.push({ name: 'school.companies.invitations' })">
          <MailPlus class="w-4 h-4" />
          {{ t('schoolPlacement.companies.index.invitations') }}
        </Button>
        <Button v-if="canCreate" variant="gradientNavy" @click="isImportModalOpen = true">
          <Upload class="w-4 h-4" />
          {{ t('schoolPlacement.companies.index.importExcel') }}
        </Button>
        <Button v-if="canConnect" variant="outline" @click="$router.push({ name: 'school.companies.connect' })">
          <Search class="w-4 h-4" />
          {{ t('schoolPlacement.companies.index.searchDirectory') }}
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
          <Input v-model="search" :placeholder="t('schoolPlacement.companies.index.searchPlaceholder')" @update:model-value="resetPage" />
          <Select :model-value="filterStatus" @update:model-value="handleStatusChange">
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolPlacement.companies.index.statusPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPlacement.companies.index.allStatuses') }}</SelectItem>
              <SelectItem v-for="(_badge, status) in PARTNERSHIP_STATUS_BADGE" :key="status" :value="status">
                {{ getPartnershipLabel(status) }}
              </SelectItem>
            </SelectContent>
          </Select>
          <Select v-if="canReadCategories" :model-value="filterCategory" @update:model-value="handleCategoryChange">
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolPlacement.companies.index.categoryPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPlacement.companies.index.allCategories') }}</SelectItem>
              <SelectItem v-for="category in categoryOptions" :key="category.id" :value="String(category.id)">
                {{ category.name }}
              </SelectItem>
            </SelectContent>
          </Select>
          <Select v-if="canReadCategories" :model-value="filterMapping" @update:model-value="handleMappingChange">
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolPlacement.companies.index.mappingPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPlacement.companies.index.allMappings') }}</SelectItem>
              <SelectItem value="mapped">{{ t('schoolPlacement.companies.index.mapped') }}</SelectItem>
              <SelectItem value="unmapped">{{ t('schoolPlacement.companies.index.unmapped') }}</SelectItem>
            </SelectContent>
          </Select>
          <Select v-if="isMajorHead" :model-value="filterScope" @update:model-value="handleScopeChange">
            <SelectTrigger class="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="majors">{{ t('schoolPlacement.companies.index.scopeMajors') }}</SelectItem>
              <SelectItem value="all">{{ t('schoolPlacement.companies.index.scopeAll') }}</SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </template>
    </BaseTable>

    <ImportCompanyModal v-model:open="isImportModalOpen" />
  </div>
</template>
