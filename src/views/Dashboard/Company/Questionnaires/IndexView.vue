<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDate } from '@/lib/date';
import { useAuthStore } from '@/lib/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import { confirmThen } from '@/lib/confirm';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { Plus, Edit, Eye, Trash2, ClipboardList } from '@lucide/vue';
import { useQuestionnairesQuery } from '@/hooks/Company/Questionnaires/questionnaire.queries';
import { useDeleteQuestionnaireMutation } from '@/hooks/Company/Questionnaires/questionnaire.mutations';
import { useCompanyOptionsQuery } from '@/hooks/Company/Branches/branch.queries';
import type { Questionnaire, QuestionnaireFilters } from '@/types/Company/Questionnaires/questionnaire';
import type { CompanyFilters } from '@/types/School/Companies/company';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.isCompanyUser && authStore.hasPermission('company-questionnaires:create'));
const canUpdate = computed(() => authStore.isCompanyUser && authStore.hasPermission('company-questionnaires:update'));
const canDelete = computed(() => authStore.isCompanyUser && authStore.hasPermission('company-questionnaires:delete'));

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
const status = ref<'all' | 'active' | 'inactive'>('all');

const queryFilters = computed<QuestionnaireFilters>(() => {
  const f: QuestionnaireFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (companyId.value) f.company_id = companyId.value;
  if (status.value !== 'all') f.is_active = status.value === 'active' ? 1 : 0;
  return f;
});

const { data, isLoading } = useQuestionnairesQuery(queryFilters);
const { mutate: deleteQuestionnaire, isPending: isDeleting } = useDeleteQuestionnaireMutation();
const items = computed<Questionnaire[]>(() => data.value?.data?.data ?? []);

const hasActiveFilters = computed(() => search.value.trim() !== '' || companyId.value !== undefined || status.value !== 'all');

const handleResetFilters = () => {
  search.value = '';
  companyId.value = undefined;
  status.value = 'all';
  resetPage();
};

const handleDelete = (questionnaire: Questionnaire) => {
  confirmThen({
    title: t('companyAssessment.questionnaires.index.deleteTitle'),
    message: t('companyAssessment.questionnaires.index.deleteMessage', { title: questionnaire.title })
  }, () => deleteQuestionnaire(questionnaire.id));
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('companyAssessment.questionnaires.index.title')"
      :subtitle="t('companyAssessment.questionnaires.index.subtitle')"
      :icon="ClipboardList"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'company.questionnaires.create' })">
          <Plus class="w-4 h-4 mr-2" /> {{ t('companyAssessment.questionnaires.index.create') }}
        </Button>
      </template>
    </PageHeader>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Input v-model="search" :placeholder="t('companyAssessment.questionnaires.index.searchPlaceholder')" @update:model-value="resetPage" />

          <AsyncSelect
            v-if="showCompanyFilter"
            v-model:search="companySearch"
            :model-value="companyId ?? null"
            :options="companyOptions"
            :loading="isFetchingCompanies"
            :placeholder="t('companyAssessment.questionnaires.index.companyPlaceholder')"
            clearable
            @update:model-value="(v) => { companyId = v === null ? undefined : Number(v); resetPage(); }"
          />

          <Select
            :model-value="status"
            @update:model-value="(v) => { status = String(v) as 'all' | 'active' | 'inactive'; resetPage(); }"
          >
            <SelectTrigger><SelectValue :placeholder="t('companyAssessment.questionnaires.index.statusPlaceholder')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('companyAssessment.questionnaires.index.allStatuses') }}</SelectItem>
              <SelectItem value="active">{{ t('companyAssessment.questionnaires.index.active') }}</SelectItem>
              <SelectItem value="inactive">{{ t('companyAssessment.questionnaires.index.inactive') }}</SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('companyAssessment.questionnaires.index.columns.number') }}</TableHead>
              <TableHead>{{ t('companyAssessment.questionnaires.index.columns.title') }}</TableHead>
              <TableHead>{{ t('companyAssessment.questionnaires.index.columns.questions') }}</TableHead>
              <TableHead>{{ t('companyAssessment.questionnaires.index.columns.respondents') }}</TableHead>
              <TableHead>{{ t('companyAssessment.questionnaires.index.columns.status') }}</TableHead>
              <TableHead>{{ t('companyAssessment.questionnaires.index.columns.created') }}</TableHead>
              <TableHead>{{ t('companyAssessment.questionnaires.index.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="font-bold text-navy-internity">{{ row.title }}</span>
                    <span v-if="showCompanyFilter && row.company" class="text-xs text-slate-500">{{ row.company.name }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <span class="text-sm text-slate-700">
                    {{ t('companyAssessment.questionnaires.index.questionsCount', { count: row.questions?.length || 0 }) }}
                  </span>
                </TableCell>
                <TableCell>
                  <span class="text-sm text-slate-700">
                    {{ t('companyAssessment.questionnaires.index.respondentsCount', { answered: row.responses_count ?? 0, eligible: row.eligible_count ?? 0 }) }}
                  </span>
                </TableCell>
                <TableCell>
                  <Badge :variant="row.is_active ? 'success' : 'secondary'">
                    {{ row.is_active ? t('companyAssessment.questionnaires.index.active') : t('companyAssessment.questionnaires.index.inactive') }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <span class="text-sm text-slate-600">{{ formatDate(row.created_at) }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      v-if="authStore.isCompanyUser"
                      variant="outline"
                      size="icon"
                      :title="t('companyAssessment.questionnaires.index.detail')"
                      @click="router.push({ name: 'company.questionnaires.detail', params: { id: row.id } })"
                    >
                      <Eye class="w-4 h-4 text-slate-600" />
                    </Button>
                    <Button
                      v-if="canUpdate"
                      variant="outline"
                      size="icon"
                      :title="t('companyAssessment.questionnaires.index.edit')"
                      @click="router.push({ name: 'company.questionnaires.edit', params: { id: row.id } })"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canDelete && !row.responses_count"
                      variant="destructive"
                      size="icon"
                      :title="t('companyAssessment.questionnaires.index.delete')"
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
