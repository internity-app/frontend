<script setup lang="ts">
import { h, ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { usePlacementProposalsQuery } from '@/hooks/School/PlacementProposals/placementProposal.queries';
import { usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import { usePagination } from '@/composables/Common/usePagination';
import { useAuthStore } from '@/stores/auth';
import { formatDate } from '@/lib/date';
import { FileText, Plus, Eye } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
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
  return f;
});

const { data, isLoading } = usePlacementProposalsQuery(queryFilters);
const { data: filterOptions } = authStore.hasPermission('placements:read') ? usePlacementFilterOptionsQuery() : { data: ref(undefined) };
const canReadClasses = computed(() => authStore.hasPermission('classes:read'));
const { data: majorsData } = canReadClasses.value ? useSchoolMajorsListQuery() : { data: ref(undefined) };

const hasActiveFilters = computed(() => (
  (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
  filters.value.status !== undefined ||
  filters.value.company_id !== undefined ||
  filters.value.major_id !== undefined
));

const handleResetFilters = () => {
  filters.value = { search: '', status: undefined, company_id: undefined, major_id: undefined, internship_period_id: undefined };
  academicYearId.value = undefined;
  resetPagination();
};

const statusLabel = (status: ProposalStatus) => t(`schoolPlacement.proposals.status.${status}`);

const columns = computed<ColumnDef<PlacementProposal>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolPlacement.proposals.columns.no')),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  {
    id: 'proposal',
    header: t('schoolPlacement.proposals.columns.proposal'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.proposal_number || t('schoolPlacement.proposals.noNumber')),
      h('span', { class: 'text-xs text-slate-500' }, formatDate(row.original.created_at)),
    ]),
  },
  {
    id: 'company',
    header: t('schoolPlacement.proposals.columns.company'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'text-sm font-semibold text-navy-internity' }, row.original.company?.name || '-'),
      row.original.company_branch ? h('span', { class: 'text-xs text-slate-500' }, row.original.company_branch.name) : null,
    ]),
  },
  {
    id: 'period',
    header: t('schoolPlacement.proposals.columns.period'),
    cell: ({ row }) => h('span', { class: 'text-xs text-slate-600' }, row.original.internship_period?.name || '-'),
  },
  {
    id: 'students',
    header: t('schoolPlacement.proposals.columns.students'),
    cell: ({ row }) => {
      const list = row.original.application_students;
      const count = (status: string) => list.filter((s) => s.disposition_status === status).length;
      return h('div', { class: 'flex flex-col' }, [
        h('span', { class: 'text-sm text-slate-700' }, t('schoolPlacement.proposals.studentsTotal', { count: list.length })),
        h('span', { class: 'text-xs text-slate-500' }, t('schoolPlacement.proposals.studentsSummary', {
          pending: count('Pending'),
          accepted: count('Accepted'),
          rejected: count('Rejected'),
        })),
      ]);
    },
  },
  {
    accessorKey: 'status',
    header: t('schoolPlacement.proposals.columns.status'),
    cell: ({ row }) => h(Badge, { variant: PROPOSAL_STATUS_VARIANTS[row.original.status] }, () => statusLabel(row.original.status)),
  },
  {
    id: 'actions',
    header: t('schoolPlacement.proposals.columns.actions'),
    cell: ({ row }) => h(Button, {
      variant: 'outline',
      size: 'icon',
      title: t('schoolPlacement.proposals.index.detail'),
      onClick: () => router.push({ name: 'school.placement-proposals.detail', params: { id: row.original.id } }),
    }, () => h(Eye, { class: 'w-4 h-4 text-slate-600' })),
  },
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolPlacement.proposals.index.title')"
      :subtitle="t('schoolPlacement.proposals.index.subtitle')"
      :icon="FileText"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'school.placement-proposals.create' })">
          <Plus class="w-4 h-4" /> {{ t('schoolPlacement.proposals.index.create') }}
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <AcademicPeriodFilter
        :academic-years="filterOptions?.data?.academic_years || []"
        :periods="filterOptions?.data?.internship_periods || []"
        v-model:academic-year-id="academicYearId"
        v-model:period-id="filters.internship_period_id"
        @update:period-id="resetPage"
      />

      <div class="flex flex-col sm:flex-row gap-4 flex-wrap">
        <div class="flex-1 min-w-64">
          <Input v-model="filters.search" :placeholder="t('schoolPlacement.proposals.index.searchPlaceholder')" class="w-full" />
        </div>

        <div class="w-full sm:w-48">
          <Select
            :model-value="filters.status ?? 'all'"
            @update:model-value="(v) => { filters.status = v === 'all' ? undefined : (String(v) as ProposalStatus); resetPage(); }"
          >
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolPlacement.proposals.index.statusPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPlacement.proposals.index.allStatuses') }}</SelectItem>
              <SelectItem v-for="st in PROPOSAL_STATUS_OPTIONS" :key="st" :value="st">{{ statusLabel(st) }}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="w-full sm:w-56">
          <Select
            :model-value="filters.company_id ? String(filters.company_id) : 'all'"
            @update:model-value="(v) => { filters.company_id = v === 'all' ? undefined : Number(v); resetPage(); }"
          >
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolPlacement.proposals.index.companyPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPlacement.proposals.index.allCompanies') }}</SelectItem>
              <SelectItem v-for="cmp in filterOptions?.data?.companies || []" :key="cmp.id" :value="String(cmp.id)">{{ cmp.name }}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div v-if="canReadClasses" class="w-full sm:w-56">
          <Select
            :model-value="filters.major_id ? String(filters.major_id) : 'all'"
            @update:model-value="(v) => { filters.major_id = v === 'all' ? undefined : Number(v); resetPage(); }"
          >
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolPlacement.proposals.index.majorPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPlacement.proposals.index.allMajors') }}</SelectItem>
              <SelectItem v-for="major in majorsData?.data?.data || []" :key="major.id" :value="String(major.id)">{{ major.name }}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </FilterContainer>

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
    />
  </div>
</template>
