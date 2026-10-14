<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import { usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { useAllocationFilterOptionsQuery } from '@/hooks/Company/Allocations/allocation.queries';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DASHBOARD_ROLE_OPTIONS } from '@/types/Dashboard/Dashboard';
import type { RoleType } from '@/types/Dashboard/Dashboard';
import type { AllocationFilterOptionsParams } from '@/types/Company/Allocations/allocation';

const props = defineProps<{
  activeRole: RoleType;
  isFetching: boolean;
}>();

const periodId = defineModel<number | undefined>('periodId');
const requestedRole = defineModel<RoleType | undefined>('requestedRole');

const { t } = useI18n();
const authStore = useAuthStore();
const academicYearId = ref<number | undefined>(undefined);

/**
 * Backend: period_id hanya berpengaruh pada dashboard admin/sekolah/perusahaan;
 * role_type hanya dihormati bila akun memiliki peran itu.
 */
const showPeriodFilter = computed(() => props.activeRole === 'admin' || props.activeRole === 'school' || props.activeRole === 'company');
const showRoleFilter = computed(() => (authStore.user?.roles?.length ?? 0) > 1);

const useSchoolOptions = computed(() => (props.activeRole === 'admin' || props.activeRole === 'school') && authStore.hasPermission('placements:read'));
const useCompanyOptions = computed(() => props.activeRole === 'company' && authStore.hasPermission('mentor-allocations:read'));
const allocationOptionParams = ref<AllocationFilterOptionsParams>({});

const { data: placementOptions } = usePlacementFilterOptionsQuery(useSchoolOptions);
const { data: allocationOptions } = useAllocationFilterOptionsQuery(allocationOptionParams, useCompanyOptions);

const academicYears = computed(() => placementOptions.value?.data?.academic_years ?? []);
const periods = computed(() => placementOptions.value?.data?.internship_periods ?? allocationOptions.value?.data?.internship_periods ?? []);
const hasAcademicYears = computed(() => academicYears.value.length > 0);

const hasPeriodOptions = computed(() => hasAcademicYears.value || periods.value.length > 0);

const hasVisibleFilters = computed(() => (showPeriodFilter.value && hasPeriodOptions.value) || showRoleFilter.value);

const hasActiveFilters = computed(() => periodId.value !== undefined || academicYearId.value !== undefined || requestedRole.value !== undefined);

const roleFallbackNotice = computed(() => {
  if (!requestedRole.value || props.isFetching) return '';
  if (props.activeRole === requestedRole.value) return '';
  return t('dashboard.filters.fallbackNotice', {
    requested: t(`dashboard.roles.${requestedRole.value}`),
    active: t(`dashboard.roles.${props.activeRole}`),
  });
});

const handleRoleChange = (value: unknown) => {
  requestedRole.value = value === 'default' ? undefined : (String(value) as RoleType);
  periodId.value = undefined;
  academicYearId.value = undefined;
};

const handleResetFilters = () => {
  periodId.value = undefined;
  academicYearId.value = undefined;
  requestedRole.value = undefined;
};
</script>

<template>
  <FilterContainer v-if="hasVisibleFilters" :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
    <template v-if="showPeriodFilter && hasPeriodOptions">
      <AcademicPeriodFilter
        v-if="hasAcademicYears"
        :academic-years="academicYears"
        :periods="periods"
        v-model:academic-year-id="academicYearId"
        v-model:period-id="periodId"
      />

      <div v-else-if="periods.length" class="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
        <Select
          :model-value="periodId ? String(periodId) : 'all'"
          @update:model-value="(v) => { periodId = v === 'all' ? undefined : Number(v); }"
        >
          <SelectTrigger class="w-full"><SelectValue :placeholder="t('ui.filters.period')" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{{ t('ui.filters.allPeriods') }}</SelectItem>
            <SelectItem v-for="p in periods" :key="p.id" :value="String(p.id)">
              {{ p.name }}{{ p.is_active ? ` ${t('ui.filters.active')}` : '' }}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
    </template>

    <div v-if="showRoleFilter" class="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
      <Select :model-value="requestedRole ?? 'default'" @update:model-value="handleRoleChange">
        <SelectTrigger class="w-full"><SelectValue :placeholder="t('dashboard.filters.view')" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="default">{{ t('dashboard.filters.defaultRole') }}</SelectItem>
          <SelectItem v-for="role in DASHBOARD_ROLE_OPTIONS" :key="role" :value="role">
            {{ t('dashboard.filters.dashboardOf', { role: t(`dashboard.roles.${role}`) }) }}
          </SelectItem>
        </SelectContent>
      </Select>
    </div>

    <p v-if="roleFallbackNotice" class="text-xs text-amber-700">{{ roleFallbackNotice }}</p>
  </FilterContainer>
</template>
