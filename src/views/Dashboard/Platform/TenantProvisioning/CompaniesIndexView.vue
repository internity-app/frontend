<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { Building2, Plus, Eye, Edit, Trash2 } from '@lucide/vue';
import { useAuthStore } from '@/lib/stores/auth';
import { confirmThen } from '@/lib/confirm';
import { formatDate } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { usePlatformCompaniesListQuery } from '@/hooks/Platform/TenantProvisioning/tenantProvisioning.queries';
import { useDeletePlatformCompanyMutation } from '@/hooks/Platform/TenantProvisioning/tenantProvisioning.mutations';
import type { PlatformCompany, PlatformTenantFilters } from '@/types/Platform/TenantProvisioning/tenantProvisioning';

const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('platform-companies:create'));
const canUpdate = computed(() => authStore.hasPermission('platform-companies:update'));
const canDelete = computed(() => authStore.hasPermission('platform-companies:delete'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const search = ref('');
const debouncedSearch = useDebounce(search, 400);

const queryFilters = computed<PlatformTenantFilters>(() => ({
  page: pageIndex.value,
  per_page: perPage.value,
  ...(debouncedSearch.value.trim() ? { search: debouncedSearch.value.trim() } : {}),
}));

const { data, isLoading } = usePlatformCompaniesListQuery(queryFilters);
const { mutate: deleteCompany, isPending: isDeleting } = useDeletePlatformCompanyMutation();

const items = computed<PlatformCompany[]>(() => data.value?.data?.data ?? []);
const hasActiveFilters = computed(() => search.value.trim() !== '');

const handleResetFilters = () => {
  search.value = '';
  resetPage();
};

const handleDelete = (item: PlatformCompany) => {
  confirmThen({
    title: t('platform.tenantProvisioning.companiesIndex.deleteConfirm.title'),
    message: t('platform.tenantProvisioning.companiesIndex.deleteConfirm.message', { name: item.name }),
  }, () => deleteCompany(item.id));
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('platform.tenantProvisioning.companiesIndex.title')"
      :subtitle="t('platform.tenantProvisioning.companiesIndex.subtitle')"
      :icon="Building2"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'platform.companies.create' })">
          <Plus class="w-4 h-4" />
          {{ t('platform.tenantProvisioning.companiesIndex.add') }}
        </Button>
      </template>
    </PageHeader>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Input
            v-model="search"
            :placeholder="t('platform.tenantProvisioning.companiesIndex.searchPlaceholder')"
            @update:model-value="resetPage"
          />
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('platform.tenantProvisioning.companiesIndex.columns.no') }}</TableHead>
              <TableHead>{{ t('platform.tenantProvisioning.companiesIndex.columns.company') }}</TableHead>
              <TableHead>{{ t('platform.tenantProvisioning.companiesIndex.columns.admin') }}</TableHead>
              <TableHead class="text-center">{{ t('platform.tenantProvisioning.companiesIndex.columns.branches') }}</TableHead>
              <TableHead class="text-center">{{ t('platform.tenantProvisioning.companiesIndex.columns.partnerships') }}</TableHead>
              <TableHead>{{ t('platform.tenantProvisioning.companiesIndex.columns.createdAt') }}</TableHead>
              <TableHead>{{ t('platform.tenantProvisioning.companiesIndex.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(item, idx) in items" :key="item.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="font-semibold text-navy-internity">{{ item.name }}</span>
                    <span class="text-xs text-slate-500">{{ item.email || item.website || '-' }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <span class="text-sm text-slate-700">{{ item.admin_supervisor?.full_name || '-' }}</span>
                </TableCell>
                <TableCell class="text-center">
                  <span class="text-sm font-medium text-slate-700">{{ item.branches_count ?? 0 }}</span>
                </TableCell>
                <TableCell class="text-center">
                  <span class="text-sm font-medium text-slate-700">{{ item.partnerships_count ?? 0 }}</span>
                </TableCell>
                <TableCell>
                  <span class="text-xs text-slate-500">{{ formatDate(item.created_at) }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      :title="t('platform.tenantProvisioning.companiesIndex.actionDetail')"
                      @click="router.push({ name: 'platform.companies.detail', params: { id: item.id } })"
                    >
                      <Eye class="w-4 h-4 text-slate-600" />
                    </Button>
                    <Button
                      v-if="canUpdate"
                      variant="outline"
                      size="icon"
                      :title="t('platform.tenantProvisioning.companiesIndex.actionEdit')"
                      @click="router.push({ name: 'platform.companies.edit', params: { id: item.id } })"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canDelete"
                      variant="destructive"
                      size="icon"
                      :title="t('platform.tenantProvisioning.companiesIndex.actionDelete')"
                      :disabled="isDeleting"
                      @click="handleDelete(item)"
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
