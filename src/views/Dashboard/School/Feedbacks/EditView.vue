<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import FeedbackForm from './_components/FeedbackForm.vue';
import { useFeedbackDetailQuery } from '@/hooks/School/Feedbacks/feedback.queries';
import { useUpdateFeedbackMutation } from '@/hooks/School/Feedbacks/feedback.mutations';
import { ClipboardList, Loader2, AlertCircle } from '@lucide/vue';
import { Button } from '@/components/ui/button';
import type { FeedbackPayload } from '@/types/School/Feedbacks/feedback';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const feedbackId = computed(() => Number(route.params.id));

const { data: detailData, isLoading, isError } = useFeedbackDetailQuery(feedbackId);
const { mutate: updateFeedback, isPending } = useUpdateFeedbackMutation();

const handleSubmit = (payload: FeedbackPayload) => {
  updateFeedback({ id: feedbackId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'school.feedbacks' });
    },
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolFeedback.feedbacks.edit.title')"
      :subtitle="t('schoolFeedback.feedbacks.edit.subtitle')"
      backUrl="/dashboard/school/feedbacks"
      :icon="ClipboardList"
    />

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <FeedbackForm
      v-else-if="detailData?.data"
      :initial="detailData.data"
      :is-pending="isPending"
      :submit-label="t('schoolFeedback.feedbacks.edit.submit')"
      omit-unchanged-questions
      @submit="handleSubmit"
    />

    <div v-else-if="isError || !detailData?.data" class="flex flex-col items-center gap-3 p-12 bg-white rounded-md border shadow-sm text-center">
      <AlertCircle class="w-8 h-8 text-destructive" />
      <p class="text-sm text-slate-600">{{ t('schoolFeedback.feedbacks.edit.loadError') }}</p>
      <Button variant="outline" @click="router.push({ name: 'school.feedbacks' })">{{ t('schoolFeedback.common.backToList') }}</Button>
    </div>
  </div>
</template>
