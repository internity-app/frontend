<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import AssessmentSubmitForm from '@/components/shared/assessment/AssessmentSubmitForm.vue';
import { Label } from '@/components/ui/label';
import { useSubmitCompanyAssessmentMutation } from '@/hooks/Company/Assessments/assessment.mutations';
import { useCompanyAssessmentFormOptionsQuery } from '@/hooks/Company/Assessments/assessment.queries';
import { usePlacementOptionsQuery } from '@/hooks/Company/StudentSchedules/studentSchedule.queries';
import { useAuthStore } from '@/lib/stores/auth';
import { ClipboardCheck } from '@lucide/vue';
import type { PlacementOptionFilters } from '@/types/Company/StudentSchedules/studentSchedule';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const placementSearch = ref('');
const placementId = ref<number | null>(null);
const placementFilters = computed<PlacementOptionFilters>(() => ({ page: 1, per_page: 20, search: placementSearch.value.trim() || undefined }));
const canReadPlacementOptions = authStore.hasPermission(authStore.isCompanyUser ? 'mentor-allocations:read' : 'placements:read');
const { data: placementsData, isFetching: isFetchingPlacements } = canReadPlacementOptions ? usePlacementOptionsQuery(placementFilters) : { data: ref(undefined), isFetching: ref(false) };

const placementSelectOptions = computed(() =>
  (placementsData.value?.data?.data ?? [])
    .filter((placement) => placement.status === 'Active' || placement.status === 'Completed')
    .map((placement) => ({
      value: placement.id,
      label: `${placement.student?.full_name || '-'} - ${placement.company?.name || '-'}`
    }))
);

const { data: formOptions, isFetching: isFetchingOptions } = useCompanyAssessmentFormOptionsQuery(placementId);
const { mutate: submitAssessment, isPending } = useSubmitCompanyAssessmentMutation();

const handleSubmit = (payload: { assessment_template_id: number; scores: { component_id: number; score: number }[]; notes: string | null }) => {
  if (!placementId.value) return;
  submitAssessment({
    internship_placement_id: placementId.value,
    assessment_template_id: payload.assessment_template_id,
    scores: payload.scores,
    company_notes: payload.notes
  }, {
    onSuccess: () => router.push({ name: 'company.assessments' })
  });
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

    <div class="bg-white rounded-md border shadow-sm p-6 space-y-8">
      <div class="space-y-2 pb-6 border-b border-slate-100">
        <Label>{{ t('assessment.form.placement') }}</Label>
        <AsyncSelect
          v-model:search="placementSearch"
          v-model="placementId"
          :options="placementSelectOptions"
          :loading="isFetchingPlacements"
          :placeholder="t('assessment.form.placementPlaceholder')"
        />
        <p class="text-xs text-slate-500">{{ t('assessment.company.create.onceOnly') }}</p>
      </div>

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
