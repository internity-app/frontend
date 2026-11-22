<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import { confirmThen } from '@/lib/confirm';
import { getRoleTypeVariant } from '@/lib/display';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { useCompanyOptionsQuery } from '@/hooks/Company/Branches/branch.queries';
import { useSupervisorsQuery } from '@/hooks/Company/Supervisors/supervisor.queries';
import { useDeleteSupervisorMutation } from '@/hooks/Company/Supervisors/supervisor.mutations';
import { UserCog, Plus, Edit, Trash2 } from '@lucide/vue';
import type { Supervisor, SupervisorFilters } from '@/types/Company/Supervisors/supervisor';
import type { CompanyFilters } from '@/types/School/Companies/company';

const router = useRouter();
const authStore = useAuthStore();
const { t } = useI18n();

const canCreate = computed(() => authStore.canManageCompanySettings && authStore.hasPermission('company-staffs:create'));
const canUpdate = computed(() => authStore.canManageCompanySettings && authStore.hasPermission('company-staffs:update'));
const canDelete = computed(() => authStore.canManageCompanySettings && authStore.hasPermission('company-staffs:delete'));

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

const queryFilters = computed<SupervisorFilters>(() => {
  const f: SupervisorFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (companyId.value) f.company_id = companyId.value;
  return f;
});

const { data, isLoading } = useSupervisorsQuery(queryFilters);
const { mutate: deleteSupervisor, isPending: isDeleting } = useDeleteSupervisorMutation();
const items = computed<Supervisor[]>(() => data.value?.data?.data ?? []);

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

const handleDelete = (supervisor: Supervisor) => {
  confirmThen({
    title: t('companyAdmin.supervisors.index.deleteTitle'),
    message: t('companyAdmin.supervisors.index.deleteMessage', { name: supervisor.full_name ?? t('companyAdmin.supervisors.index.fallbackName') })
  }, () => deleteSupervisor(supervisor.id));
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('companyAdmin.supervisors.index.title')"
      :subtitle="t('companyAdmin.supervisors.index.subtitle')"
      :icon="UserCog"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'company.supervisors.create' })">
          <Plus class="w-4 h-4" /> {{ t('companyAdmin.supervisors.index.add') }}
        </Button>
      </template>
    </PageHeader>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Input v-model="search" :placeholder="t('companyAdmin.supervisors.index.searchPlaceholder')" @update:model-value="resetPage" />

          <AsyncSelect
            v-if="showCompanyFilter"
            v-model:search="companySearch"
            :model-value="companyId ?? null"
            :options="companyOptions"
            :loading="isFetchingCompanies"
            :placeholder="t('companyAdmin.supervisors.form.company')"
            clearable
            @update:model-value="handleCompanyChange"
          />
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('companyAdmin.supervisors.index.columns.no') }}</TableHead>
              <TableHead>{{ t('companyAdmin.supervisors.index.columns.staff') }}</TableHead>
              <TableHead>{{ t('companyAdmin.supervisors.index.columns.contact') }}</TableHead>
              <TableHead>{{ t('companyAdmin.supervisors.index.columns.branches') }}</TableHead>
              <TableHead>{{ t('companyAdmin.supervisors.index.columns.role') }}</TableHead>
              <TableHead>{{ t('companyAdmin.supervisors.index.columns.status') }}</TableHead>
              <TableHead>{{ t('companyAdmin.supervisors.index.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="font-bold text-navy-internity">{{ row.full_name || '-' }}</span>
                    <span class="text-xs text-slate-500">{{ row.position || '-' }}</span>
                    <span v-if="showCompanyFilter && row.company" class="line-clamp-1 text-xs text-slate-400">{{ row.company.name }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="text-sm text-slate-700">{{ row.email || '-' }}</span>
                    <span class="text-xs text-slate-500">{{ row.phone_number || '-' }}</span>
                    <span v-if="row.username" class="text-xs text-slate-400">@{{ row.username }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div v-if="row.company_branches.length" class="flex flex-wrap gap-1">
                    <Badge v-for="b in row.company_branches" :key="b.id" variant="secondary">{{ b.name }}</Badge>
                  </div>
                  <span v-else class="text-sm text-slate-500">-</span>
                </TableCell>
                <TableCell>
                  <Badge v-if="row.role" :variant="getRoleTypeVariant('company')" class="px-2.5 py-1">{{ row.role.name }}</Badge>
                  <span v-else class="text-sm text-slate-400">-</span>
                </TableCell>
                <TableCell>
                  <Badge :variant="row.is_active ? 'success' : 'secondary'">
                    {{ row.is_active ? t('companyAdmin.supervisors.index.active') : t('companyAdmin.supervisors.index.inactive') }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      v-if="canUpdate"
                      variant="outline"
                      size="icon"
                      :title="t('companyAdmin.supervisors.index.edit')"
                      @click="router.push({ name: 'company.supervisors.edit', params: { id: row.id } })"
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
