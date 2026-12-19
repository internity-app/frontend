<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import AssessmentSubmitForm from '@/components/shared/assessment/AssessmentSubmitForm.vue';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useSubmitAssessmentMutation } from '@/hooks/School/Assessments/assessment.mutations';
import { useAssessmentFormOptionsQuery } from '@/hooks/School/Assessments/assessment.queries';
import { usePlacementsQuery } from '@/hooks/School/Placements/placement.queries';
import { useAuthStore } from '@/lib/stores/auth';
import { getPlacementLocation, getPlacementStatusLabel } from '@/lib/display';
import { ClipboardCheck } from '@lucide/vue';
import type { PlacementFilters } from '@/types/School/Placements/placement';

const router = useRouter();
const authStore = useAuthStore();
const { t } = useI18n();

const ASSESSABLE_STATUSES = ['Active', 'Completed'] as const;
const placementStatus = ref<(typeof ASSESSABLE_STATUSES)[number]>('Active');
const placementSearch = ref('');
const placementId = ref<number | null>(null);
const placementFilters = computed<PlacementFilters>(() => ({ per_page: 20, status: placementStatus.value, search: placementSearch.value.trim() || undefined }));
const { data: placementsData, isFetching: isFetchingPlacements } = authStore.hasPermission('placements:read') ? usePlacementsQuery(placementFilters) : { data: ref(undefined), isFetching: ref(false) };

const handlePlacementStatusChange = (value: unknown) => {
  placementStatus.value = value === 'Completed' ? 'Completed' : 'Active';
  placementId.value = null;
};

const placementSelectOptions = computed(() =>
  (placementsData.value?.data?.data ?? [])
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
          </div>
        </div>
      </section>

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
