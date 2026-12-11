import { computed, ref, watch, type Ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { usePlacementFormOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import type { FormOptions } from '@/types/School/Placements/placement';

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
  const { t } = useI18n();

  const studentLabel = (student: FormOptions['available_students'][number]) => {
    const name = student.name || '-';
    const count = student.occupying_placements_count;
    return count > 0 ? t('schoolPlacement.placements.form.studentWithPlacements', { name, count }, count) : name;
  };

  const periods = usePlacementFormOptionsQuery(isEnabled, computed(() => ({ category: 'internship_periods' as const })));
  const schedules = usePlacementFormOptionsQuery(isEnabled, computed(() => ({ category: 'work_schedules' as const })));
  const internshipPeriods = computed(() => periods.data.value?.data?.internship_periods ?? []);
  const workSchedules = computed(() => schedules.data.value?.data?.work_schedules ?? []);

  watch(internshipPeriods, (periods) => {
    if (periodId.value) return;
    const activePeriod = periods.find((period) => period.is_active);
    if (activePeriod) periodId.value = activePeriod.id;
  }, { immediate: true });

  /** Students are filtered by period, so wait for the active period instead of fetching the list twice. */
  const hasPeriodContext = computed(() => !!periodId.value
    || (periods.data.value !== undefined && !internshipPeriods.value.some((period) => period.is_active)));

  const students = usePlacementFormOptionsQuery(
    computed(() => isEnabled.value && hasPeriodContext.value),
    computed(() => ({
      category: 'available_students' as const,
      search: studentSearch.value || undefined,
      internship_period_id: periodId.value || undefined,
      major_id: majorId?.() ?? undefined,
    })),
  );
  const companies = usePlacementFormOptionsQuery(isEnabled, computed(() => ({
    category: 'companies' as const,
    search: companySearch.value || undefined,
  })));
  const supervisors = usePlacementFormOptionsQuery(
    computed(() => isEnabled.value && withSupervisors),
    computed(() => ({
      category: 'supervisors' as const,
      search: supervisorSearch.value || undefined,
    })),
  );

  return {
    studentSearch,
    companySearch,
    supervisorSearch,
    internshipPeriods,
    workSchedules,
    availableStudents: computed(() => students.data.value?.data?.available_students ?? []),
    studentLabel,
    companyList: computed(() => companies.data.value?.data?.companies ?? []),
    supervisorList: computed(() => supervisors.data.value?.data?.supervisors ?? []),
    isLoadingOptions: computed(() => periods.isLoading.value || schedules.isLoading.value),
    isFetchingStudents: students.isFetching,
    isFetchingCompanies: companies.isFetching,
    isFetchingSupervisors: supervisors.isFetching,
  };
};
