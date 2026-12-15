<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { School, Plus, Eye, Edit, Trash2 } from '@lucide/vue';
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
import { usePlatformSchoolsListQuery } from '@/hooks/Platform/TenantProvisioning/tenantProvisioning.queries';
import { useDeletePlatformSchoolMutation } from '@/hooks/Platform/TenantProvisioning/tenantProvisioning.mutations';
import type { PlatformSchool, PlatformTenantFilters } from '@/types/Platform/TenantProvisioning/tenantProvisioning';

const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('platform-schools:create'));
const canUpdate = computed(() => authStore.hasPermission('platform-schools:update'));
const canDelete = computed(() => authStore.hasPermission('platform-schools:delete'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const search = ref('');
const debouncedSearch = useDebounce(search, 400);

const queryFilters = computed<PlatformTenantFilters>(() => ({
  page: pageIndex.value,
  per_page: perPage.value,
  ...(debouncedSearch.value.trim() ? { search: debouncedSearch.value.trim() } : {}),
}));

const { data, isLoading } = usePlatformSchoolsListQuery(queryFilters);
const { mutate: deleteSchool, isPending: isDeleting } = useDeletePlatformSchoolMutation();

const items = computed<PlatformSchool[]>(() => data.value?.data?.data ?? []);
const hasActiveFilters = computed(() => search.value.trim() !== '');

const handleResetFilters = () => {
  search.value = '';
  resetPage();
};

const handleDelete = (item: PlatformSchool) => {
  confirmThen({
    title: t('platform.tenantProvisioning.schoolsIndex.deleteConfirm.title'),
    message: t('platform.tenantProvisioning.schoolsIndex.deleteConfirm.message', { name: item.name }),
  }, () => deleteSchool(item.id));
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('platform.tenantProvisioning.schoolsIndex.title')"
      :subtitle="t('platform.tenantProvisioning.schoolsIndex.subtitle')"
      :icon="School"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'platform.schools.create' })">
          <Plus class="w-4 h-4" />
          {{ t('platform.tenantProvisioning.schoolsIndex.add') }}
        </Button>
      </template>
    </PageHeader>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Input
            v-model="search"
            :placeholder="t('platform.tenantProvisioning.schoolsIndex.searchPlaceholder')"
            @update:model-value="resetPage"
          />
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('platform.tenantProvisioning.schoolsIndex.columns.no') }}</TableHead>
              <TableHead>{{ t('platform.tenantProvisioning.schoolsIndex.columns.school') }}</TableHead>
              <TableHead>{{ t('platform.tenantProvisioning.schoolsIndex.columns.admin') }}</TableHead>
              <TableHead>{{ t('platform.tenantProvisioning.schoolsIndex.columns.timezone') }}</TableHead>
              <TableHead class="text-center">{{ t('platform.tenantProvisioning.schoolsIndex.columns.users') }}</TableHead>
              <TableHead>{{ t('platform.tenantProvisioning.schoolsIndex.columns.createdAt') }}</TableHead>
              <TableHead>{{ t('platform.tenantProvisioning.schoolsIndex.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(item, idx) in items" :key="item.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="font-semibold text-navy-internity">{{ item.name }}</span>
                    <span class="text-xs text-slate-500">{{ item.npsn }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div v-if="item.admin_user" class="flex flex-col">
                    <span class="text-sm font-medium text-slate-700">{{ item.admin_user.full_name }}</span>
                    <span class="text-xs text-slate-500">{{ item.admin_user.email }}</span>
                  </div>
                  <span v-else class="text-xs text-slate-400">-</span>
                </TableCell>
                <TableCell>
                  <span class="text-sm text-slate-600">{{ item.timezone || '-' }}</span>
                </TableCell>
                <TableCell class="text-center">
                  <span class="text-sm font-medium text-slate-700">{{ item.users_count ?? 0 }}</span>
                </TableCell>
                <TableCell>
                  <span class="text-xs text-slate-500">{{ formatDate(item.created_at) }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      :title="t('platform.tenantProvisioning.schoolsIndex.actionDetail')"
                      @click="router.push({ name: 'platform.schools.detail', params: { id: item.id } })"
                    >
                      <Eye class="w-4 h-4 text-slate-600" />
                    </Button>
                    <Button
                      v-if="canUpdate"
                      variant="outline"
                      size="icon"
                      :title="t('platform.tenantProvisioning.schoolsIndex.actionEdit')"
                      @click="router.push({ name: 'platform.schools.edit', params: { id: item.id } })"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canDelete"
                      variant="destructive"
                      size="icon"
                      :title="t('platform.tenantProvisioning.schoolsIndex.actionDelete')"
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
