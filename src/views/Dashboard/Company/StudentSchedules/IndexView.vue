<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/shared/AcademicPeriodFilter.vue';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import StudentScheduleCalendar from './_components/StudentScheduleCalendar.vue';
import {
  useMonthlyScheduleQuery,
  usePlacementDetailQuery,
  usePlacementOptionsQuery,
  useScheduleFilterOptionsQuery,
} from '@/hooks/Company/StudentSchedules/studentSchedule.queries';
import { useCompanyOptionsQuery } from '@/hooks/Company/Branches/branch.queries';
import { CalendarDays, CalendarSearch, UserRound } from '@lucide/vue';
import type { CompanyFilters } from '@/types/School/Companies/company';
import type {
  MonthlyScheduleParams,
  PlacementOptionFilters,
  SchedulePlacement,
  StudentScheduleDay,
} from '@/types/Company/StudentSchedules/studentSchedule';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const { t } = useI18n();

const canOverride = computed(() => authStore.isCompanyUser && authStore.hasPermission('schedules-override:create'));
const showCompanyFilter = computed(() => !authStore.isCompanyUser && authStore.hasPermission('companies:read'));
const canReadFilterOptions = computed(() => authStore.hasPermission('work-schedules:read'));

const parsePositiveInt = (value: unknown) => {
  const parsed = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

const today = new Date();
const queryMonth = parsePositiveInt(route.query.month);
const year = ref(parsePositiveInt(route.query.year) ?? today.getFullYear());
const month = ref(queryMonth && queryMonth <= 12 ? queryMonth : today.getMonth() + 1);

const selectedPlacementId = ref<number | null>(parsePositiveInt(route.query.placement));

const academicYearId = ref<number | undefined>(undefined);
const periodId = ref<number | undefined>(undefined);
const companyId = ref<number | undefined>(undefined);

const { data: filterOptions } = canReadFilterOptions.value ? useScheduleFilterOptionsQuery() : { data: ref(undefined) };
const companySearch = ref('');
const companyFilters = computed<CompanyFilters>(() => ({ per_page: 20, search: companySearch.value || undefined }));
const { data: companiesData, isFetching: isFetchingCompanies } = showCompanyFilter.value ? useCompanyOptionsQuery(companyFilters) : { data: ref(undefined), isFetching: ref(false) };
const companyOptions = computed(() => (companiesData.value?.data?.data ?? []).map((c) => ({ value: c.id, label: c.name })));

const placementSearch = ref('');
const placementFilters = computed<PlacementOptionFilters>(() => {
  const f: PlacementOptionFilters = { page: 1, per_page: 20, search: placementSearch.value || undefined };
  if (periodId.value) f.internship_period_id = periodId.value;
  if (companyId.value && showCompanyFilter.value) f.company_id = companyId.value;
  return f;
});
const canReadPlacements = authStore.hasPermission(authStore.isCompanyUser ? 'mentor-allocations:read' : 'placements:read');
const { data: placementOptionsData, isFetching: isFetchingPlacements } = canReadPlacements ? usePlacementOptionsQuery(placementFilters) : { data: ref(undefined), isFetching: ref(false) };
const placementLabel = (placement: SchedulePlacement) => (placement.internship_period
  ? t('companyAdmin.studentSchedules.index.placementOption', { student: placement.student?.full_name || '-', period: placement.internship_period.name })
  : placement.student?.full_name || '-');
const placementOptions = computed(() => (placementOptionsData.value?.data?.data ?? []).map((placement) => ({
  value: placement.id,
  label: placementLabel(placement),
})));

const { data: placementDetailData } = canReadPlacements ? usePlacementDetailQuery(selectedPlacementId) : { data: ref(undefined) };
const selectedPlacement = computed<SchedulePlacement | null>(() => placementDetailData.value?.data ?? null);

const monthlyParams = computed<MonthlyScheduleParams | null>(() =>
  selectedPlacementId.value ? { internship_placement_id: selectedPlacementId.value, year: year.value, month: month.value } : null
);
const { data: scheduleData, isLoading: isLoadingSchedule } = useMonthlyScheduleQuery(monthlyParams);
const scheduleDays = computed(() => scheduleData.value?.data?.days ?? []);
const totalWorkingDays = computed(() => scheduleData.value?.data?.total_working_days ?? 0);

const hasActiveFilters = computed(() => companyId.value !== undefined);

watch(periodId, (_next, previous) => {
  if (previous !== undefined) selectedPlacementId.value = null;
});
watch(companyId, () => { selectedPlacementId.value = null; });

const handleResetFilters = () => {
  academicYearId.value = undefined;
  periodId.value = undefined;
  companyId.value = undefined;
};

const handleCompanyChange = (value: unknown) => {
  companyId.value = value === null ? undefined : Number(value);
};

const handleSelectPlacement = (id: string | number | null) => {
  if (id) {
    selectedPlacementId.value = Number(id);
  }
};

const goToday = () => {
  const now = new Date();
  year.value = now.getFullYear();
  month.value = now.getMonth() + 1;
};

const goPrevMonth = () => {
  if (month.value === 1) {
    month.value = 12;
    year.value -= 1;
  } else {
    month.value -= 1;
  }
};

const goNextMonth = () => {
  if (month.value === 12) {
    month.value = 1;
    year.value += 1;
  } else {
    month.value += 1;
  }
};

const handleSelectDay = (day: StudentScheduleDay) => {
  if (!selectedPlacementId.value) return;
  const placement = selectedPlacement.value;
  if (placement?.start_date && day.date < placement.start_date) return;
  if (placement?.end_date && day.date > placement.end_date) return;
  router.push({
    name: 'company.student-schedules.override',
    params: { placementId: selectedPlacementId.value },
    query: { date: day.date, year: String(year.value), month: String(month.value) },
  });
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('companyAdmin.studentSchedules.index.title')"
      :subtitle="t('companyAdmin.studentSchedules.index.subtitle')"
      :icon="CalendarDays"
    />

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <AcademicPeriodFilter
        v-if="canReadFilterOptions"
        :academic-years="filterOptions?.data?.academic_years || []"
        :periods="filterOptions?.data?.internship_periods || []"
        v-model:academic-year-id="academicYearId"
        v-model:period-id="periodId"
      />

      <AsyncSelect
        v-if="showCompanyFilter"
        v-model:search="companySearch"
        :model-value="companyId ?? null"
        :options="companyOptions"
        :loading="isFetchingCompanies"
        :placeholder="t('companyAdmin.studentSchedules.index.companyPlaceholder')"
        clearable
        @update:model-value="handleCompanyChange"
      />

      <AsyncSelect
        v-model:search="placementSearch"
        :model-value="selectedPlacementId"
        :options="placementOptions"
        :selected-label="selectedPlacement?.student?.full_name"
        :loading="isFetchingPlacements"
        :placeholder="t('companyAdmin.studentSchedules.index.selectStudent')"
        @update:model-value="handleSelectPlacement"
      />
    </FilterContainer>

    <div v-if="!selectedPlacementId" class="bg-white rounded-lg border border-slate-200 shadow-sm flex flex-col items-center justify-center text-center py-20 px-6">
      <div class="p-4 bg-slate-50 text-slate-500 rounded-full border border-slate-200 mb-4">
        <CalendarSearch class="w-7 h-7" />
      </div>
      <h4 class="text-base font-bold text-navy-internity mb-1">{{ t('companyAdmin.studentSchedules.index.emptyTitle') }}</h4>
      <p class="text-xs text-slate-500 max-w-sm">
        {{ t('companyAdmin.studentSchedules.index.emptyDescription') }}
      </p>
    </div>

    <template v-else>
      <div class="bg-white rounded-lg border border-slate-200 shadow-sm p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <div class="p-2 rounded-lg bg-slate-100 text-teal-internity shrink-0">
            <UserRound class="w-5 h-5" />
          </div>
          <div class="flex flex-col gap-0.5">
            <span class="text-sm font-bold text-navy-internity">{{ selectedPlacement?.student?.full_name || t('companyAdmin.studentSchedules.index.selectedStudent') }}</span>
            <template v-if="selectedPlacement">
              <span class="flex gap-1.5 text-xs">
                <span class="text-slate-400">{{ t('ui.studentIdentity.nis') }}</span>
                <span class="text-slate-600">{{ selectedPlacement.student?.student_number || '-' }}</span>
              </span>
              <span v-if="selectedPlacement.student?.class" class="flex gap-1.5 text-xs">
                <span class="text-slate-400">{{ t('ui.studentIdentity.class') }}</span>
                <span class="text-slate-600">{{ selectedPlacement.student.class.name }}</span>
              </span>
              <span class="text-xs text-slate-500">
                {{ selectedPlacement.company?.name || '-' }}<template v-if="selectedPlacement.company_branch"> &middot; {{ selectedPlacement.company_branch.name }}</template>
              </span>
            </template>
            <span v-else class="text-xs text-slate-500">{{ t('companyAdmin.studentSchedules.index.placementNumber', { id: selectedPlacementId }) }}</span>
          </div>
        </div>
      </div>

      <StudentScheduleCalendar
        :days="scheduleDays"
        :year="year"
        :month="month"
        :total-working-days="totalWorkingDays"
        :is-loading="isLoadingSchedule"
        :can-override="canOverride"
        @prev-month="goPrevMonth"
        @next-month="goNextMonth"
        @today="goToday"
        @select-day="handleSelectDay"
      />
    </template>
  </div>
</template>
