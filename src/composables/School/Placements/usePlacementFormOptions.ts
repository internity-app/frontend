import { computed, ref, watch, type Ref } from 'vue';
import { usePlacementFormOptionsQuery } from '@/hooks/School/Placements/placement.queries';

interface PlacementFormOptionsConfig {
  periodId: Ref<number | null | undefined>;
  majorId?: () => number | null | undefined;
  withSupervisors?: boolean;
  enabled?: Ref<boolean>;
}

export const usePlacementFormOptions = ({ periodId, majorId, withSupervisors = false, enabled }: PlacementFormOptionsConfig) => {
  const studentSearch = ref('');
  const companySearch = ref('');
  const supervisorSearch = ref('');
  const isEnabled = computed(() => enabled?.value ?? true);

  const base = usePlacementFormOptionsQuery(isEnabled, computed(() => ({ only: 'base' as const })));
  const internshipPeriods = computed(() => base.data.value?.data?.internship_periods ?? []);
  const workSchedules = computed(() => base.data.value?.data?.work_schedules ?? []);

  watch(internshipPeriods, (periods) => {
    if (periodId.value) return;
    const activePeriod = periods.find((period) => period.is_active);
    if (activePeriod) periodId.value = activePeriod.id;
  }, { immediate: true });

  /** Students are filtered by period, so wait for the active period instead of fetching the list twice. */
  const hasPeriodContext = computed(() => !!periodId.value
    || (base.data.value !== undefined && !internshipPeriods.value.some((period) => period.is_active)));

  const students = usePlacementFormOptionsQuery(
    computed(() => isEnabled.value && hasPeriodContext.value),
    computed(() => ({
      only: 'students' as const,
      student_search: studentSearch.value || undefined,
      has_active_placement: false,
      internship_period_id: periodId.value || undefined,
      major_id: majorId?.() ?? undefined,
    })),
  );
  const companies = usePlacementFormOptionsQuery(isEnabled, computed(() => ({
    only: 'companies' as const,
    company_search: companySearch.value || undefined,
  })));
  const supervisors = usePlacementFormOptionsQuery(
    computed(() => isEnabled.value && withSupervisors),
    computed(() => ({
      only: 'supervisors' as const,
      supervisor_search: supervisorSearch.value || undefined,
    })),
  );

  return {
    studentSearch,
    companySearch,
    supervisorSearch,
    internshipPeriods,
    workSchedules,
    availableStudents: computed(() => students.data.value?.data?.available_students ?? []),
    companyList: computed(() => companies.data.value?.data?.companies ?? []),
    supervisorList: computed(() => supervisors.data.value?.data?.supervisors ?? []),
    isLoadingOptions: base.isLoading,
    isFetchingStudents: students.isFetching,
    isFetchingCompanies: companies.isFetching,
    isFetchingSupervisors: supervisors.isFetching,
  };
};
