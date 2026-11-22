<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import AssessmentSubmitForm from '@/components/shared/assessment/AssessmentSubmitForm.vue';
import { Label } from '@/components/ui/label';
import { useSubmitAssessmentMutation } from '@/hooks/School/Assessments/assessment.mutations';
import { useAssessmentFormOptionsQuery } from '@/hooks/School/Assessments/assessment.queries';
import { usePlacementsQuery } from '@/hooks/School/Placements/placement.queries';
import { useAuthStore } from '@/lib/stores/auth';
import { getPlacementLocation } from '@/lib/display';
import { ClipboardCheck } from '@lucide/vue';
import type { PlacementFilters } from '@/types/School/Placements/placement';

const router = useRouter();
const authStore = useAuthStore();
const { t } = useI18n();

const placementSearch = ref('');
const placementId = ref<number | null>(null);
const placementFilters = computed<PlacementFilters>(() => ({ per_page: 20, search: placementSearch.value.trim() || undefined }));
const { data: placementsData, isFetching: isFetchingPlacements } = authStore.hasPermission('placements:read') ? usePlacementsQuery(placementFilters) : { data: ref(undefined), isFetching: ref(false) };

const placementSelectOptions = computed(() =>
  (placementsData.value?.data?.data ?? [])
    .filter((placement) => placement.status !== 'Cancelled' && placement.status !== 'Dropped')
    .map((placement) => ({
      value: placement.id,
      label: `${placement.student?.full_name || '-'} - ${getPlacementLocation(placement).title}`
    }))
);

const { data: formOptions, isFetching: isFetchingOptions } = useAssessmentFormOptionsQuery(placementId);
const { mutate: submitAssessment, isPending } = useSubmitAssessmentMutation();

const handleSubmit = (payload: { assessment_template_id: number; scores: { component_id: number; score: number }[]; notes: string | null }) => {
  if (!placementId.value) return;
  submitAssessment({
    internship_placement_id: placementId.value,
    assessment_template_id: payload.assessment_template_id,
    scores: payload.scores,
    school_notes: payload.notes
  }, {
    onSuccess: () => router.push({ name: 'school.assessments' })
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('assessment.school.create.title')"
      :subtitle="t('assessment.school.create.subtitle')"
      backUrl="/dashboard/school/assessments"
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
      </div>

      <AssessmentSubmitForm
        side="school"
        back-url="/dashboard/school/assessments"
        :placement-selected="!!placementId"
        :options="formOptions?.data"
        :loading="!!placementId && isFetchingOptions"
        :pending="isPending"
        @submit="handleSubmit"
      />
    </div>
  </div>
</template>
