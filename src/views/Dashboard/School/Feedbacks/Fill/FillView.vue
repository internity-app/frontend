<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import QuestionAnswerForm, { type AnswerPayload } from '@/components/shared/question/QuestionAnswerForm.vue';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { Label } from '@/components/ui/label';
import { DetailEmptyState } from '@/components/ui/detail';
import { useFillableFeedbackDetailQuery } from '@/hooks/School/Feedbacks/feedback.queries';
import { useSubmitFeedbackResponseMutation, useUpdateFeedbackResponseMutation } from '@/hooks/School/Feedbacks/feedback.mutations';
import { usePlacementsQuery } from '@/hooks/School/Placements/placement.queries';
import { useAuthStore } from '@/lib/stores/auth';
import SubmittedNotice from '@/components/shared/question/SubmittedNotice.vue';
import { PenLine, Loader2 } from '@lucide/vue';
import { getPlacementLocation, getPlacementStatusLabel } from '@/lib/display';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { PlacementFilters } from '@/types/School/Placements/placement';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const feedbackId = computed(() => Number(route.params.id));

const selectedPlacementId = ref<number | undefined>(undefined);
const { data: feedbackData, isLoading: isLoadingFeedback } = useFillableFeedbackDetailQuery(feedbackId, selectedPlacementId);
const feedback = computed(() => feedbackData.value?.data);

const FILLABLE_STATUSES = ['Active', 'Completed'] as const;
const placementStatus = ref<(typeof FILLABLE_STATUSES)[number]>('Active');
const placementSearch = ref('');
const placementFilters = computed<PlacementFilters>(() => ({
  per_page: 20,
  status: placementStatus.value,
  search: placementSearch.value || undefined,
  internship_period_id: feedback.value?.internship_period_id,
  assigned_to_me: true,
}));
const { data: placementsData, isLoading: isLoadingPlacements, isFetching: isFetchingPlacements } = authStore.hasPermission('placements:read')
  ? usePlacementsQuery(placementFilters)
  : { data: ref(undefined), isLoading: ref(false), isFetching: ref(false) };
const placementOptions = computed(() => placementsData.value?.data?.data ?? []);
const placementSelectOptions = computed(() => placementOptions.value.map((pl) => ({
  value: pl.id,
  label: `${pl.student?.full_name || '-'} - ${getPlacementLocation(pl).title}`
})));

const isSubmitted = computed(() => !!selectedPlacementId.value && !!feedback.value?.is_submitted);
const canSubmit = computed(() => authStore.hasPermission('feedback-responses:create'));
const canEditResponse = computed(() => canSubmit.value && (feedback.value?.submitted_response?.can_edit ?? true));

const submittedAnswers = computed<Record<number, string> | null>(() => {
  if (!isSubmitted.value) return null;
  const map: Record<number, string> = {};
  for (const a of feedback.value?.submitted_response?.answers ?? []) {
    map[a.question_id] = a.answer_text;
  }
  return map;
});

const { mutate: submitResponse, isPending: isSubmitting } = useSubmitFeedbackResponseMutation();
const { mutate: updateResponse, isPending: isUpdating } = useUpdateFeedbackResponseMutation();
const isPending = computed(() => isSubmitting.value || isUpdating.value);
const isEditing = ref(false);

const goBack = () => router.push({ name: 'school.feedbacks.fill' });

const handleCancel = () => {
  if (isEditing.value) {
    isEditing.value = false;
    return;
  }
  goBack();
};

const handleSubmit = (answers: AnswerPayload[]) => {
  if (!selectedPlacementId.value) return;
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

const handlePlacementStatusChange = (value: unknown) => {
  placementStatus.value = value === 'Completed' ? 'Completed' : 'Active';
  handlePlacementChange(null);
};

const handlePlacementChange = (val: string | number | null) => {
  selectedPlacementId.value = val === null ? undefined : Number(val);
  isEditing.value = false;
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="feedback?.title || t('schoolFeedback.feedbacks.fill.form.defaultTitle')"
      :subtitle="t('schoolFeedback.feedbacks.fill.form.subtitle')"
      backUrl="/dashboard/school/feedbacks/fill"
      :icon="PenLine"
    />

    <div v-if="isLoadingFeedback && !feedback" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <template v-else-if="feedback">
      <div class="bg-white rounded-md border shadow-sm p-6 space-y-4">
        <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div class="space-y-2">
            <Label>{{ t('schoolFeedback.feedbacks.fill.form.placementStatus') }}</Label>
            <Select :model-value="placementStatus" @update:model-value="handlePlacementStatusChange">
              <SelectTrigger class="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem v-for="status in FILLABLE_STATUSES" :key="status" :value="status">{{ getPlacementStatusLabel(status) }}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div class="space-y-2 md:col-span-2">
            <Label>{{ t('schoolFeedback.common.placementLabel') }}</Label>
            <AsyncSelect
              v-model:search="placementSearch"
              :model-value="selectedPlacementId ?? null"
              :options="placementSelectOptions"
              :loading="isFetchingPlacements"
              :placeholder="t('schoolFeedback.feedbacks.fill.form.studentPlaceholder')"
              @update:model-value="handlePlacementChange"
            />
          </div>
        </div>
        <p v-if="isLoadingPlacements" class="text-xs text-slate-500">{{ t('schoolFeedback.feedbacks.fill.form.loadingStudents') }}</p>
        <p v-else-if="placementOptions.length === 0 && !placementSearch" class="text-xs text-slate-500">{{ t('schoolFeedback.feedbacks.fill.form.noStudents') }}</p>
      </div>

      <div v-if="!selectedPlacementId" class="bg-white rounded-md border shadow-sm p-6 text-sm text-slate-500">
        {{ t('schoolFeedback.feedbacks.fill.form.selectFirst') }}
      </div>

      <template v-else>
        <SubmittedNotice
          v-if="isSubmitted"
          :message="t('schoolFeedback.feedbacks.fill.form.submittedNotice')"
          :can-edit="canEditResponse"
          :is-editing="isEditing"
          :edit-hint="t('ui.question.editGraceHint')"
          @edit="isEditing = true"
          @cancel-edit="isEditing = false"
        />

        <QuestionAnswerForm
          :key="selectedPlacementId"
          :questions="feedback.questions"
          :submitted-answers="submittedAnswers"
          :edit-mode="isEditing"
          :is-pending="isPending"
          :submit-label="isEditing ? t('ui.question.saveChanges') : t('schoolFeedback.feedbacks.fill.form.submit')"
          :can-submit="canSubmit"
          require-any-answer
          @submit="handleSubmit"
          @cancel="handleCancel"
        />
      </template>
    </template>

    <DetailEmptyState
      v-else
      :icon="PenLine"
      :title="t('schoolFeedback.feedbacks.fill.form.notFoundTitle')"
      :description="t('schoolFeedback.feedbacks.fill.form.notFoundDescription')"
    />
  </div>
</template>
