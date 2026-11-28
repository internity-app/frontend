<script setup lang="ts">
import { formatDate } from '@/lib/date';
import { ref, computed } from 'vue';
import { confirmThen } from '@/lib/confirm';
import { usePagination } from '@/composables/Common/usePagination';

import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { useAuthStore } from '@/lib/stores/auth';
import { Plus, Search, Edit, Trash2, Upload, Eye, MailPlus, Globe, Mail } from '@lucide/vue';
import ImportCompanyModal from './_components/ImportCompanyModal.vue';

import { useSchoolCompaniesQuery } from '@/hooks/School/Companies/company.queries';
import { useSchoolCategoriesListQuery } from '@/hooks/School/Categories/category.queries';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import { useDeleteCompanyMutation, useExportCompaniesMutation } from '@/hooks/School/Companies/company.mutations';
import ExportFormatMenu from '@/components/shared/ExportFormatMenu.vue';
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
const filterMajor = ref<string>('all');
const isMajorHead = computed(() => (authStore.user?.profile?.head_of_major_ids?.length ?? 0) > 0);
const defaultScope = isMajorHead.value ? 'majors' : 'all';
const filterScope = ref<'majors' | 'all'>(defaultScope);

const debouncedSearch = useDebounce(search, 400);

const canReadCategories = authStore.hasPermission('categories:read');
const { data: categoriesData } = canReadCategories ? useSchoolCategoriesListQuery() : { data: ref(undefined) };
const categoryOptions = computed(() => categoriesData.value?.data?.data ?? []);

const canReadMajors = authStore.hasPermission('classes:read');
const { data: majorsData } = canReadMajors ? useSchoolMajorsListQuery() : { data: ref(undefined) };
const majorOptions = computed(() => majorsData.value?.data?.data ?? []);

const queryFilters = computed(() => {
  const f: CompanyFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filterStatus.value !== 'all') f.partnership_status = filterStatus.value;
  if (filterCategory.value !== 'all') f.category_id = Number(filterCategory.value);
  if (filterMapping.value !== 'all') f.has_categories = filterMapping.value === 'mapped';
  if (filterMajor.value !== 'all') f.major_id = Number(filterMajor.value);
  if (filterScope.value === 'all') f.scope = 'all';
  return f;
});

const hasActiveFilters = computed(() =>
  search.value.trim() !== '' || filterStatus.value !== 'all' || filterCategory.value !== 'all' || filterMapping.value !== 'all'
    || filterMajor.value !== 'all' || filterScope.value !== defaultScope
);

const handleResetFilters = () => {
  search.value = '';
  filterStatus.value = 'all';
  filterCategory.value = 'all';
  filterMapping.value = 'all';
  filterMajor.value = 'all';
  filterScope.value = defaultScope;
  resetPage();
};

const handleMajorChange = (value: unknown) => {
  filterMajor.value = String(value);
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
const items = computed<Company[]>(() => data.value?.data?.data ?? []);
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

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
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
          <Select v-if="canReadMajors" :model-value="filterMajor" @update:model-value="handleMajorChange">
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolPlacement.companies.index.allMajors')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPlacement.companies.index.allMajors') }}</SelectItem>
              <SelectItem v-for="major in majorOptions" :key="major.id" :value="String(major.id)">
                {{ major.name }}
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
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('schoolPlacement.companies.index.columns.no') }}</TableHead>
              <TableHead>{{ t('schoolPlacement.companies.index.columns.company') }}</TableHead>
              <TableHead>{{ t('schoolPlacement.companies.index.columns.partnership') }}</TableHead>
              <TableHead>{{ t('schoolPlacement.companies.index.columns.categories') }}</TableHead>
              <TableHead>{{ t('schoolPlacement.companies.index.columns.mou') }}</TableHead>
              <TableHead>{{ t('schoolPlacement.companies.index.columns.quota') }}</TableHead>
              <TableHead>{{ t('schoolPlacement.companies.index.columns.createdAt') }}</TableHead>
              <TableHead>{{ t('schoolPlacement.companies.index.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <div class="flex flex-col gap-0.5">
                    <span class="font-bold text-navy-internity">{{ row.name }}</span>
                    <span v-if="row.email" class="flex items-center gap-1 text-xs text-slate-500">
                      <Mail class="w-3 h-3" /> {{ row.email }}
                    </span>
                    <a
                      v-if="row.website"
                      :href="normalizeUrl(row.website)"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="flex items-center gap-1 text-xs text-teal-internity hover:underline"
                    >
                      <Globe class="w-3 h-3" /> {{ row.website }}
                    </a>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge :variant="row.partnership_status ? PARTNERSHIP_STATUS_BADGE[row.partnership_status]?.variant ?? 'outline' : 'outline'">
                    {{ row.partnership_status ? getPartnershipLabel(row.partnership_status) : t('schoolPlacement.companies.notPartner') }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <span v-if="!row.categories || row.categories.length === 0" class="text-xs text-slate-400">
                    {{ t('schoolPlacement.companies.index.noCategory') }}
                  </span>
                  <div
                    v-else
                    class="flex max-w-56 flex-wrap gap-1"
                    :title="row.categories.map((category) => category.name).join(', ')"
                  >
                    <Badge
                      v-for="category in row.categories.slice(0, MAX_VISIBLE_CATEGORIES)"
                      :key="category.id"
                      variant="tealSoft"
                    >
                      {{ category.name }}
                    </Badge>
                    <Badge v-if="row.categories.length > MAX_VISIBLE_CATEGORIES" variant="neutralSoft">
                      +{{ row.categories.length - MAX_VISIBLE_CATEGORIES }}
                    </Badge>
                  </div>
                </TableCell>
                <TableCell>
                  <span v-if="!row.mou_number && !row.mou_starts_at && !row.mou_ends_at" class="text-sm text-slate-400">
                    {{ t('common.noMou') }}
                  </span>
                  <div v-else class="flex flex-col">
                    <span class="text-sm font-medium text-slate-700">{{ row.mou_number || t('common.noMou') }}</span>
                    <span class="text-xs text-slate-500">{{ formatDate(row.mou_starts_at) }} - {{ formatDate(row.mou_ends_at) }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div v-if="row.student_quota === null" class="flex flex-col">
                    <span class="text-sm text-slate-600">{{ t('schoolPlacement.companies.index.activeStudents', { count: row.active_placements_count }) }}</span>
                    <span class="text-xs text-slate-400">{{ t('schoolPlacement.companies.index.quotaUnlimited') }}</span>
                  </div>
                  <div v-else class="flex items-center gap-2">
                    <span class="text-sm font-semibold text-slate-700">{{ row.active_placements_count }} / {{ row.student_quota }}</span>
                    <Badge v-if="row.available_quota === 0" variant="destructive">{{ t('schoolPlacement.companies.index.full') }}</Badge>
                  </div>
                </TableCell>
                <TableCell>
                  <span class="text-sm text-slate-600">{{ formatDate(row.created_at) }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      :title="t('schoolPlacement.companies.index.actionDetail')"
                      @click="router.push({ name: 'school.companies.detail', params: { id: row.id } })"
                    >
                      <Eye class="w-4 h-4 text-slate-600" />
                    </Button>
                    <Button
                      v-if="canUpdate"
                      variant="outline"
                      size="icon"
                      :title="t('schoolPlacement.companies.index.actionEdit')"
                      @click="openEdit(row)"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canDelete"
                      variant="destructive"
                      size="icon"
                      :title="t('schoolPlacement.companies.index.actionDelete')"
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

    <ImportCompanyModal v-model:open="isImportModalOpen" />
  </div>
</template>
