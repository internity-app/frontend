<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import StudentScheduleCalendar from './_components/StudentScheduleCalendar.vue';
import {
  useMonthlyScheduleQuery,
  usePlacementDetailQuery,
  usePlacementOptionsQuery,
  useScheduleFilterOptionsQuery,
} from '@/hooks/Company/StudentSchedules/studentSchedule.queries';
import { useCompanyOptionsQuery } from '@/hooks/Company/Branches/branch.queries';
import { CalendarDays, CalendarSearch, UserRound } from 'lucide-vue-next';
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

const canOverride = computed(() => authStore.hasPermission('schedules-override:create'));
const canPickPlacement = computed(() =>
  authStore.isCompanyUser
    ? authStore.hasPermission('mentor-allocations:read')
    : authStore.hasPermission('placements:read')
);
const canReadFilterOptions = computed(() => authStore.hasPermission('work-schedules:read'));
const showCompanyFilter = computed(() => !authStore.isCompanyUser);
const canListCompanies = computed(() => showCompanyFilter.value && authStore.hasPermission('companies:read'));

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

const { data: filterOptions } = useScheduleFilterOptionsQuery(canReadFilterOptions);
const { data: companiesData } = useCompanyOptionsQuery(canListCompanies);
const companyOptions = computed(() => companiesData.value?.data?.data ?? []);

const placementFilters = computed<PlacementOptionFilters>(() => {
  const f: PlacementOptionFilters = { page: 1, per_page: 100 };
  if (periodId.value) f.internship_period_id = periodId.value;
  if (companyId.value && showCompanyFilter.value) f.company_id = companyId.value;
  return f;
});
const placementOptionsEnabled = computed(() => canPickPlacement.value);
const { data: placementOptionsData, isFetching: isFetchingPlacements } = usePlacementOptionsQuery(placementFilters, placementOptionsEnabled);
const placementOptions = computed(() => placementOptionsData.value?.data?.data ?? []);

const { data: placementDetailData } = usePlacementDetailQuery(selectedPlacementId, canPickPlacement);
const selectedPlacement = computed<SchedulePlacement | null>(() => placementDetailData.value?.data ?? null);

const monthlyParams = computed<MonthlyScheduleParams | null>(() =>
  selectedPlacementId.value ? { placement_id: selectedPlacementId.value, year: year.value, month: month.value } : null
);
const { data: scheduleData, isLoading: isLoadingSchedule } = useMonthlyScheduleQuery(monthlyParams);
const scheduleDays = computed(() => scheduleData.value?.data?.days ?? []);
const totalWorkingDays = computed(() => scheduleData.value?.data?.total_working_days ?? 0);

const hasActiveFilters = computed(() =>
  academicYearId.value !== undefined ||
  periodId.value !== undefined ||
  companyId.value !== undefined
);

const handleResetFilters = () => {
  academicYearId.value = undefined;
  periodId.value = undefined;
  companyId.value = undefined;
};

const handleCompanyChange = (value: unknown) => {
  companyId.value = value === 'all' ? undefined : Number(value);
};

const handleSelectPlacement = (id: unknown) => {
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
        :academic-years="filterOptions?.data?.academic_years || []"
        :periods="filterOptions?.data?.internship_periods || []"
        v-model:academic-year-id="academicYearId"
        v-model:period-id="periodId"
      />

      <div class="flex flex-col md:flex-row gap-4">
        <div v-if="showCompanyFilter && companyOptions.length > 0" class="w-full md:w-64">
          <Select :model-value="companyId ? String(companyId) : 'all'" @update:model-value="handleCompanyChange">
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('companyAdmin.studentSchedules.index.companyPlaceholder')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('companyAdmin.studentSchedules.index.allCompanies') }}</SelectItem>
              <SelectItem v-for="company in companyOptions" :key="company.id" :value="String(company.id)">
                {{ company.name }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div v-if="canPickPlacement" class="flex-1">
          <Select
            :model-value="selectedPlacementId ? String(selectedPlacementId) : undefined"
            @update:model-value="handleSelectPlacement"
          >
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('companyAdmin.studentSchedules.index.selectStudent')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem v-if="isFetchingPlacements && placementOptions.length === 0" value="loading" disabled>
                {{ t('companyAdmin.studentSchedules.index.loadingStudents') }}
              </SelectItem>
              <SelectItem v-else-if="placementOptions.length === 0" value="empty" disabled>
                {{ t('companyAdmin.studentSchedules.index.noStudents') }}
              </SelectItem>
              <SelectItem
                v-for="placement in placementOptions"
                :key="placement.id"
                :value="String(placement.id)"
              >
                {{ placement.student?.full_name || '-' }}
                <template v-if="placement.student?.student_number">
                  ({{ placement.student.student_number }})
                </template>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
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
          <div class="flex flex-col">
            <span class="text-sm font-bold text-navy-internity">{{ selectedPlacement?.student?.full_name || t('companyAdmin.studentSchedules.index.selectedStudent') }}</span>
            <span class="text-xs text-slate-500">
              <template v-if="selectedPlacement">
                {{ selectedPlacement.student?.student_number || '-' }}
                &middot; {{ selectedPlacement.company?.name || '-' }}
                <template v-if="selectedPlacement.company_branch">&middot; {{ selectedPlacement.company_branch.name }}</template>
              </template>
              <template v-else>{{ t('companyAdmin.studentSchedules.index.placementNumber', { id: selectedPlacementId }) }}</template>
            </span>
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
