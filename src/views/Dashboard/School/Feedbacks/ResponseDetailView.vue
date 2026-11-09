<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDateTime as formatDateTimeLocale } from '@/lib/date';
import { Badge } from '@/components/ui/badge';
import {
  DetailCallout,
  DetailEmptyState,
  DetailHero,
  DetailLoading,
  DetailMetaItem,
  DetailPage,
  DetailSection,
  DetailTopBar,
} from '@/components/ui/detail';
import { useFeedbackResponseDetailQuery } from '@/hooks/School/Feedbacks/feedback.queries';
import { CalendarClock, ClipboardList, GraduationCap, MessageSquareText, School, UserRound } from '@lucide/vue';

const { t, te } = useI18n();
const route = useRoute();

const targetRoleLabel = (role: string) => (te(`schoolFeedback.feedbacks.targetRole.${role}`) ? t(`schoolFeedback.feedbacks.targetRole.${role}`) : role);
const feedbackId = computed(() => Number(route.params.id));
const responseId = computed(() => Number(route.params.responseId));

const { data, isLoading, isError } = useFeedbackResponseDetailQuery(responseId);
const response = computed(() => data.value?.data);

const isMismatch = computed(() => !!response.value && response.value.school_feedback_id !== feedbackId.value);

const formatDateTime = (value: string | null | undefined) => formatDateTimeLocale(value) || '-';

const classText = computed(() => {
  const studentClass = response.value?.placement?.student?.class;
  if (!studentClass) return null;
  return studentClass.major ? `${studentClass.name} (${studentClass.major.code})` : studentClass.name;
});
</script>

<template>
  <DetailPage>
    <DetailTopBar
      :title="t('schoolFeedback.feedbacks.response.title')"
      :subtitle="t('schoolFeedback.feedbacks.response.subtitle')"
      :back-url="`/dashboard/school/feedbacks/${feedbackId}`"
      :icon="ClipboardList"
    />

    <DetailLoading v-if="isLoading" :sections="1" />

    <DetailEmptyState
      v-else-if="isError || !response || isMismatch"
      :icon="MessageSquareText"
      :title="t('schoolFeedback.feedbacks.response.notFoundTitle')"
      :description="t('schoolFeedback.feedbacks.response.notFound')"
    />

    <template v-else-if="response">
      <DetailHero :title="response.school_feedback?.title || '-'" :icon="ClipboardList">
        <template v-if="response.school_feedback" #badges>
          <Badge variant="tealSoft">{{ targetRoleLabel(response.school_feedback.target_role) }}</Badge>
        </template>
        <template #meta>
          <DetailMetaItem :label="t('schoolFeedback.feedbacks.response.responder')" :value="response.responder?.full_name" :icon="UserRound" />
          <DetailMetaItem :label="t('schoolFeedback.feedbacks.response.submitted')" :value="formatDateTime(response.submitted_at)" :icon="CalendarClock" />
          <DetailMetaItem :label="t('schoolFeedback.feedbacks.response.student')" :value="response.placement?.student?.full_name" :icon="GraduationCap" />
          <DetailMetaItem :label="t('schoolFeedback.feedbacks.response.class')" :value="classText" :icon="School" />
        </template>
      </DetailHero>

      <DetailSection
        :title="t('schoolFeedback.feedbacks.response.answersTitle')"
        :description="t('schoolFeedback.feedbacks.response.answersDescription')"
        :icon="MessageSquareText"
      >
        <div v-if="response.answers && response.answers.length > 0" class="space-y-4">
          <DetailCallout
            v-for="(answer, idx) in response.answers"
            :key="answer.id"
            :title="`${idx + 1}. ${answer.question_text || '-'}`"
            :icon="MessageSquareText"
          >
            {{ answer.answer_text }}
          </DetailCallout>
        </div>
        <p v-else class="text-sm text-slate-500">{{ t('schoolFeedback.feedbacks.response.noAnswers') }}</p>
      </DetailSection>
    </template>
  </DetailPage>
</template>
