<script setup lang="ts">
import { computed, defineAsyncComponent, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Loader2 } from '@lucide/vue';
import { useDashboardQuery } from '@/hooks/Dashboard/Overview/overview.queries';
import DashboardFilters from './_components/shared/DashboardFilters.vue';
import type { DashboardParams, DashboardRole } from '@/types/Dashboard/Overview/common';

const StudentDashboard = defineAsyncComponent(() => import('./_components/StudentDashboard.vue'));
const GuardianDashboard = defineAsyncComponent(() => import('./_components/GuardianDashboard.vue'));
const CompanyDashboard = defineAsyncComponent(() => import('./_components/CompanyDashboard.vue'));
const SchoolDashboard = defineAsyncComponent(() => import('./_components/SchoolDashboard.vue'));
const GenericDashboard = defineAsyncComponent(() => import('./_components/GenericDashboard.vue'));

const { t } = useI18n();
const periodId = ref<number | undefined>(undefined);
const requestedRole = ref<DashboardRole | undefined>(undefined);
const placementId = ref<number | undefined>(undefined);

watch(requestedRole, () => {
  placementId.value = undefined;
});

const params = computed<DashboardParams>(() => {
  const p: DashboardParams = {};
  if (periodId.value) p.period_id = periodId.value;
  if (requestedRole.value) p.role_type = requestedRole.value;
  if (placementId.value) p.internship_placement_id = placementId.value;
  return p;
});

const { data: dashboardResponse, isPending, isError, isFetching } = useDashboardQuery(params);
const dashboardData = computed(() => dashboardResponse.value?.data);

const dashboardBindings = computed(() => (dashboardData.value?.role === 'student'
  ? { placementId: placementId.value, 'onUpdate:placementId': (value: number | undefined) => { placementId.value = value; } }
  : {}));

const dashboardComponent = computed(() => {
  switch (dashboardData.value?.role) {
    case 'student': return StudentDashboard;
    case 'guardian': return GuardianDashboard;
    case 'company': return CompanyDashboard;
    case 'school':
    case 'admin': return SchoolDashboard;
    default: return GenericDashboard;
  }
});
</script>

<template>
  <div class="space-y-6">
    <div v-if="isPending" class="flex justify-center items-center min-h-64">
      <Loader2 class="h-10 w-10 animate-spin text-navy-internity/50" />
    </div>

    <div v-else-if="isError && !dashboardData" class="flex justify-center items-center min-h-64 text-red-500 font-medium">
      {{ t('dashboard.loadFailed') }}
    </div>

    <component :is="dashboardComponent" v-else-if="dashboardData" :data="dashboardData" v-bind="dashboardBindings">
      <template #filters>
        <DashboardFilters
          v-model:period-id="periodId"
          v-model:requested-role="requestedRole"
          :active-role="dashboardData.role"
          :is-fetching="isFetching"
        />
      </template>
    </component>
  </div>
</template>
