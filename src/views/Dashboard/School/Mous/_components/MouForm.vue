<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import * as z from 'zod';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import GenerateMouNumberButton from './GenerateMouNumberButton.vue';
import FileAttachmentPicker from '@/components/ui/FileAttachmentPicker.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DateInput } from '@/components/ui/date-input';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useSearchCompanyDirectoryQuery } from '@/hooks/School/Companies/company.queries';
import { useAuthStore } from '@/stores/auth';
import { Loader2, Save, Send, X } from '@lucide/vue';
import type { Mou, MouPayload, MouSaveIntent } from '@/types/School/Mous/mou';

/** Mengikuti StoreMouDraftRequest di backend: mimes:pdf, max:20480 (KB). */
const MAX_FILE_SIZE = 20480 * 1024;

const props = defineProps<{
  mou?: Mou;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: MouPayload, intent: MouSaveIntent): void;
}>();

const { t } = useI18n();
const router = useRouter();

const schema = computed(() => z.object({
  company_id: z.number({ required_error: t('schoolMous.validation.companyRequired'), invalid_type_error: t('schoolMous.validation.companyRequired') }),
  mou_number: z.string({ required_error: t('schoolMous.validation.mouNumberRequired') }).trim().min(1, t('schoolMous.validation.mouNumberRequired')).max(100, t('schoolMous.validation.mouNumberMax')),
  title: z.string({ required_error: t('schoolMous.validation.titleRequired') }).trim().min(1, t('schoolMous.validation.titleRequired')).max(255, t('schoolMous.validation.titleMax')),
  starts_at: z.string({ required_error: t('schoolMous.validation.startsAtRequired') }).min(1, t('schoolMous.validation.startsAtRequired')),
  ends_at: z.string({ required_error: t('schoolMous.validation.endsAtRequired') }).min(1, t('schoolMous.validation.endsAtRequired')),
  mou_file: z.custom<File | undefined>((value) => value === undefined || value instanceof File)
    .refine((file) => !file || /\.pdf$/i.test(file.name), t('schoolMous.validation.fileInvalidFormat'))
    .refine((file) => !file || file.size <= MAX_FILE_SIZE, t('schoolMous.validation.fileTooLarge')),
}).refine((data) => !data.starts_at || !data.ends_at || data.ends_at > data.starts_at, {
  message: t('schoolMous.validation.endsAtAfterStart'),
  path: ['ends_at'],
}));

const { handleSubmit, values, setFieldValue, setFieldError } = useForm({
  validationSchema: schema,
  initialValues: {
    company_id: props.mou?.company_id,
    mou_number: props.mou?.mou_number ?? '',
    title: props.mou?.title ?? '',
    starts_at: props.mou?.starts_at ?? '',
    ends_at: props.mou?.ends_at ?? '',
  },
});

const companySearch = ref('');
const authStore = useAuthStore();
const { data: companiesData, isFetching: isFetchingCompanies } = authStore.hasPermission('companies:read')
  ? useSearchCompanyDirectoryQuery(companySearch, 10, 0)
  : { data: ref(undefined), isFetching: ref(false) };
const companyOptions = computed(() => (companiesData.value?.data ?? []).map((c) => ({ value: c.id, label: c.name })));

const onFilePicked = (files: File[]) => {
  setFieldValue('mou_file', files[0]);
};

const intent = ref<MouSaveIntent>('draft');

const onSubmit = handleSubmit((formValues) => {
  if (intent.value === 'submit' && !formValues.mou_file && !props.mou?.pdf_file) {
    setFieldError('mou_file', t('schoolMous.validation.fileRequiredToSubmit'));
    return;
  }
  emit('submit', {
    company_id: formValues.company_id,
    mou_number: formValues.mou_number,
    title: formValues.title,
    starts_at: formValues.starts_at,
    ends_at: formValues.ends_at,
    mou_file: formValues.mou_file,
  }, intent.value);
});

const submitAs = (value: MouSaveIntent) => {
  intent.value = value;
  onSubmit();
};
</script>

<template>
  <form @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <FormField name="company_id">
        <FormItem class="md:col-span-2">
          <FormLabel>{{ t('schoolMous.form.company') }}</FormLabel>
          <FormControl>
            <AsyncSelect
              v-model:search="companySearch"
              :model-value="values.company_id ?? null"
              :selected-label="mou?.company?.name"
              :options="companyOptions"
              :loading="isFetchingCompanies"
              :placeholder="t('schoolMous.form.companyPlaceholder')"
              @update:model-value="(val) => setFieldValue('company_id', Number(val))"
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField v-slot="{ componentField }" name="mou_number">
        <FormItem>
          <FormLabel>{{ t('schoolMous.form.mouNumber') }}</FormLabel>
          <div class="flex gap-2">
            <FormControl>
              <Input :placeholder="t('schoolMous.form.mouNumberPlaceholder')" v-bind="componentField" />
            </FormControl>
            <GenerateMouNumberButton v-if="!mou" @generated="(number) => setFieldValue('mou_number', number)" />
          </div>
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField v-slot="{ componentField }" name="title">
        <FormItem>
          <FormLabel>{{ t('schoolMous.form.title') }}</FormLabel>
          <FormControl>
            <Input :placeholder="t('schoolMous.form.titlePlaceholder')" v-bind="componentField" />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField v-slot="{ componentField }" name="starts_at">
        <FormItem>
          <FormLabel>{{ t('schoolMous.form.startsAt') }}</FormLabel>
          <FormControl>
            <DateInput class="w-full" v-bind="componentField" />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField v-slot="{ componentField }" name="ends_at">
        <FormItem>
          <FormLabel>{{ t('schoolMous.form.endsAt') }}</FormLabel>
          <FormControl>
            <DateInput class="w-full" :min="values.starts_at || undefined" v-bind="componentField" />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField name="mou_file">
        <FormItem class="md:col-span-2">
          <FormLabel>{{ t('schoolMous.form.file') }}</FormLabel>
          <FileAttachmentPicker
            :model-value="values.mou_file ? [values.mou_file] : []"
            accept=".pdf"
            :hint="t('schoolMous.form.fileHint')"
            :max-files="1"
            :disabled="isPending"
            @update:model-value="onFilePicked"
          />
          <FormMessage />
        </FormItem>
      </FormField>
    </div>

    <div class="pt-4 flex justify-end gap-3">
      <Button type="button" variant="outline" @click="router.push({ name: 'school.mous' })">
        <X class="w-4 h-4" />
        {{ t('common.actions.cancel') }}
      </Button>
      <Button type="button" variant="outline" :disabled="isPending" @click="submitAs('draft')">
        <Save class="w-4 h-4" />
        {{ t('schoolMous.form.saveDraft') }}
      </Button>
      <Button type="button" variant="navy" :disabled="isPending" @click="submitAs('submit')">
        <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
        <Send v-else class="w-4 h-4" />
        {{ t('schoolMous.form.submitMou') }}
      </Button>
    </div>
  </form>
</template>
