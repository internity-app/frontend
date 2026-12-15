<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { formatDate } from '@/lib/date';
import { translateOr } from '@/lib/display';
import { useAuthStore } from '@/lib/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { useMousQuery } from '@/hooks/School/Mous/mou.queries';
import { useSubmitMouMutation } from '@/hooks/School/Mous/mou.mutations';
import { confirmThen } from '@/lib/confirm';
import { useSchoolCompaniesQuery } from '@/hooks/School/Companies/company.queries';
import { MOU_STATUS_OPTIONS, MOU_STATUS_VARIANTS } from '@/types/School/Mous/mou';
import { FileSignature, Plus, Eye, Send } from '@lucide/vue';
import type { Mou, MouFilters, MouStatus } from '@/types/School/Mous/mou';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('mous:create'));
const canSubmit = computed(() => authStore.hasPermission('mous:update') || authStore.hasPermission('mous:create'));
const canReadCompanies = computed(() => authStore.hasPermission('companies:read'));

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

const statusLabel = (status: string) => translateOr(`schoolMous.status.${status}`, status);

const queryFilters = computed<MouFilters>(() => {
  const f: MouFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filterStatus.value !== 'all') f.status = filterStatus.value;
  if (companyId.value) f.company_id = companyId.value;
  return f;
});

watch([debouncedSearch, filterStatus, companyId], resetPage);

const { data, isLoading } = useMousQuery(queryFilters);
const items = computed<Mou[]>(() => data.value?.data?.data ?? []);
const companyFilters = computed(() => ({
  per_page: 20,
  ...(companySearch.value.trim() ? { search: companySearch.value.trim() } : {}),
}));
const { data: companiesData, isFetching: isFetchingCompanies } = useSchoolCompaniesQuery(companyFilters, canReadCompanies);
const companyOptions = computed(() => (companiesData.value?.data?.data ?? []).map((c) => ({ value: c.id, label: c.name })));

const hasActiveFilters = computed(() => search.value.trim() !== '' || filterStatus.value !== 'all' || companyId.value !== null);

const handleResetFilters = () => {
  search.value = '';
  filterStatus.value = 'all';
  companyId.value = null;
  resetPage();
};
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

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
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
            v-if="canReadCompanies"
            v-model:search="companySearch"
            :model-value="companyId"
            :options="companyOptions"
            :loading="isFetchingCompanies"
            :placeholder="t('schoolMous.index.companyPlaceholder')"
            clearable
            @update:model-value="(val) => companyId = val === null ? null : Number(val)"
          />
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('schoolMous.index.columns.number') }}</TableHead>
              <TableHead>{{ t('schoolMous.index.columns.mouNumber') }}</TableHead>
              <TableHead>{{ t('schoolMous.index.columns.title') }}</TableHead>
              <TableHead>{{ t('schoolMous.index.columns.company') }}</TableHead>
              <TableHead>{{ t('schoolMous.index.columns.status') }}</TableHead>
              <TableHead>{{ t('schoolMous.index.columns.period') }}</TableHead>
              <TableHead>{{ t('schoolMous.index.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>{{ row.mou_number }}</TableCell>
                <TableCell>{{ row.title }}</TableCell>
                <TableCell>{{ row.company?.name ?? '-' }}</TableCell>
                <TableCell>
                  <Badge :variant="MOU_STATUS_VARIANTS[row.status]">{{ statusLabel(row.status) }}</Badge>
                </TableCell>
                <TableCell>{{ formatDate(row.starts_at) }} - {{ formatDate(row.ends_at) }}</TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      :title="t('schoolMous.index.view')"
                      @click="router.push({ name: 'school.mous.detail', params: { id: row.id } })"
                    >
                      <Eye class="w-4 h-4 text-slate-600" />
                    </Button>
                    <Button
                      v-if="canSubmit && (row.status === 'draft' || row.status === 'rejected')"
                      variant="outline"
                      size="icon"
                      :title="t('schoolMous.detail.submit')"
                      :disabled="isSubmitting"
                      @click="handleSubmitRow(row.id)"
                    >
                      <Send class="w-4 h-4 text-teal-internity" />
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
