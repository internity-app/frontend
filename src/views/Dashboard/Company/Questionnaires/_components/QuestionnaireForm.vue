<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useForm, useFieldArray } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { useAuthStore } from '@/stores/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import QuestionTypePicker from '@/components/ui/question/QuestionTypePicker.vue';
import QuestionOptionsEditor from '@/components/ui/question/QuestionOptionsEditor.vue';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from '@/components/ui/form';
import { useCompanyOptionsQuery } from '@/hooks/Company/Branches/branch.queries';
import { Loader2, Save, X, Plus, Trash2 } from 'lucide-vue-next';
import {
  type Questionnaire,
  type QuestionnairePayload,
  type QuestionnaireQuestionPayload,
  type QuestionnaireQuestionType,
} from '@/types/Company/Questionnaires/questionnaire';

const props = defineProps<{
  initial?: Questionnaire | null;
  isPending: boolean;
  submitLabel: string;
  // Backend menolak perubahan pertanyaan bila kuesioner sudah memiliki respon (QuestionnaireService::updateQuestionnaire),
  // sehingga pada mode edit pertanyaan hanya dikirim jika benar-benar berubah.
  omitUnchangedQuestions?: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: QuestionnairePayload): void;
}>();

const router = useRouter();
const authStore = useAuthStore();

const isEdit = computed(() => !!props.initial);
// StoreQuestionnaireRequest: company_id wajib kecuali akun perusahaan (backend mengambilnya dari akun)
const needsCompanyField = computed(() => !isEdit.value && !authStore.isCompanyUser);
const canListCompanies = computed(() => needsCompanyField.value && authStore.hasPermission('companies:read'));
const { data: companiesData } = useCompanyOptionsQuery(canListCompanies);
const companyOptions = computed(() => companiesData.value?.data?.data ?? []);

interface QuestionFormValue {
  question_text: string;
  type: QuestionnaireQuestionType;
  options: string[];
  is_required: boolean;
}

const cleanOptions = (options: string[]) => options.map((o) => o.trim()).filter((o) => o !== '');

const questionSchema = z
  .object({
    question_text: z.string({ required_error: 'Teks pertanyaan wajib diisi' }).trim().min(1, 'Teks pertanyaan wajib diisi'),
    type: z.enum(['Essay', 'Options', 'Scale'], { required_error: 'Tipe wajib dipilih', invalid_type_error: 'Tipe tidak valid' }),
    // Hanya dipakai untuk tipe Options
    options: z.array(z.string()),
    is_required: z.boolean(),
  })
  .superRefine((q, ctx) => {
    if (q.type === 'Options') {
      const options = cleanOptions(q.options);
      if (options.length < 2) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['options'], message: 'Isi minimal 2 opsi jawaban' });
      } else if (new Set(options.map((o) => o.toLowerCase())).size !== options.length) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['options'], message: 'Opsi jawaban tidak boleh sama' });
      }
    }
  });

// Mengikuti StoreQuestionnaireRequest / UpdateQuestionnaireRequest: pertanyaan opsional di backend
const schema = toTypedSchema(
  z
    .object({
      company_id: z.number().nullable().optional(),
      title: z.string({ required_error: 'Judul wajib diisi' }).trim().min(1, 'Judul wajib diisi').max(200, 'Judul maksimal 200 karakter'),
      is_active: z.boolean(),
      questions: z.array(questionSchema),
    })
    .superRefine((data, ctx) => {
      if (needsCompanyField.value && !data.company_id) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['company_id'], message: 'Perusahaan wajib dipilih' });
      }
    }),
);

const emptyQuestion = (): QuestionFormValue => ({
  question_text: '',
  type: 'Essay',
  options: [],
  is_required: true,
});

const { handleSubmit, setFieldValue, resetForm, values } = useForm({
  validationSchema: schema,
  initialValues: {
    company_id: null as number | null,
    title: '',
    is_active: true,
    questions: [emptyQuestion()],
  },
});

const { fields, push, remove } = useFieldArray<QuestionFormValue>('questions');

const toFormQuestions = (questionnaire: Questionnaire): QuestionFormValue[] =>
  (questionnaire.questions ?? []).map((q) => ({
    question_text: q.question,
    type: q.question_type,
    options: q.options ?? [],
    is_required: q.is_required,
  }));

const toQuestionPayload = (q: QuestionFormValue): QuestionnaireQuestionPayload => ({
  question_text: q.question_text.trim(),
  type: q.type,
  options: q.type === 'Options' ? cleanOptions(q.options) : null,
  is_required: q.is_required,
});

watch(
  () => props.initial,
  (questionnaire) => {
    if (!questionnaire) return;
    const questions = toFormQuestions(questionnaire);
    resetForm({
      values: {
        company_id: questionnaire.company_id,
        title: questionnaire.title,
        is_active: questionnaire.is_active,
        questions: questions.length ? questions : [emptyQuestion()],
      },
    });
  },
  { immediate: true },
);

const onSubmit = handleSubmit((formValues) => {
  const questions = formValues.questions.map(toQuestionPayload);
  const payload: QuestionnairePayload = {
    title: formValues.title.trim(),
    is_active: formValues.is_active,
  };

  if (needsCompanyField.value && formValues.company_id) {
    payload.company_id = formValues.company_id;
  }

  const initialQuestions = props.initial ? toFormQuestions(props.initial).map(toQuestionPayload) : null;
  const unchanged = initialQuestions !== null && JSON.stringify(initialQuestions) === JSON.stringify(questions);
  if (questions.length > 0 && !(props.omitUnchangedQuestions && unchanged)) {
    payload.questions = questions;
  } else if (questions.length === 0 && initialQuestions !== null && initialQuestions.length > 0) {
    // Pertanyaan dikosongkan saat edit: kirim [] agar backend benar-benar menghapusnya (tanpa ini dianggap tidak diubah)
    payload.questions = [];
  }

  emit('submit', payload);
});

const handleTypeChange = (index: number, value: unknown) => {
  // Path dinamis array tidak dapat dipetakan tipe vee-validate secara statis
  setFieldValue(`questions[${index}].type` as never, String(value) as QuestionnaireQuestionType as never);
};

const handleRequiredChange = (index: number, value: unknown) => {
  setFieldValue(`questions[${index}].is_required` as never, (value === 'required') as never);
};

const toStr = (value: number | null | undefined) => (value ? String(value) : undefined);
</script>

<template>
  <form class="space-y-6" @submit.prevent="onSubmit">
    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <h3 class="text-lg font-bold text-navy-internity">Informasi Kuesioner</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-if="needsCompanyField" name="company_id">
          <FormItem class="md:col-span-2">
            <FormLabel>Perusahaan</FormLabel>
            <Select
              v-if="companyOptions.length > 0"
              :model-value="toStr(values.company_id)"
              @update:model-value="(val) => setFieldValue('company_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue placeholder="Pilih Perusahaan" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="company in companyOptions" :key="company.id" :value="String(company.id)">
                  {{ company.name }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormControl v-else>
              <Input
                type="number"
                min="1"
                placeholder="ID perusahaan"
                class="w-full"
                :model-value="values.company_id ?? ''"
                @update:model-value="(val) => setFieldValue('company_id', val === '' ? null : Number(val))"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="title">
          <FormItem class="md:col-span-2">
            <FormLabel>Judul Kuesioner</FormLabel>
            <FormControl>
              <Input v-bind="componentField" class="w-full" placeholder="Contoh: Kuesioner Kepuasan Siswa PKL" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="is_active">
          <FormItem>
            <FormLabel>Status</FormLabel>
            <Select
              :model-value="values.is_active === false ? 'inactive' : 'active'"
              @update:model-value="(val) => setFieldValue('is_active', val === 'active')"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue placeholder="Pilih status" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="active">Aktif</SelectItem>
                <SelectItem value="inactive">Nonaktif</SelectItem>
              </SelectContent>
            </Select>
            <FormDescription>Hanya kuesioner aktif yang dapat diisi oleh siswa.</FormDescription>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <div class="flex items-center justify-between gap-4">
        <h3 class="text-lg font-bold text-navy-internity">Daftar Pertanyaan (Opsional)</h3>
        <Button type="button" variant="outline" @click="push(emptyQuestion())">
          <Plus class="w-4 h-4 mr-2" /> Tambah Pertanyaan
        </Button>
      </div>

      <p v-if="fields.length === 0" class="text-sm text-slate-500 text-center py-4 border rounded-md">
        Belum ada pertanyaan. Pertanyaan dapat ditambahkan sekarang atau nanti.
      </p>

      <div
        v-for="(field, index) in fields"
        :key="field.key"
        class="rounded-md border border-slate-200 p-4 space-y-4"
      >
        <div class="flex items-center justify-between gap-4">
          <p class="text-sm font-bold text-slate-700">Pertanyaan {{ index + 1 }}</p>
          <Button type="button" variant="destructive" size="icon" title="Hapus pertanyaan" @click="remove(index)">
            <Trash2 class="w-4 h-4" />
          </Button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField v-slot="{ componentField }" :name="`questions[${index}].question_text`">
            <FormItem class="md:col-span-2">
              <FormLabel>Teks Pertanyaan</FormLabel>
              <FormControl>
                <Input v-bind="componentField" class="w-full" placeholder="Tuliskan pertanyaan..." />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField :name="`questions[${index}].type`">
            <FormItem class="md:col-span-2">
              <FormLabel>Tipe Jawaban</FormLabel>
              <QuestionTypePicker
                :model-value="fields[index]?.value.type"
                @update:model-value="(val) => handleTypeChange(index, val)"
              />
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ componentField }" :name="`questions[${index}].is_required`">
            <FormItem>
              <FormLabel>Kewajiban</FormLabel>
              <Select
                :model-value="componentField.modelValue === false ? 'optional' : 'required'"
                @update:model-value="(val) => handleRequiredChange(index, val)"
              >
                <FormControl>
                  <SelectTrigger class="w-full"><SelectValue placeholder="Pilih kewajiban" /></SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="required">Wajib diisi</SelectItem>
                  <SelectItem value="optional">Opsional</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField
            v-if="fields[index]?.value.type === 'Options'"
            v-slot="{ componentField }"
            :name="`questions[${index}].options`"
          >
            <FormItem class="md:col-span-2">
              <FormLabel>Opsi Jawaban</FormLabel>
              <QuestionOptionsEditor v-bind="componentField" />
              <FormDescription>Minimal 2 opsi. Responden memilih salah satu.</FormDescription>
              <FormMessage />
            </FormItem>
          </FormField>

          <p v-else-if="fields[index]?.value.type === 'Scale'" class="md:col-span-2 text-xs text-slate-500">
            Responden menjawab dengan skala 1 (Sangat Kurang) sampai 5 (Sangat Baik).
          </p>
          <p v-else class="md:col-span-2 text-xs text-slate-500">
            Responden menuliskan jawaban dengan teks bebas.
          </p>
        </div>
      </div>
    </div>

    <div class="pt-2 flex justify-end gap-3">
      <Button type="button" variant="outline" @click="router.push({ name: 'company.questionnaires' })">
        <X class="w-4 h-4 mr-2" />
        Batal
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
        <Save v-else class="w-4 h-4 mr-2" />
        {{ submitLabel }}
      </Button>
    </div>
  </form>
</template>
