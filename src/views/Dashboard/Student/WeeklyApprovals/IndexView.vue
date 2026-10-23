<script setup lang="ts">
import { h, ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import PlacementFilter from '@/components/ui/PlacementFilter.vue';
import { useOwnActivePlacementsQuery } from '@/hooks/Dashboard/ownPlacement.queries';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useWeeklyApprovalsQuery, useWeeklyApprovalFilterOptionsQuery } from '@/hooks/Student/WeeklyApprovals/weeklyApproval.queries';
import SignWeeklyApprovalDialog from './_components/SignWeeklyApprovalDialog.vue';
import {
  formatWeeklyDateTime,
  getWeekRangeLabel,
  getWeeklyStatusVariant,
  isFullyApproved,
  needsCompanySignature,
} from './_components/weeklyApprovalHelpers';
import { CalendarCheck2, Eye, PenLine } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type {
  WeeklyApproval,
  WeeklyApprovalFilterOptionsParams,
  WeeklyApprovalFilters,
  WeeklyApprovalStatus,
} from '@/types/Student/WeeklyApprovals/weeklyApproval';

const { t, te } = useI18n();
const authStore = useAuthStore();
const router = useRouter();

const isStudent = computed(() => authStore.hasRoleType('Student'));
const canSign = computed(() => authStore.hasPermission('weekly-approvals:approve'));

const pageIndex = ref(1);
const perPage = ref(10);
const academicYearId = ref<number | undefined>(undefined);
const periodId = ref<number | undefined>(undefined);
const placementId = ref<number | undefined>(undefined);
const majorId = ref<number | undefined>(undefined);
const classId = ref<number | undefined>(undefined);
const companyId = ref<number | undefined>(undefined);
const schoolStatus = ref<WeeklyApprovalStatus | undefined>(undefined);
const companyStatus = ref<WeeklyApprovalStatus | undefined>(undefined);

const queryFilters = computed<WeeklyApprovalFilters>(() => {
  const f: WeeklyApprovalFilters = { page: pageIndex.value, per_page: perPage.value };
  if (periodId.value) f.internship_period_id = periodId.value;
  if (placementId.value) f.internship_placement_id = placementId.value;
  if (majorId.value) f.major_id = majorId.value;
  if (classId.value) f.class_id = classId.value;
  if (companyId.value) f.company_id = companyId.value;
  if (schoolStatus.value) f.school_status = schoolStatus.value;
  if (companyStatus.value) f.company_status = companyStatus.value;
  return f;
});

const optionParams = computed<WeeklyApprovalFilterOptionsParams>(() => {
  const p: WeeklyApprovalFilterOptionsParams = {};
  if (academicYearId.value) p.academic_year_id = academicYearId.value;
  if (majorId.value) p.major_id = majorId.value;
  return p;
});

const { data, isLoading } = useWeeklyApprovalsQuery(queryFilters);
const { data: filterOptions } = useWeeklyApprovalFilterOptionsQuery(optionParams);

const academicYears = computed(() => filterOptions.value?.data?.academic_years ?? []);
const periods = computed(() => filterOptions.value?.data?.internship_periods ?? []);
const majors = computed(() => filterOptions.value?.data?.majors ?? []);
const classes = computed(() => filterOptions.value?.data?.classes ?? []);
const companies = computed(() => filterOptions.value?.data?.companies ?? []);
const statuses = computed(() => filterOptions.value?.data?.statuses ?? []);

const { options: placementOptions } = useOwnActivePlacementsQuery();
const showPlacementFilter = computed(() => isStudent.value && placementOptions.value.length > 1);

const hasActiveFilters = computed(() =>
  academicYearId.value !== undefined ||
  periodId.value !== undefined ||
  placementId.value !== undefined ||
  majorId.value !== undefined ||
  classId.value !== undefined ||
  companyId.value !== undefined ||
  schoolStatus.value !== undefined ||
  companyStatus.value !== undefined
);

const resetPage = () => {
  pageIndex.value = 1;
};

const handleResetFilters = () => {
  academicYearId.value = undefined;
  periodId.value = undefined;
  placementId.value = undefined;
  majorId.value = undefined;
  classId.value = undefined;
  companyId.value = undefined;
  schoolStatus.value = undefined;
  companyStatus.value = undefined;
  pageIndex.value = 1;
};

const handlePerPageChange = (value: number) => {
  perPage.value = value;
  pageIndex.value = 1;
};

const showSignDialog = ref(false);
const selectedApproval = ref<WeeklyApproval | null>(null);

const openDetail = (approval: WeeklyApproval) => {
  router.push({ name: 'student.weekly-approvals.detail', params: { id: approval.id } });
};

const openSign = (approval: WeeklyApproval) => {
  selectedApproval.value = approval;
  showSignDialog.value = true;
};

const statusLabel = (status: string, fallback?: string): string => {
  const key = `studentJournal.weeklyApprovals.status.${status}`;
  return te(key) ? t(key) : (fallback ?? status);
};

const statusBadge = (status: WeeklyApprovalStatus) =>
  h(Badge, { variant: getWeeklyStatusVariant(status) }, () => statusLabel(status));

const columns = computed<ColumnDef<WeeklyApproval>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('studentJournal.weeklyApprovals.index.columns.no')),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  {
    id: 'week',
    header: t('studentJournal.weeklyApprovals.index.columns.week'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, t('studentJournal.weeklyApprovals.weekNumber', { week: row.original.week_number })),
      h('span', { class: 'text-xs text-slate-500' }, getWeekRangeLabel(row.original)),
    ]),
  },
  ...(isStudent.value ? [] : [{
    id: 'student',
    header: t('studentJournal.weeklyApprovals.index.columns.student'),
    cell: ({ row }: { row: { original: WeeklyApproval } }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.internship_placement?.student?.full_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.internship_placement?.student?.class?.name || '-'),
    ]),
  } satisfies ColumnDef<WeeklyApproval>]),
  {
    id: 'placement',
    header: t('studentJournal.weeklyApprovals.index.columns.placement'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'text-sm font-semibold text-slate-700' }, row.original.internship_placement?.company?.name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.internship_placement?.company_branch?.name || ''),
    ]),
  },
  {
    id: 'school_status',
    header: t('studentJournal.weeklyApprovals.index.columns.schoolSupervisor'),
    cell: ({ row }) => statusBadge(row.original.school_status),
  },
  {
    id: 'company_status',
    header: t('studentJournal.weeklyApprovals.index.columns.companySupervisor'),
    cell: ({ row }) => needsCompanySignature(row.original)
      ? statusBadge(row.original.company_status)
      : h('span', { class: 'text-sm text-slate-400' }, '-'),
  },
  {
    id: 'approved_at',
    header: t('studentJournal.weeklyApprovals.index.columns.approved'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-600 whitespace-nowrap' }, formatWeeklyDateTime(row.original.approved_at)),
  },
  {
    id: 'actions',
    header: t('studentJournal.weeklyApprovals.index.columns.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      h(Button, { variant: 'outline', size: 'icon', title: t('studentJournal.weeklyApprovals.index.actions.detail'), onClick: () => openDetail(row.original) },
        () => h(Eye, { class: 'w-4 h-4' })),
      canSign.value && !isFullyApproved(row.original) && h(Button, {
        variant: 'outline', size: 'icon', title: t('studentJournal.weeklyApprovals.index.actions.sign'), onClick: () => openSign(row.original)
      }, () => h(PenLine, { class: 'w-4 h-4 text-teal-600' })),
    ]),
  },
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('studentJournal.weeklyApprovals.index.title')"
      :subtitle="isStudent ? t('studentJournal.weeklyApprovals.index.subtitleStudent') : t('studentJournal.weeklyApprovals.index.subtitleStaff')"
      :icon="CalendarCheck2"
    />

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <AcademicPeriodFilter
        v-if="academicYears.length || periods.length"
        :academic-years="academicYears"
        :periods="periods"
        v-model:academic-year-id="academicYearId"
        v-model:period-id="periodId"
        @update:period-id="resetPage"
      />

      <PlacementFilter
        v-if="showPlacementFilter"
        :options="placementOptions"
        v-model:placement-id="placementId"
        @update:placement-id="resetPage"
      />

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
        <template v-if="!isStudent">
          <Select
            v-if="majors.length"
            :model-value="majorId ? String(majorId) : 'all'"
            @update:model-value="(v) => { majorId = v === 'all' ? undefined : Number(v); classId = undefined; resetPage(); }"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('studentJournal.weeklyApprovals.index.major')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('studentJournal.weeklyApprovals.index.allMajors') }}</SelectItem>
              <SelectItem v-for="mj in majors" :key="mj.id" :value="String(mj.id)">{{ mj.name }}</SelectItem>
            </SelectContent>
          </Select>

          <Select
            v-if="classes.length"
            :model-value="classId ? String(classId) : 'all'"
            @update:model-value="(v) => { classId = v === 'all' ? undefined : Number(v); resetPage(); }"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('studentJournal.weeklyApprovals.index.class')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('studentJournal.weeklyApprovals.index.allClasses') }}</SelectItem>
              <SelectItem v-for="cl in classes" :key="cl.id" :value="String(cl.id)">{{ cl.name }}</SelectItem>
            </SelectContent>
          </Select>

          <Select
            v-if="companies.length"
            :model-value="companyId ? String(companyId) : 'all'"
            @update:model-value="(v) => { companyId = v === 'all' ? undefined : Number(v); resetPage(); }"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('studentJournal.weeklyApprovals.index.company')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('studentJournal.weeklyApprovals.index.allCompanies') }}</SelectItem>
              <SelectItem v-for="cmp in companies" :key="cmp.id" :value="String(cmp.id)">{{ cmp.name }}</SelectItem>
            </SelectContent>
          </Select>
        </template>

        <Select
          v-if="statuses.length"
          :model-value="schoolStatus ?? 'all'"
          @update:model-value="(v) => { schoolStatus = v === 'all' ? undefined : (v as WeeklyApprovalStatus); resetPage(); }"
        >
          <SelectTrigger class="w-full"><SelectValue :placeholder="t('studentJournal.weeklyApprovals.index.schoolStatus')" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{{ t('studentJournal.weeklyApprovals.index.allSchoolStatuses') }}</SelectItem>
            <SelectItem v-for="st in statuses" :key="st.value" :value="st.value">{{ statusLabel(st.value, st.label) }}</SelectItem>
          </SelectContent>
        </Select>

        <Select
          v-if="statuses.length"
          :model-value="companyStatus ?? 'all'"
          @update:model-value="(v) => { companyStatus = v === 'all' ? undefined : (v as WeeklyApprovalStatus); resetPage(); }"
        >
          <SelectTrigger class="w-full"><SelectValue :placeholder="t('studentJournal.weeklyApprovals.index.companyStatus')" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{{ t('studentJournal.weeklyApprovals.index.allCompanyStatuses') }}</SelectItem>
            <SelectItem v-for="st in statuses" :key="st.value" :value="st.value">{{ statusLabel(st.value, st.label) }}</SelectItem>
          </SelectContent>
        </Select>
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
      @update:page-index="(val: number) => pageIndex = val"
      @update:per-page="handlePerPageChange"
    />

    <SignWeeklyApprovalDialog v-if="canSign" v-model:open="showSignDialog" :approval="selectedApproval" />
  </div>
</template>
