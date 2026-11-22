<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import { confirmThen } from '@/lib/confirm';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { useBranchesQuery, useCompanyOptionsQuery } from '@/hooks/Company/Branches/branch.queries';
import { useDeleteBranchMutation } from '@/hooks/Company/Branches/branch.mutations';
import { Store, Plus, Edit, Trash2, MapPin, ExternalLink } from '@lucide/vue';
import { HOLIDAY_POLICY_OPTIONS, type Branch, type BranchFilters } from '@/types/Company/Branches/branch';
import type { CompanyFilters } from '@/types/School/Companies/company';

const router = useRouter();
const { t, te } = useI18n();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.canManageCompanySettings && authStore.hasPermission('company-branches:create'));
const canUpdate = computed(() => authStore.canManageCompanySettings && authStore.hasPermission('company-branches:update'));
const canDelete = computed(() => authStore.canManageCompanySettings && authStore.hasPermission('company-branches:delete'));

const showCompanyFilter = computed(() => !authStore.isCompanyUser && authStore.hasPermission('companies:read'));
const companySearch = ref('');
const companyFilters = computed<CompanyFilters>(() => ({ per_page: 20, search: companySearch.value || undefined }));
const { data: companiesData, isFetching: isFetchingCompanies } = showCompanyFilter.value ? useCompanyOptionsQuery(companyFilters) : { data: ref(undefined), isFetching: ref(false) };
const companyOptions = computed(() => (companiesData.value?.data?.data ?? []).map((c) => ({ value: c.id, label: c.name })));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const search = ref('');
const debouncedSearch = useDebounce(search, 400);
watch(debouncedSearch, resetPage);
const companyId = ref<number | undefined>(undefined);

const queryFilters = computed<BranchFilters>(() => {
  const f: BranchFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (companyId.value) f.company_id = companyId.value;
  return f;
});

const { data, isLoading } = useBranchesQuery(queryFilters);
const { mutate: deleteBranch, isPending: isDeleting } = useDeleteBranchMutation();
const items = computed<Branch[]>(() => data.value?.data?.data ?? []);

const hasActiveFilters = computed(() => search.value.trim() !== '' || companyId.value !== undefined);

const handleResetFilters = () => {
  search.value = '';
  companyId.value = undefined;
  resetPage();
};

const handleCompanyChange = (value: unknown) => {
  companyId.value = value === null ? undefined : Number(value);
  resetPage();
};

const handleDelete = (branch: Branch) => {
  confirmThen({
    title: t('companyOps.branches.index.deleteTitle'),
    message: t('companyOps.branches.index.deleteMessage', { name: branch.name })
  }, () => deleteBranch(branch.id));
};

const mapsUrl = (branch: Branch) => `https://www.google.com/maps?q=${branch.latitude},${branch.longitude}`;

const getHolidayPolicyLabel = (policy: string | null | undefined) => {
  const option = HOLIDAY_POLICY_OPTIONS.find((o) => o.value === policy);
  if (!option) return null;
  const labelKey = `companyOps.branches.holidayPolicy.${option.value}.label`;
  return te(labelKey) ? t(labelKey) : option.value;
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('companyOps.branches.index.title')"
      :subtitle="t('companyOps.branches.index.subtitle')"
      :icon="Store"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'company.branches.create' })">
          <Plus class="w-4 h-4 " /> {{ t('companyOps.branches.index.add') }}
        </Button>
      </template>
    </PageHeader>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Input v-model="search" :placeholder="t('companyOps.branches.index.searchPlaceholder')" @update:model-value="resetPage" />

          <AsyncSelect
            v-if="showCompanyFilter"
            v-model:search="companySearch"
            :model-value="companyId ?? null"
            :options="companyOptions"
            :loading="isFetchingCompanies"
            :placeholder="t('companyOps.shared.company')"
            clearable
            @update:model-value="handleCompanyChange"
          />
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('companyOps.shared.no') }}</TableHead>
              <TableHead>{{ t('companyOps.shared.branch') }}</TableHead>
              <TableHead>{{ t('companyOps.branches.columns.address') }}</TableHead>
              <TableHead>{{ t('companyOps.branches.columns.location') }}</TableHead>
              <TableHead>{{ t('companyOps.branches.columns.radius') }}</TableHead>
              <TableHead>{{ t('companyOps.branches.columns.holidayPolicy') }}</TableHead>
              <TableHead>{{ t('companyOps.shared.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <div class="flex max-w-xs min-w-40 flex-col break-words whitespace-normal" :title="row.name">
                    <span class="line-clamp-2 font-bold text-navy-internity">{{ row.name }}</span>
                    <span v-if="showCompanyFilter && row.company" class="line-clamp-1 text-xs text-slate-500">{{ row.company.name }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <span
                    class="line-clamp-2 max-w-sm min-w-56 break-words whitespace-normal text-sm text-slate-600"
                    :title="row.address || undefined"
                  >
                    {{ row.address || '-' }}
                  </span>
                </TableCell>
                <TableCell>
                  <span v-if="row.latitude === null || row.longitude === null" class="text-sm text-slate-400">
                    {{ t('companyOps.branches.index.notSet') }}
                  </span>
                  <a
                    v-else
                    :href="mapsUrl(row)"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="flex items-center gap-1 text-xs text-teal-600 hover:underline"
                  >
                    <MapPin class="w-3 h-3" />
                    {{ Number(row.latitude).toFixed(5) }}, {{ Number(row.longitude).toFixed(5) }}
                    <ExternalLink class="w-3 h-3" />
                  </a>
                </TableCell>
                <TableCell>
                  <span class="text-sm text-slate-700">{{ row.geofence_radius ? `${row.geofence_radius} m` : '-' }}</span>
                </TableCell>
                <TableCell>
                  <Badge v-if="getHolidayPolicyLabel(row.holiday_policy)" variant="outline">
                    {{ getHolidayPolicyLabel(row.holiday_policy) }}
                  </Badge>
                  <span v-else class="text-sm text-slate-400">-</span>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      v-if="canUpdate"
                      variant="outline"
                      size="icon"
                      :title="t('companyOps.shared.edit')"
                      @click="router.push({ name: 'company.branches.edit', params: { id: row.id } })"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canDelete"
                      variant="destructive"
                      size="icon"
                      :title="t('common.actions.delete')"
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
  </div>
</template>
