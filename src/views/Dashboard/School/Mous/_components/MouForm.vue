<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import GenerateMouNumberButton from './GenerateMouNumberButton.vue';
import FileAttachmentPicker from '@/components/shared/FileAttachmentPicker.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DateInput } from '@/components/ui/date-input';
import { useSearchCompanyDirectoryQuery } from '@/hooks/School/Companies/company.queries';
import { useAuthStore } from '@/lib/stores/auth';
import { Loader2, Save, Send, X } from '@lucide/vue';
import type { Mou, MouPayload, MouSubmitAction } from '@/types/School/Mous/mou';

const MAX_FILE_SIZE = 20480 * 1024;

const props = defineProps<{
  mou?: Mou;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: MouPayload, action: MouSubmitAction): void;
}>();

const { t } = useI18n();
const router = useRouter();
const currentAction = shallowRef<MouSubmitAction>('draft');

const schema = computed(() => z.object({
  company_id: z.number({ error: t('schoolMous.validation.companyRequired') }),
  mou_number: z.string({ error: t('schoolMous.validation.mouNumberRequired') }).trim().min(1, t('schoolMous.validation.mouNumberRequired')).max(100, t('schoolMous.validation.mouNumberMax')),
  title: z.string({ error: t('schoolMous.validation.titleRequired') }).trim().min(1, t('schoolMous.validation.titleRequired')).max(255, t('schoolMous.validation.titleMax')),
  starts_at: z.string({ error: t('schoolMous.validation.startsAtRequired') }).min(1, t('schoolMous.validation.startsAtRequired')),
  ends_at: z.string({ error: t('schoolMous.validation.endsAtRequired') }).min(1, t('schoolMous.validation.endsAtRequired')),
  mou_file: z
    .instanceof(File)
    .refine((file) => /\.pdf$/i.test(file.name), t('schoolMous.validation.fileInvalidFormat'))
    .refine((file) => file.size <= MAX_FILE_SIZE, t('schoolMous.validation.fileTooLarge'))
    .optional(),
}).refine((data) => !data.starts_at || !data.ends_at || data.ends_at > data.starts_at, {
  message: t('schoolMous.validation.endsAtAfterStart'),
  path: ['ends_at'],
}));

const { handleSubmit, values } = useZodForm({
  schema,
  initialValues: {
    company_id: props.mou?.company_id,
    mou_number: props.mou?.mou_number ?? '',
    title: props.mou?.title ?? '',
    starts_at: props.mou?.starts_at ?? '',
    ends_at: props.mou?.ends_at ?? '',
    mou_file: undefined,
  },
});

const companySearch = ref('');
const authStore = useAuthStore();
const { data: companiesData, isFetching: isFetchingCompanies } = authStore.hasPermission('companies:read')
  ? useSearchCompanyDirectoryQuery(companySearch, 10, 0)
  : { data: ref(undefined), isFetching: ref(false) };
const companyOptions = computed(() => (companiesData.value?.data ?? []).map((c) => ({ value: c.id, label: c.name })));

const onFilePicked = (files: File[]) => {
  values.mou_file = files[0];
};

const runSubmit = handleSubmit((formValues) => {
  emit('submit', {
    company_id: formValues.company_id,
    mou_number: formValues.mou_number,
    title: formValues.title,
    starts_at: formValues.starts_at,
    ends_at: formValues.ends_at,
    mou_file: formValues.mou_file,
  }, currentAction.value);
});

const onSubmit = (event: Event) => {
  if (props.isPending) {
    event.preventDefault();
    return;
  }
  const submitter = (event as SubmitEvent).submitter as HTMLButtonElement | null;
  currentAction.value = submitter?.dataset.action === 'submit' ? 'submit' : 'draft';
  runSubmit(event);
};
</script>

<template>
  <form class="space-y-6 rounded-md border bg-white p-6 shadow-sm" @submit.prevent="onSubmit">
    <div class="grid grid-cols-1 gap-6 md:grid-cols-2">
      <div class="space-y-2 md:col-span-2">
        <Label>{{ t('schoolMous.form.company') }}</Label>
        <AsyncSelect
          v-model:search="companySearch"
          :model-value="values.company_id ?? null"
          :selected-label="mou?.company?.name"
          :options="companyOptions"
          :loading="isFetchingCompanies"
          :placeholder="t('schoolMous.form.companyPlaceholder')"
          @update:model-value="(val) => { values.company_id = Number(val); }"
        />
      </div>

      <div class="space-y-2">
        <Label>{{ t('schoolMous.form.mouNumber') }}</Label>
        <div class="flex gap-2">
          <Input v-model="values.mou_number" :placeholder="t('schoolMous.form.mouNumberPlaceholder')" />
          <GenerateMouNumberButton
            v-if="!mou"
            :reference-date="values.starts_at"
            :disabled="!!values.mou_number?.trim()"
            @generated="(number) => { values.mou_number = number; }"
          />
        </div>
      </div>

      <div class="space-y-2">
        <Label>{{ t('schoolMous.form.title') }}</Label>
        <Input v-model="values.title" :placeholder="t('schoolMous.form.titlePlaceholder')" />
      </div>

      <div class="space-y-2">
        <Label>{{ t('schoolMous.form.startsAt') }}</Label>
        <DateInput v-model="values.starts_at" class="w-full" />
      </div>

      <div class="space-y-2">
        <Label>{{ t('schoolMous.form.endsAt') }}</Label>
        <DateInput v-model="values.ends_at" class="w-full" :min="values.starts_at || undefined" />
      </div>

      <div class="space-y-2 md:col-span-2">
        <Label>{{ t('schoolMous.form.file') }}</Label>
        <FileAttachmentPicker
          :model-value="values.mou_file ? [values.mou_file] : []"
          accept=".pdf"
          :hint="t('schoolMous.form.fileHint')"
          :max-files="1"
          :disabled="isPending"
          @update:model-value="onFilePicked"
        />
      </div>
    </div>

    <div class="flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-end">
      <Button type="button" variant="outline" :disabled="isPending" @click="router.push({ name: 'school.mous' })">
        <X class="size-4" />
        {{ t('common.actions.cancel') }}
      </Button>
      <Button type="submit" data-action="draft" variant="navyOutline" :disabled="isPending">
        <Loader2 v-if="isPending && currentAction === 'draft'" class="size-4 animate-spin" />
        <Save v-else class="size-4" />
        {{ t(mou ? 'schoolMous.form.saveChangesDraft' : 'schoolMous.form.saveAsDraft') }}
      </Button>
      <Button type="submit" data-action="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending && currentAction === 'submit'" class="size-4 animate-spin" />
        <Send v-else class="size-4" />
        {{ t('schoolMous.form.saveAndSubmit') }}
      </Button>
    </div>
  </form>
</template>
