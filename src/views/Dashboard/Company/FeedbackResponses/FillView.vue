<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import { DetailEmptyState } from '@/components/ui/detail';
import { Label } from '@/components/ui/label';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import QuestionAnswerForm, { type AnswerPayload } from '@/components/shared/question/QuestionAnswerForm.vue';
import SubmittedNotice from '@/components/shared/question/SubmittedNotice.vue';
import { useCompanyFeedbackDetailQuery } from '@/hooks/Company/FeedbackResponses/feedbackResponse.queries';
import { useSubmitCompanyFeedbackResponseMutation, useUpdateCompanyFeedbackResponseMutation } from '@/hooks/Company/FeedbackResponses/feedbackResponse.mutations';
import { useAllocationsQuery } from '@/hooks/Company/Allocations/allocation.queries';
import { useAuthStore } from '@/lib/stores/auth';
import { toast } from '@/lib/toast';
import { PenLine, Loader2 } from '@lucide/vue';
import type { AllocationFilters } from '@/types/Company/Allocations/allocation';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const feedbackId = computed(() => Number(route.params.id));

const selectedPlacementId = ref<number | undefined>(undefined);
const { data: feedbackData, isLoading: isLoadingFeedback } = useCompanyFeedbackDetailQuery(feedbackId, selectedPlacementId);
const feedback = computed(() => feedbackData.value?.data);

const allocationSearch = ref('');
const allocationFilters = computed<AllocationFilters>(() => ({
  per_page: 20,
  search: allocationSearch.value || undefined,
  internship_period_id: feedback.value?.internship_period_id,
}));
const { data: allocationsData, isLoading: isLoadingAllocations, isFetching: isFetchingAllocations } = authStore.hasPermission('mentor-allocations:read')
  ? useAllocationsQuery(allocationFilters, computed(() => !!feedback.value))
  : { data: ref(undefined), isLoading: ref(false), isFetching: ref(false) };
const allocationOptions = computed(() => (allocationsData.value?.data?.data ?? []).map((pl) => ({
  value: pl.id,
  label: `${pl.student?.full_name || '-'} - ${pl.company_branch?.name || t('companyAssessment.feedbackResponses.fill.mainBranch')}`
})));

const isSubmitted = computed(() => !!selectedPlacementId.value && !!feedback.value?.is_submitted);
const canSubmit = authStore.hasPermission('feedback-responses:create');
const canEditResponse = computed(() => canSubmit && (feedback.value?.submitted_response?.can_edit ?? true));

const submittedAnswers = computed<Record<number, string> | null>(() => {
  if (!isSubmitted.value) return null;
  const map: Record<number, string> = {};
  for (const answer of feedback.value?.submitted_response?.answers ?? []) {
    map[answer.question_id] = answer.answer_text;
  }
  return map;
});

const { mutate: submitResponse, isPending: isSubmitting } = useSubmitCompanyFeedbackResponseMutation();
const { mutate: updateResponse, isPending: isUpdating } = useUpdateCompanyFeedbackResponseMutation();
const isPending = computed(() => isSubmitting.value || isUpdating.value);
const isEditing = ref(false);

const goBack = () => router.push({ name: 'company.feedback-responses' });

const handleCancel = () => {
  if (isEditing.value) {
    isEditing.value = false;
    return;
  }
  goBack();
};

const handleSubmit = (answers: AnswerPayload[]) => {
  if (!selectedPlacementId.value) {
    toast.error(t('companyAssessment.feedbackResponses.validation.studentRequired'));
    return;
  }
  const payload = { school_feedback_id: feedbackId.value, internship_placement_id: selectedPlacementId.value, answers };
  if (isEditing.value) {
    updateResponse(payload, {
      onSuccess: () => {
        isEditing.value = false;
        goBack();
      },
    });
    return;
  }
  submitResponse(payload, { onSuccess: goBack });
};

const handlePlacementChange = (val: string | number | null) => {
  selectedPlacementId.value = val === null ? undefined : Number(val);
  isEditing.value = false;
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="feedback?.title || t('companyAssessment.feedbackResponses.fill.defaultTitle')"
      :subtitle="t('companyAssessment.feedbackResponses.fill.subtitle')"
      backUrl="/dashboard/company/feedback-responses"
      :icon="PenLine"
    />

    <div v-if="isLoadingFeedback && !feedback" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <DetailEmptyState
      v-else-if="!feedback"
      :icon="PenLine"
      :title="t('companyAssessment.feedbackResponses.fill.notFoundTitle')"
      :description="t('companyAssessment.feedbackResponses.fill.notFoundDescription')"
    />

    <div v-else class="space-y-6">
      <div class="bg-white rounded-md border shadow-sm p-6 space-y-4">
        <div class="space-y-2">
          <Label>{{ t('companyAssessment.feedbackResponses.fill.studentLabel') }}</Label>
          <AsyncSelect
            v-model:search="allocationSearch"
            :model-value="selectedPlacementId ?? null"
            :options="allocationOptions"
            :loading="isFetchingAllocations"
            :placeholder="t('companyAssessment.feedbackResponses.fill.studentPlaceholder')"
            @update:model-value="handlePlacementChange"
          />
        </div>
        <p v-if="isLoadingAllocations" class="text-xs text-slate-500">{{ t('companyAssessment.feedbackResponses.fill.loadingStudents') }}</p>
        <p class="text-xs text-slate-500">{{ t('companyAssessment.feedbackResponses.fill.studentHint') }}</p>
      </div>

      <SubmittedNotice
        v-if="isSubmitted"
        :message="t('companyAssessment.feedbackResponses.fill.submittedNotice')"
        :can-edit="canEditResponse"
        :is-editing="isEditing"
        :edit-hint="t('ui.question.editGraceHint')"
        @edit="isEditing = true"
        @cancel-edit="isEditing = false"
      />

      <QuestionAnswerForm
        :key="selectedPlacementId ?? 0"
        :questions="feedback.questions"
        :submitted-answers="submittedAnswers"
        :edit-mode="isEditing"
        :is-pending="isPending"
        :submit-label="isEditing ? t('ui.question.saveChanges') : t('companyAssessment.feedbackResponses.fill.submit')"
        :can-submit="canSubmit"
        require-any-answer
        @submit="handleSubmit"
        @cancel="handleCancel"
      />
    </div>
  </div>
</template>
