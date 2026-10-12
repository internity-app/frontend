<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import QuestionOptionsAnswer from '@/components/ui/question/QuestionOptionsAnswer.vue';
import QuestionScaleAnswer from '@/components/ui/question/QuestionScaleAnswer.vue';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useFillableFeedbackDetailQuery } from '@/hooks/School/Feedbacks/feedback.queries';
import { useSubmitFeedbackResponseMutation } from '@/hooks/School/Feedbacks/feedback.mutations';
import { usePlacementsQuery } from '@/hooks/School/Placements/placement.queries';
import { useAuthStore } from '@/stores/auth';
import { PenLine, Loader2, Save, X, CheckCircle2 } from 'lucide-vue-next';
import { FEEDBACK_QUESTION_TYPE_LABELS, FEEDBACK_SCALE_LABELS } from '@/types/School/Feedbacks/feedback';
import type { FeedbackQuestion } from '@/types/School/Feedbacks/feedback';
import type { PlacementFilters } from '@/types/School/Placements/placement';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const feedbackId = computed(() => Number(route.params.id));

const placementFilters = ref<PlacementFilters>({ status: 'Active', per_page: 100 });
const { data: placementsData, isLoading: isLoadingPlacements } = usePlacementsQuery(placementFilters);
// BE (FeedbackResponseService) hanya menerima penempatan yang dibimbing responden.
// ponytail: dicocokkan lewat NIP karena auth tidak membawa id pembimbing; upgrade bila UserResource mengirim school_supervisor_id.
const placementOptions = computed(() => {
  const all = placementsData.value?.data?.data ?? [];
  const nip = authStore.user?.profile?.nip;
  return nip ? all.filter((pl) => pl.school_supervisor?.employee_number === nip) : all;
});

// Placement terpilih dipakai backend (FeedbackResource) untuk menandai survei yang sudah dikirim
const selectedPlacementId = ref<number | undefined>(undefined);
const { data: feedbackData, isLoading: isLoadingFeedback } = useFillableFeedbackDetailQuery(feedbackId, selectedPlacementId);
const feedback = computed(() => feedbackData.value?.data);
const questions = computed<FeedbackQuestion[]>(() => feedback.value?.questions ?? []);
// Tanpa penempatan, BE mencocokkan respon apa pun milik user → status "sudah diisi" belum bermakna
const isSubmitted = computed(() => !!selectedPlacementId.value && !!feedback.value?.is_submitted);

const submittedAnswers = computed(() => {
  const map: Record<number, string> = {};
  for (const a of feedback.value?.submitted_response?.answers ?? []) {
    map[a.question_id] = a.answer_text;
  }
  return map;
});

// Kunci jawaban: `q<id>` agar aman sebagai nama field vee-validate
const answerKey = (id: number) => `q${id}`;

const schema = computed(() => {
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const q of questions.value) {
    shape[answerKey(q.id)] = q.is_required
      ? z.string({ required_error: 'Pertanyaan ini wajib diisi' }).trim().min(1, 'Pertanyaan ini wajib diisi')
      : z.string().optional();
  }
  return toTypedSchema(
    z.object({
      internship_placement_id: z.number({ required_error: 'Siswa/Penempatan wajib dipilih', invalid_type_error: 'Siswa/Penempatan wajib dipilih' }).int().min(1, 'Siswa/Penempatan wajib dipilih'),
      // BE: answers required|array → minimal satu jawaban terisi
      answers: z.object(shape).refine(
        (a) => Object.values(a).some((v) => typeof v === 'string' && v.trim() !== ''),
        { message: 'Isi minimal satu jawaban' },
      ),
    }),
  );
});

const { handleSubmit, setFieldValue, errors } = useForm({
  validationSchema: schema,
  initialValues: { answers: {} },
});

const { mutate: submitResponse, isPending } = useSubmitFeedbackResponseMutation();

const onSubmit = handleSubmit((values) => {
  const answers = questions.value
    .map((q) => ({ question_id: q.id, answer_text: String((values.answers as Record<string, string | undefined>)[answerKey(q.id)] ?? '').trim() }))
    .filter((a) => a.answer_text !== '');

  submitResponse(
    { school_feedback_id: feedbackId.value, internship_placement_id: values.internship_placement_id, answers },
    { onSuccess: () => router.push({ name: 'school.feedbacks.fill' }) },
  );
});

const handlePlacementChange = (val: unknown) => {
  const id = Number(val);
  selectedPlacementId.value = id;
  setFieldValue('internship_placement_id', id);
};

const setAnswer = (questionId: number, val: unknown) => {
  setFieldValue(`answers.${answerKey(questionId)}`, String(val));
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="feedback?.title || 'Isi Survei'"
      subtitle="Pilih siswa PKL binaan Anda lalu isi pertanyaan evaluasi berikut."
      backUrl="/dashboard/school/feedbacks/fill"
      :icon="PenLine"
    />

    <div v-if="isLoadingFeedback && !feedback" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <form v-else-if="feedback" @submit.prevent="onSubmit" class="space-y-6">
      <div class="bg-white rounded-md border shadow-sm p-6 space-y-4">
        <FormField v-slot="{ componentField }" name="internship_placement_id">
          <FormItem>
            <FormLabel>Siswa / Penempatan PKL</FormLabel>
            <Select
              :model-value="componentField.modelValue ? String(componentField.modelValue) : undefined"
              @update:model-value="handlePlacementChange"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue placeholder="Pilih Siswa (Penempatan)" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="pl in placementOptions" :key="pl.id" :value="String(pl.id)">
                  {{ pl.student?.full_name || '-' }} - {{ pl.company?.name || '-' }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>
        <p v-if="isLoadingPlacements" class="text-xs text-slate-500">Memuat daftar siswa...</p>
        <p v-else-if="placementOptions.length === 0" class="text-xs text-slate-500">Tidak ada siswa PKL aktif yang Anda bimbing.</p>
      </div>

      <div v-if="!selectedPlacementId" class="bg-white rounded-md border shadow-sm p-6 text-sm text-slate-500">
        Pilih siswa terlebih dahulu untuk menampilkan pertanyaan survei.
      </div>

      <template v-else>
      <div v-if="isSubmitted" class="flex items-center gap-3 rounded-md border border-teal-internity bg-white p-4 text-sm text-navy-internity">
        <CheckCircle2 class="w-5 h-5 text-teal-internity" />
        <span>Anda sudah mengisi survei ini untuk siswa yang dipilih. Jawaban ditampilkan hanya-baca.</span>
      </div>

      <div v-for="(q, idx) in questions" :key="q.id" class="bg-white rounded-md border shadow-sm p-5 space-y-3">
        <div class="flex items-start justify-between gap-3">
          <p class="text-sm font-bold text-navy-internity">
            {{ idx + 1 }}. {{ q.question }}
            <span v-if="q.is_required" class="text-red-600">*</span>
          </p>
          <Badge variant="outline">{{ FEEDBACK_QUESTION_TYPE_LABELS[q.question_type] ?? q.question_type }}</Badge>
        </div>

        <p
          v-if="isSubmitted"
          class="text-sm text-slate-700 rounded-md bg-slate-50 border border-slate-200 px-3 py-2 whitespace-pre-line"
        >
          {{ q.question_type === 'Scale' ? (FEEDBACK_SCALE_LABELS[submittedAnswers[q.id]] ?? submittedAnswers[q.id]) : submittedAnswers[q.id] }}
        </p>

        <FormField v-else v-slot="{ componentField }" :name="`answers.${answerKey(q.id)}`">
          <FormItem>
            <template v-if="q.question_type === 'Options'">
              <QuestionOptionsAnswer
                :model-value="componentField.modelValue ? String(componentField.modelValue) : undefined"
                :options="q.options ?? []"
                @update:model-value="(val) => setAnswer(q.id, val)"
              />
            </template>

            <template v-else-if="q.question_type === 'Scale'">
              <QuestionScaleAnswer
                :model-value="componentField.modelValue ? String(componentField.modelValue) : undefined"
                @update:model-value="(val) => setAnswer(q.id, val)"
              />
            </template>

            <template v-else>
              <FormControl>
                <Textarea v-bind="componentField" rows="4" placeholder="Tuliskan masukan dan evaluasi Anda..." />
              </FormControl>
            </template>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
      <p v-if="!isSubmitted && errors.answers" class="text-sm text-red-500">{{ errors.answers }}</p>
      </template>

      <div class="pt-2 flex justify-end gap-3">
        <Button type="button" variant="outline" @click="router.push({ name: 'school.feedbacks.fill' })">
          <X class="w-4 h-4 " />
          {{ isSubmitted ? 'Kembali' : 'Batal' }}
        </Button>
        <Button v-if="!isSubmitted" type="submit" variant="navy" :disabled="isPending || !selectedPlacementId">
          <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
          <Save v-else class="w-4 h-4 " />
          Kirim Survei
        </Button>
      </div>
    </form>
  </div>
</template>
