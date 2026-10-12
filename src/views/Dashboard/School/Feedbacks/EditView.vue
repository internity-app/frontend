<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import FeedbackForm from './_components/FeedbackForm.vue';
import { useFeedbackDetailQuery } from '@/hooks/School/Feedbacks/feedback.queries';
import { useUpdateFeedbackMutation } from '@/hooks/School/Feedbacks/feedback.mutations';
import { ClipboardList, Loader2, AlertCircle } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import type { FeedbackPayload } from '@/types/School/Feedbacks/feedback';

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
      title="Edit Survei"
      subtitle="Perbarui informasi dan pertanyaan survei. Pertanyaan tidak dapat diubah jika survei sudah memiliki respon."
      backUrl="/dashboard/school/feedbacks"
      :icon="ClipboardList"
    />

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <FeedbackForm
      v-else-if="detailData?.data"
      :initial="detailData.data"
      :is-pending="isPending"
      submit-label="Simpan Perubahan"
      omit-unchanged-questions
      @submit="handleSubmit"
    />

    <div v-else-if="isError || !detailData?.data" class="flex flex-col items-center gap-3 p-12 bg-white rounded-md border shadow-sm text-center">
      <AlertCircle class="w-8 h-8 text-red-500" />
      <p class="text-sm text-slate-600">Survei gagal dimuat atau tidak ditemukan.</p>
      <Button variant="outline" @click="router.push({ name: 'school.feedbacks' })">Kembali ke Daftar</Button>
    </div>
  </div>
</template>
