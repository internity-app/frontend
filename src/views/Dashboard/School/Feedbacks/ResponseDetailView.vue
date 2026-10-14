<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDateTime as formatDateTimeLocale } from '@/lib/date';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Badge } from '@/components/ui/badge';
import { useFeedbackResponseDetailQuery } from '@/hooks/School/Feedbacks/feedback.queries';
import { ClipboardList, Loader2 } from 'lucide-vue-next';

const { t, te } = useI18n();
const route = useRoute();

const targetRoleLabel = (role: string) => (te(`schoolFeedback.feedbacks.targetRole.${role}`) ? t(`schoolFeedback.feedbacks.targetRole.${role}`) : role);
const feedbackId = computed(() => Number(route.params.id));
const responseId = computed(() => Number(route.params.responseId));

const { data, isLoading, isError } = useFeedbackResponseDetailQuery(responseId);
const response = computed(() => data.value?.data);

const isMismatch = computed(() => !!response.value && response.value.school_feedback_id !== feedbackId.value);

const formatDateTime = (value: string | null | undefined) => formatDateTimeLocale(value) || '-';
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolFeedback.feedbacks.response.title')"
      :subtitle="t('schoolFeedback.feedbacks.response.subtitle')"
      :back-url="`/dashboard/school/feedbacks/${feedbackId}`"
      :icon="ClipboardList"
    />

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <div v-else-if="isError || !response || isMismatch" class="p-12 text-center text-sm text-slate-500 bg-white rounded-md border shadow-sm">
      {{ t('schoolFeedback.feedbacks.response.notFound') }}
    </div>

    <template v-else-if="response">
      <div class="bg-white rounded-md border shadow-sm p-6 space-y-4">
        <div class="flex items-center justify-between gap-4">
          <h3 class="text-lg font-bold text-navy-internity">{{ response.school_feedback?.title || '-' }}</h3>
          <Badge v-if="response.school_feedback" variant="outline">
            {{ targetRoleLabel(response.school_feedback.target_role) }}
          </Badge>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('schoolFeedback.feedbacks.response.responder') }}</p>
            <p class="text-sm">{{ response.responder?.full_name || '-' }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('schoolFeedback.feedbacks.response.submitted') }}</p>
            <p class="text-sm">{{ formatDateTime(response.submitted_at) }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('schoolFeedback.feedbacks.response.student') }}</p>
            <p class="text-sm">{{ response.placement?.student?.full_name || '-' }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('schoolFeedback.feedbacks.response.class') }}</p>
            <p class="text-sm">
              {{ response.placement?.student?.class?.name || '-' }}
              <span v-if="response.placement?.student?.class?.major" class="text-xs text-slate-500">
                ({{ response.placement.student.class.major.code }})
              </span>
            </p>
          </div>
        </div>
      </div>

      <div class="space-y-4">
        <h3 class="text-lg font-bold text-slate-800">{{ t('schoolFeedback.feedbacks.response.answersTitle') }}</h3>
        <div
          v-for="(answer, idx) in response.answers ?? []"
          :key="answer.id"
          class="bg-white rounded-md border shadow-sm p-5 space-y-2"
        >
          <p class="text-sm font-bold text-navy-internity">{{ idx + 1 }}. {{ answer.question_text || '-' }}</p>
          <p class="text-sm text-slate-700 rounded-md bg-slate-50 border border-slate-200 px-3 py-2 whitespace-pre-line">{{ answer.answer_text }}</p>
        </div>
        <div v-if="!response.answers || response.answers.length === 0" class="bg-white rounded-md border shadow-sm p-6 text-sm text-slate-500">
          {{ t('schoolFeedback.feedbacks.response.noAnswers') }}
        </div>
      </div>
    </template>
  </div>
</template>
