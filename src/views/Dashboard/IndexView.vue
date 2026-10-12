<script setup lang="ts">
import { computed, ref } from 'vue';
import { Loader2 } from 'lucide-vue-next';
import { useDashboardQuery } from '@/hooks/Dashboard/dashboard.queries';
import DashboardFilters from '@/components/dashboard/DashboardFilters.vue';
import StudentDashboard from '@/components/dashboard/StudentDashboard.vue';
import GuardianDashboard from '@/components/dashboard/GuardianDashboard.vue';
import CompanyDashboard from '@/components/dashboard/CompanyDashboard.vue';
import SchoolDashboard from '@/components/dashboard/SchoolDashboard.vue';
import GenericDashboard from '@/components/dashboard/GenericDashboard.vue';
import type { DashboardParams, RoleType } from '@/types/Dashboard/Dashboard';

const periodId = ref<number | undefined>(undefined);
const requestedRole = ref<RoleType | undefined>(undefined);

const params = computed<DashboardParams>(() => {
  const p: DashboardParams = {};
  if (periodId.value) p.period_id = periodId.value;
  if (requestedRole.value) p.role_type = requestedRole.value;
  return p;
});

const { data: dashboardResponse, isPending, isError, isFetching } = useDashboardQuery(params);
const dashboardData = computed(() => dashboardResponse.value?.data);

// Satu komponen dinamis agar filter (slot `filters`) tampil tepat di bawah PageHeader pada semua tipe dashboard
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
      Gagal memuat data Dashboard.
    </div>

    <component :is="dashboardComponent" v-else-if="dashboardData" :data="dashboardData">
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
