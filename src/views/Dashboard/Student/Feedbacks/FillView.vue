<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import QuestionAnswerForm, { type AnswerPayload } from '@/components/ui/question/QuestionAnswerForm.vue';
import { useStudentFeedbackDetailQuery } from '@/hooks/Student/Feedbacks/feedback.queries';
import { useSubmitStudentFeedbackMutation } from '@/hooks/Student/Feedbacks/feedback.mutations';
import { useOwnPlacementOptionsQuery } from '@/hooks/Student/Placements/studentPlacement.queries';
import { CheckCircle2, ClipboardCheck, Loader2 } from 'lucide-vue-next';

const route = useRoute();
const router = useRouter();
const feedbackId = computed(() => Number(route.params.id));

// Penempatan dari tautan daftar; bila tidak ada, memakai penempatan aktif pertama
const { options: placementOptions } = useOwnPlacementOptionsQuery();
const queryPlacement = computed(() => {
  const parsed = Number(Array.isArray(route.query.placement) ? route.query.placement[0] : route.query.placement);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
});
const placementId = computed(() => queryPlacement.value ?? placementOptions.value[0]?.placementId);

const { data, isLoading } = useStudentFeedbackDetailQuery(feedbackId, placementId);
const feedback = computed(() => data.value?.data);

const submittedAnswers = computed<Record<number, string> | null>(() => {
  if (!feedback.value?.is_submitted) return null;
  const map: Record<number, string> = {};
  for (const answer of feedback.value.submitted_response?.answers ?? []) {
    map[answer.question_id] = answer.answer_text;
  }
  return map;
});

const { mutate: submitFeedback, isPending } = useSubmitStudentFeedbackMutation();

const goBack = () => router.push({ name: 'student.feedbacks' });

const handleSubmit = (answers: AnswerPayload[]) => {
  if (!placementId.value) return;
  submitFeedback(
    { school_feedback_id: feedbackId.value, internship_placement_id: placementId.value, answers },
    { onSuccess: goBack }
  );
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="feedback?.title || 'Isi Survei'"
      subtitle="Jawaban Anda membantu sekolah meningkatkan kualitas pelaksanaan PKL."
      backUrl="/dashboard/student/feedbacks"
      :icon="ClipboardCheck"
    />

    <div v-if="isLoading || !feedback" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <template v-else>
      <div v-if="feedback.is_submitted" class="flex items-center gap-3 rounded-md border border-teal-internity bg-white p-4 text-sm text-navy-internity">
        <CheckCircle2 class="w-5 h-5 text-teal-internity" />
        <span>Anda sudah mengisi survei ini. Jawaban ditampilkan hanya-baca.</span>
      </div>

      <QuestionAnswerForm
        :questions="feedback.questions"
        :submitted-answers="submittedAnswers"
        :is-pending="isPending"
        submit-label="Kirim Survei"
        @submit="handleSubmit"
        @cancel="goBack"
      />
    </template>
  </div>
</template>
