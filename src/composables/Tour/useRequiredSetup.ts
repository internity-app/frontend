import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import type { RouteLocationRaw } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { resolveTourRole } from '@/constants/tours';
import { SIGNATURE_ROLES } from '@/constants/tours/layout';
import { useMasterSignatureQuery } from '@/hooks/Authentication/settings.queries';
import { useBranchesQuery } from '@/hooks/Company/Branches/branch.queries';
import { useGeofencesQuery } from '@/hooks/Company/Geofences/geofence.queries';
import { useWorkSchedulesQuery } from '@/hooks/Company/WorkSchedules/workSchedule.queries';
import { useSupervisorsQuery } from '@/hooks/Company/Supervisors/supervisor.queries';

/** Urutan penting: geofence dan jadwal kerja butuh cabang, pembimbing butuh cabang untuk dipilih. */
const COMPANY_SETUP = [
  { id: 'branches', route: 'company.branches', resource: 'company-branches' },
  { id: 'geofences', route: 'company.geofences', resource: 'geofences' },
  { id: 'workSchedules', route: 'company.work-schedules', resource: 'work-schedules' },
  { id: 'supervisors', route: 'company.supervisors', resource: 'company-staffs' },
] as const;

type CompanyStepId = (typeof COMPANY_SETUP)[number]['id'];

export const useRequiredSetup = () => {
  const route = useRoute();
  const authStore = useAuthStore();

  const roleKey = computed(() =>
    resolveTourRole((authStore.user?.roles ?? []).map((role) => (typeof role === 'string' ? role : role.name)))
  );
  const isCompanyAdmin = computed(() => !!authStore.companyId && roleKey.value === 'companyAdmin' && !authStore.mustChangePassword);
  const needsSignature = computed(() => !!roleKey.value && SIGNATURE_ROLES.includes(roleKey.value));

  const companySteps = computed(() =>
    COMPANY_SETUP.filter(
      (step) => authStore.hasPermission(`${step.resource}:read`) && authStore.hasPermission(`${step.resource}:create`)
    )
  );
  const enabledFor = (id: CompanyStepId) =>
    computed(() => isCompanyAdmin.value && companySteps.value.some((step) => step.id === id));

  const filters = ref({ per_page: 1 });
  const totals = {
    branches: useBranchesQuery(filters, enabledFor('branches')).data,
    geofences: useGeofencesQuery(filters, enabledFor('geofences')).data,
    workSchedules: useWorkSchedulesQuery(filters, enabledFor('workSchedules')).data,
    supervisors: useSupervisorsQuery(filters, enabledFor('supervisors')).data,
  };
  const signature = useMasterSignatureQuery(needsSignature).data;

  /** Kosong hanya bila server sudah menjawab, jadi tidak ada kunci palsu saat data masih dimuat. */
  const steps = computed<{ id: string; route: string; to: RouteLocationRaw; missing: boolean }[]>(() => {
    if (needsSignature.value) {
      return [{ id: 'signature', route: 'settings', to: { name: 'settings', query: { tab: 'signature' } }, missing: signature.value === null }];
    }
    if (!isCompanyAdmin.value) return [];
    return companySteps.value.map((step) => ({
      id: step.id,
      route: step.route,
      to: { name: `${step.route}.create` },
      missing: totals[step.id].value?.data.meta.total === 0,
    }));
  });

  const pending = computed(() => {
    const index = steps.value.findIndex((step) => step.missing);
    return index === -1 ? undefined : { ...steps.value[index], current: index + 1, total: steps.value.length };
  });

  const isLocked = computed(
    () => !!pending.value && typeof route.name === 'string' && !route.name.startsWith(pending.value.route)
  );

  return { pending, isLocked };
};
