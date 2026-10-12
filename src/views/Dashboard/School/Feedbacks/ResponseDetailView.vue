<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Badge } from '@/components/ui/badge';
import { useFeedbackResponseDetailQuery } from '@/hooks/School/Feedbacks/feedback.queries';
import { ClipboardList, Loader2 } from 'lucide-vue-next';
import { FEEDBACK_TARGET_ROLE_LABELS } from '@/types/School/Feedbacks/feedback';

const route = useRoute();
const feedbackId = computed(() => Number(route.params.id));
const responseId = computed(() => Number(route.params.responseId));

const { data, isLoading, isError } = useFeedbackResponseDetailQuery(responseId);
const response = computed(() => data.value?.data);

// Respon harus milik survei pada URL; selain itu (atau saat 403/404) tampilkan pesan, bukan layar kosong
const isMismatch = computed(() => !!response.value && response.value.school_feedback_id !== feedbackId.value);

const formatDateTime = (value: string | null | undefined) =>
  value
    ? new Date(value).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '-';
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      title="Detail Respon Survei"
      subtitle="Jawaban lengkap dari satu responden."
      :back-url="`/dashboard/school/feedbacks/${feedbackId}`"
      :icon="ClipboardList"
    />

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <div v-else-if="isError || !response || isMismatch" class="p-12 text-center text-sm text-slate-500 bg-white rounded-md border shadow-sm">
      Respon tidak ditemukan atau tidak termasuk dalam survei ini.
    </div>

    <template v-else-if="response">
      <div class="bg-white rounded-md border shadow-sm p-6 space-y-4">
        <div class="flex items-center justify-between gap-4">
          <h3 class="text-lg font-bold text-navy-internity">{{ response.school_feedback?.title || '-' }}</h3>
          <Badge v-if="response.school_feedback" variant="outline">
            {{ FEEDBACK_TARGET_ROLE_LABELS[response.school_feedback.target_role] ?? response.school_feedback.target_role }}
          </Badge>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">Responden</p>
            <p class="text-sm">{{ response.responder?.full_name || '-' }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">Dikirim</p>
            <p class="text-sm">{{ formatDateTime(response.submitted_at) }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">Siswa Terkait</p>
            <p class="text-sm">{{ response.placement?.student?.full_name || '-' }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">Kelas</p>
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
        <h3 class="text-lg font-bold text-slate-800">Jawaban</h3>
        <div
          v-for="(answer, idx) in response.answers ?? []"
          :key="answer.id"
          class="bg-white rounded-md border shadow-sm p-5 space-y-2"
        >
          <p class="text-sm font-bold text-navy-internity">{{ idx + 1 }}. {{ answer.question_text || '-' }}</p>
          <p class="text-sm text-slate-700 rounded-md bg-slate-50 border border-slate-200 px-3 py-2 whitespace-pre-line">{{ answer.answer_text }}</p>
        </div>
        <div v-if="!response.answers || response.answers.length === 0" class="bg-white rounded-md border shadow-sm p-6 text-sm text-slate-500">
          Tidak ada jawaban.
        </div>
      </div>
    </template>
  </div>
</template>
