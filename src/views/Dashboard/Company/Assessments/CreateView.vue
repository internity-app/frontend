<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import AssessmentSubmitForm from '@/components/shared/assessment/AssessmentSubmitForm.vue';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useSubmitCompanyAssessmentMutation } from '@/hooks/Company/Assessments/assessment.mutations';
import { useCompanyAssessmentFormOptionsQuery } from '@/hooks/Company/Assessments/assessment.queries';
import { usePlacementOptionsQuery } from '@/hooks/Company/StudentSchedules/studentSchedule.queries';
import { confirmThen } from '@/lib/confirm';
import { getPlacementStatusLabel } from '@/lib/display';
import { useAuthStore } from '@/lib/stores/auth';
import { ClipboardCheck } from '@lucide/vue';
import type { PlacementOptionFilters } from '@/types/Company/StudentSchedules/studentSchedule';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const ASSESSABLE_STATUSES = ['Active', 'Completed'] as const;
const placementStatus = ref<(typeof ASSESSABLE_STATUSES)[number]>('Active');
const placementSearch = ref('');
const placementId = ref<number | null>(null);
const placementFilters = computed<PlacementOptionFilters>(() => ({
  page: 1,
  per_page: 20,
  status: placementStatus.value,
  search: placementSearch.value.trim() || undefined,
}));
const canReadPlacementOptions = computed(() => authStore.hasPermission('mentor-allocations:read'));
const { data: placementsData, isFetching: isFetchingPlacements } = usePlacementOptionsQuery(placementFilters, canReadPlacementOptions);

const handlePlacementStatusChange = (value: unknown) => {
  placementStatus.value = value === 'Completed' ? 'Completed' : 'Active';
  placementId.value = null;
};

const placementSelectOptions = computed(() =>
  (placementsData.value?.data?.data ?? [])
    .map((placement) => ({
      value: placement.id,
      label: t('assessment.company.create.placementOption', {
        student: placement.student?.full_name || '-',
        company: placement.company?.name || '-',
      }),
    }))
);

const { data: formOptions, isFetching: isFetchingOptions } = useCompanyAssessmentFormOptionsQuery(placementId);
const { mutate: submitAssessment, isPending } = useSubmitCompanyAssessmentMutation();

const handleSubmit = (payload: { assessment_template_id: number; scores: { component_id: number; score: number }[]; notes: string | null }) => {
  if (!placementId.value) return;
  const selectedPlacementId = placementId.value;
  confirmThen(
    {
      title: t('assessment.company.create.confirmTitle'),
      message: t('assessment.company.create.confirmMessage'),
      confirmText: t('assessment.form.submit'),
      variant: 'navy',
    },
    () => {
      submitAssessment({
        internship_placement_id: selectedPlacementId,
        assessment_template_id: payload.assessment_template_id,
        scores: payload.scores,
        company_notes: payload.notes,
      }, {
        onSuccess: () => router.push({ name: 'company.assessments' }),
      });
    }
  );
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('assessment.company.create.title')"
      :subtitle="t('assessment.company.create.subtitle')"
      backUrl="/dashboard/company/assessments"
      :icon="ClipboardCheck"
    />

    <div class="space-y-6">
      <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
        <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div class="space-y-2">
            <Label class="text-xs font-semibold uppercase tracking-wide text-slate-500">{{ t('assessment.form.placementStatus') }}</Label>
            <Select :model-value="placementStatus" @update:model-value="handlePlacementStatusChange">
              <SelectTrigger class="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem v-for="status in ASSESSABLE_STATUSES" :key="status" :value="status">{{ getPlacementStatusLabel(status) }}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div class="space-y-2 md:col-span-2">
            <Label class="text-xs font-semibold uppercase tracking-wide text-slate-500">{{ t('assessment.form.placement') }}</Label>
            <AsyncSelect
              v-model:search="placementSearch"
              v-model="placementId"
              :options="placementSelectOptions"
              :loading="isFetchingPlacements"
              :placeholder="t('assessment.form.placementPlaceholder')"
            />
            <p class="text-xs text-slate-500">{{ t('assessment.company.create.onceOnly') }}</p>
          </div>
        </div>
      </section>

      <AssessmentSubmitForm
        side="company"
        back-url="/dashboard/company/assessments"
        :placement-selected="!!placementId"
        :options="formOptions?.data"
        :loading="!!placementId && isFetchingOptions"
        :pending="isPending"
        @submit="handleSubmit"
      />
    </div>
  </div>
</template>
