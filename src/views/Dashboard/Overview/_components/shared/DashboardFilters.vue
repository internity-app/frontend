<script setup lang="ts">
import { computed, provide, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import { usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { useAllocationFilterOptionsQuery } from '@/hooks/Company/Allocations/allocation.queries';
import { RotateCcw } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DASHBOARD_ROLE_OPTIONS } from '@/types/Dashboard/Overview/common';
import type { DashboardRole } from '@/types/Dashboard/Overview/common';
import type { AllocationFilterOptionsParams } from '@/types/Company/Allocations/allocation';

const props = defineProps<{
  activeRole: DashboardRole;
  isFetching: boolean;
}>();

const periodId = defineModel<number | undefined>('periodId');
const requestedRole = defineModel<DashboardRole | undefined>('requestedRole');

const { t } = useI18n();
const authStore = useAuthStore();
const academicYearId = ref<number | undefined>(undefined);

/** AcademicPeriodFilter melapor lewat kunci ini saat periode bukan yang aktif, supaya tombol reset muncul. */
const childFilterActive = ref(false);
provide('filter-active', (active: boolean) => {
  childFilterActive.value = active;
});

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

const defaultPeriodId = computed(() => (periods.value.find((p) => p.is_active) ?? periods.value[0])?.id);
const hasActiveFilters = computed(() =>
  requestedRole.value !== undefined || (!hasAcademicYears.value && periodId.value !== undefined && periodId.value !== defaultPeriodId.value)
);

/**
 * Tanpa tahun ajaran, pilihan periode dipasang langsung di sini (komponen filter tidak dipakai), jadi periode aktif dipilih di sini juga.
 */
watch([periods, periodId, hasAcademicYears], () => {
  if (hasAcademicYears.value || periodId.value !== undefined || !periods.value.length) return;
  periodId.value = (periods.value.find((p) => p.is_active) ?? periods.value[0]).id;
}, { immediate: true });

const roleFallbackNotice = computed(() => {
  if (!requestedRole.value || props.isFetching) return '';
  if (props.activeRole === requestedRole.value) return '';
  return t('dashboard.filters.fallbackNotice', {
    requested: t(`dashboard.roles.${requestedRole.value}`),
    active: t(`dashboard.roles.${props.activeRole}`),
  });
});

const handleRoleChange = (value: unknown) => {
  requestedRole.value = value === 'default' ? undefined : (String(value) as DashboardRole);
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
  <div v-if="hasVisibleFilters" class="mb-4 flex flex-col gap-2 sm:items-end">
    <div class="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
      <template v-if="showPeriodFilter && hasPeriodOptions">
        <AcademicPeriodFilter
          v-if="hasAcademicYears"
          compact
          :academic-years="academicYears"
          :periods="periods"
          v-model:academic-year-id="academicYearId"
          v-model:period-id="periodId"
        />

        <Select
          v-else-if="periods.length"
          :model-value="periodId ? String(periodId) : undefined"
          @update:model-value="(v) => { periodId = Number(v); }"
        >
          <SelectTrigger class="w-full sm:w-52"><SelectValue :placeholder="t('ui.filters.period')" /></SelectTrigger>
          <SelectContent>
            <SelectItem v-for="p in periods" :key="p.id" :value="String(p.id)">
              {{ p.name }}{{ p.is_active ? ` ${t('ui.filters.active')}` : '' }}
            </SelectItem>
          </SelectContent>
        </Select>
      </template>

      <Select v-if="showRoleFilter" :model-value="requestedRole ?? 'default'" @update:model-value="handleRoleChange">
        <SelectTrigger class="w-full sm:w-52"><SelectValue :placeholder="t('dashboard.filters.view')" /></SelectTrigger>
        <SelectContent>
          <SelectItem value="default">{{ t('dashboard.filters.defaultRole') }}</SelectItem>
          <SelectItem v-for="role in DASHBOARD_ROLE_OPTIONS" :key="role" :value="role">
            {{ t('dashboard.filters.dashboardOf', { role: t(`dashboard.roles.${role}`) }) }}
          </SelectItem>
        </SelectContent>
      </Select>

      <Button
        v-if="hasActiveFilters || childFilterActive"
        type="button"
        variant="outline"
        size="icon"
        class="self-end sm:self-auto"
        :title="t('ui.filters.resetTitle')"
        :aria-label="t('ui.filters.reset')"
        @click="handleResetFilters"
      >
        <RotateCcw class="size-4" />
      </Button>
    </div>

    <p v-if="roleFallbackNotice" class="text-xs text-amber-700 sm:text-right">{{ roleFallbackNotice }}</p>
  </div>
</template>
