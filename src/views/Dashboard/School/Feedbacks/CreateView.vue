<script setup lang="ts">
import { useRouter } from 'vue-router';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import FeedbackForm from './_components/FeedbackForm.vue';
import { useCreateFeedbackMutation } from '@/hooks/School/Feedbacks/feedback.mutations';
import { ClipboardList } from 'lucide-vue-next';
import type { FeedbackPayload } from '@/types/School/Feedbacks/feedback';

const router = useRouter();
const { mutate: createFeedback, isPending } = useCreateFeedbackMutation();

const handleSubmit = (payload: FeedbackPayload) => {
  createFeedback(payload, {
    onSuccess: () => {
      router.push({ name: 'school.feedbacks' });
    },
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      title="Buat Survei"
      subtitle="Susun survei evaluasi beserta pertanyaannya untuk responden."
      backUrl="/dashboard/school/feedbacks"
      :icon="ClipboardList"
    />

    <FeedbackForm :is-pending="isPending" submit-label="Simpan Survei" @submit="handleSubmit" />
  </div>
</template>
