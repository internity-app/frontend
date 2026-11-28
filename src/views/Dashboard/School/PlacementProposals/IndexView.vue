<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/shared/AcademicPeriodFilter.vue';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import PlacementOptionSelect from '@/components/ui/async-select/PlacementOptionSelect.vue';
import { usePlacementProposalsQuery } from '@/hooks/School/PlacementProposals/placementProposal.queries';
import { usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import { usePagination } from '@/composables/Common/usePagination';
import { useAuthStore } from '@/lib/stores/auth';
import { formatDate } from '@/lib/date';
import { FileText, Plus, Eye, Layers } from '@lucide/vue';
import { PROPOSAL_STATUS_OPTIONS, PROPOSAL_STATUS_VARIANTS } from '@/types/School/PlacementProposals/placementProposal';
import type { PlacementProposal, PlacementProposalFilters, ProposalStatus } from '@/types/School/PlacementProposals/placementProposal';

const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('placements:create'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset: resetPagination } = usePagination();

const filters = ref<PlacementProposalFilters>({
  search: '',
  status: undefined,
  company_id: undefined,
  internship_period_id: undefined,
});
const academicYearId = ref<number | undefined>(undefined);

const debouncedSearch = useDebounce(computed(() => filters.value.search ?? ''), 400);
watch(debouncedSearch, resetPage);

const queryFilters = computed(() => {
  const f: PlacementProposalFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filters.value.status) f.status = filters.value.status;
  if (filters.value.company_id) f.company_id = filters.value.company_id;
  if (filters.value.major_id) f.major_id = filters.value.major_id;
  if (filters.value.internship_period_id) f.internship_period_id = filters.value.internship_period_id;
  if (filters.value.sent_to_company) f.sent_to_company = true;
  return f;
});

const { data, isLoading } = usePlacementProposalsQuery(queryFilters);
const items = computed<PlacementProposal[]>(() => data.value?.data?.data ?? []);
const { data: filterOptions } = authStore.hasPermission('placements:read') ? usePlacementFilterOptionsQuery() : { data: ref(undefined) };
const canReadClasses = computed(() => authStore.hasPermission('classes:read'));
const { data: majorsData } = canReadClasses.value ? useSchoolMajorsListQuery() : { data: ref(undefined) };

const hasActiveFilters = computed(() => (
  (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
  filters.value.status !== undefined ||
  filters.value.company_id !== undefined ||
  filters.value.major_id !== undefined ||
  !!filters.value.sent_to_company
));

const handleResetFilters = () => {
  filters.value = { search: '', status: undefined, company_id: undefined, major_id: undefined, internship_period_id: undefined, sent_to_company: undefined };
  academicYearId.value = undefined;
  resetPagination();
};

const statusLabel = (status: ProposalStatus) => t(`schoolPlacement.proposals.status.${status}`);
const dispositionCount = (row: PlacementProposal, status: string) =>
  row.application_students.filter((s) => s.disposition_status === status).length;
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolPlacement.proposals.index.title')"
      :subtitle="t('schoolPlacement.proposals.index.subtitle')"
      :icon="FileText"
    >
      <template #action>
        <div class="flex flex-wrap gap-2">
          <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'school.placement-proposals.create' })">
            <Plus class="w-4 h-4" /> {{ t('schoolPlacement.proposals.index.create') }}
          </Button>
          <Button v-if="canCreate" variant="gradientTeal" @click="router.push({ name: 'school.placement-proposals.bulk' })">
            <Layers class="w-4 h-4" /> {{ t('schoolPlacement.bulk.entry') }}
          </Button>
        </div>
      </template>
    </PageHeader>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <AcademicPeriodFilter
            :academic-years="filterOptions?.data?.academic_years || []"
            :periods="filterOptions?.data?.internship_periods || []"
            v-model:academic-year-id="academicYearId"
            v-model:period-id="filters.internship_period_id"
            @update:period-id="resetPage"
          />

          <Input v-model="filters.search" :placeholder="t('schoolPlacement.proposals.index.searchPlaceholder')" />

          <Select
            :model-value="filters.status ?? 'all'"
            @update:model-value="(v) => { filters.status = v === 'all' ? undefined : (String(v) as ProposalStatus); resetPage(); }"
          >
            <SelectTrigger>
              <SelectValue :placeholder="t('schoolPlacement.proposals.index.statusPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPlacement.proposals.index.allStatuses') }}</SelectItem>
              <SelectItem v-for="st in PROPOSAL_STATUS_OPTIONS" :key="st" :value="st">{{ statusLabel(st) }}</SelectItem>
            </SelectContent>
          </Select>

          <Select
            :model-value="filters.sent_to_company ? 'sent' : 'all'"
            @update:model-value="(v) => { filters.sent_to_company = v === 'sent' ? true : undefined; resetPage(); }"
          >
            <SelectTrigger>
              <SelectValue :placeholder="t('schoolPlacement.proposals.index.allSentStates')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPlacement.proposals.index.allSentStates') }}</SelectItem>
              <SelectItem value="sent">{{ t('schoolPlacement.proposals.index.sentToCompany') }}</SelectItem>
            </SelectContent>
          </Select>

          <PlacementOptionSelect
            v-model="filters.company_id"
            kind="company"
            :placeholder="t('schoolPlacement.proposals.index.companyPlaceholder')"
            @update:model-value="resetPage"
          />

          <Select
            v-if="canReadClasses"
            :model-value="filters.major_id ? String(filters.major_id) : 'all'"
            @update:model-value="(v) => { filters.major_id = v === 'all' ? undefined : Number(v); resetPage(); }"
          >
            <SelectTrigger>
              <SelectValue :placeholder="t('schoolPlacement.proposals.index.majorPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPlacement.proposals.index.allMajors') }}</SelectItem>
              <SelectItem v-for="major in majorsData?.data?.data || []" :key="major.id" :value="String(major.id)">{{ major.name }}</SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('schoolPlacement.proposals.columns.no') }}</TableHead>
              <TableHead>{{ t('schoolPlacement.proposals.columns.proposal') }}</TableHead>
              <TableHead>{{ t('schoolPlacement.proposals.columns.company') }}</TableHead>
              <TableHead>{{ t('schoolPlacement.proposals.columns.period') }}</TableHead>
              <TableHead>{{ t('schoolPlacement.proposals.columns.students') }}</TableHead>
              <TableHead>{{ t('schoolPlacement.proposals.columns.status') }}</TableHead>
              <TableHead>{{ t('schoolPlacement.proposals.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="font-bold text-navy-internity">{{ row.proposal_number || t('schoolPlacement.proposals.noNumber') }}</span>
                    <span class="text-xs text-slate-500">{{ formatDate(row.created_at) }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="text-sm font-semibold text-navy-internity">{{ row.company?.name || '-' }}</span>
                    <span v-if="row.company_branch" class="text-xs text-slate-500">{{ row.company_branch.name }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <span class="text-xs text-slate-600">{{ row.internship_period?.name || '-' }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="text-sm text-slate-700">{{ t('schoolPlacement.proposals.studentsTotal', { count: row.application_students.length }) }}</span>
                    <span class="text-xs text-slate-500">
                      {{ t('schoolPlacement.proposals.studentsSummary', {
                        pending: dispositionCount(row, 'Pending'),
                        accepted: dispositionCount(row, 'Accepted'),
                        rejected: dispositionCount(row, 'Rejected'),
                      }) }}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge :variant="PROPOSAL_STATUS_VARIANTS[row.status]">{{ statusLabel(row.status) }}</Badge>
                </TableCell>
                <TableCell>
                  <Button
                    variant="outline"
                    size="icon"
                    :title="t('schoolPlacement.proposals.index.detail')"
                    @click="router.push({ name: 'school.placement-proposals.detail', params: { id: row.id } })"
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
