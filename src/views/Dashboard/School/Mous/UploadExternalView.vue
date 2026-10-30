<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import GenerateMouNumberButton from './_components/GenerateMouNumberButton.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { DateInput } from '@/components/ui/date-input';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useSearchCompanyDirectoryQuery } from '@/hooks/School/Companies/company.queries';
import { useAuthStore } from '@/stores/auth';
import { useUploadExternalMouMutation } from '@/hooks/School/Mous/mou.mutations';
import { FileSignature, Loader2, UploadCloud, X } from 'lucide-vue-next';

/** Mengikuti UploadExternalMouRequest di backend: mimes:pdf, max:20480 (KB). */
const MAX_FILE_SIZE = 20480 * 1024;

const { t } = useI18n();
const router = useRouter();

const schema = computed(() => toTypedSchema(z.object({
  company_id: z.number({ required_error: t('schoolMous.validation.companyRequired'), invalid_type_error: t('schoolMous.validation.companyRequired') }),
  mou_number: z.string({ required_error: t('schoolMous.validation.mouNumberRequired') }).trim().min(1, t('schoolMous.validation.mouNumberRequired')).max(100, t('schoolMous.validation.mouNumberMax')),
  title: z.string({ required_error: t('schoolMous.validation.titleRequired') }).trim().min(1, t('schoolMous.validation.titleRequired')).max(255, t('schoolMous.validation.titleMax')),
  starts_at: z.string({ required_error: t('schoolMous.validation.startsAtRequired') }).min(1, t('schoolMous.validation.startsAtRequired')),
  ends_at: z.string({ required_error: t('schoolMous.validation.endsAtRequired') }).min(1, t('schoolMous.validation.endsAtRequired')),
  mou_file: z.custom<File>((value) => value instanceof File, t('schoolMous.validation.fileRequired'))
    .refine((file) => /\.pdf$/i.test(file.name), t('schoolMous.validation.fileInvalidFormat'))
    .refine((file) => file.size <= MAX_FILE_SIZE, t('schoolMous.validation.fileTooLarge')),
  notes: z.string().max(1000, t('schoolMous.validation.notesMax')),
}).refine((data) => !data.starts_at || !data.ends_at || data.ends_at > data.starts_at, {
  message: t('schoolMous.validation.endsAtAfterStart'),
  path: ['ends_at'],
})));

const { handleSubmit, values, setFieldValue } = useForm({
  validationSchema: schema,
  initialValues: { mou_number: '', title: '', starts_at: '', ends_at: '', notes: '' },
});

const companySearch = ref('');
const { data: companiesData, isFetching: isFetchingCompanies } = useAuthStore().hasPermission('companies:read')
  ? useSearchCompanyDirectoryQuery(companySearch, 10, 0)
  : { data: ref(undefined), isFetching: ref(false) };
const companyOptions = computed(() => (companiesData.value?.data ?? []).map((c) => ({ value: c.id, label: c.name })));

const { mutate: uploadExternal, isPending } = useUploadExternalMouMutation();

const onFilePicked = (event: Event) => {
  const target = event.target as HTMLInputElement;
  setFieldValue('mou_file', target.files?.[0] as File);
};

const onSubmit = handleSubmit((formValues) => {
  uploadExternal({
    company_id: formValues.company_id,
    mou_number: formValues.mou_number,
    title: formValues.title,
    starts_at: formValues.starts_at,
    ends_at: formValues.ends_at,
    mou_file: formValues.mou_file,
    notes: formValues.notes.trim() || null,
  }, {
    onSuccess: () => router.push({ name: 'school.mous' })
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolMous.external.title')"
      :subtitle="t('schoolMous.external.subtitle')"
      backUrl="/dashboard/school/mous"
      :icon="FileSignature"
    />

    <form @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField name="company_id">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('schoolMous.form.company') }}</FormLabel>
            <FormControl>
              <AsyncSelect
                v-model:search="companySearch"
                :model-value="values.company_id ?? null"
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
              <GenerateMouNumberButton @generated="(number) => setFieldValue('mou_number', number)" />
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
            <FormLabel>{{ t('schoolMous.external.expiresAt') }}</FormLabel>
            <FormControl>
              <DateInput class="w-full" :min="values.starts_at || undefined" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="mou_file">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('schoolMous.external.file') }}</FormLabel>
            <FormControl>
              <Input type="file" accept=".pdf" @change="onFilePicked" />
            </FormControl>
            <p class="text-xs text-slate-500">{{ t('schoolMous.external.fileHint') }}</p>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="notes">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('schoolMous.external.notes') }}</FormLabel>
            <FormControl>
              <Textarea :placeholder="t('schoolMous.external.notesPlaceholder')" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <div class="pt-4 flex justify-end gap-3">
        <Button type="button" variant="outline" @click="router.push({ name: 'school.mous' })">
          <X class="w-4 h-4" />
          {{ t('common.actions.cancel') }}
        </Button>
        <Button type="submit" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
          <UploadCloud v-else class="w-4 h-4" />
          {{ t('schoolMous.external.submit') }}
        </Button>
      </div>
    </form>
  </div>
</template>
