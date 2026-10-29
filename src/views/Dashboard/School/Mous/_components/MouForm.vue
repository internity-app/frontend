<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import GenerateMouNumberButton from './GenerateMouNumberButton.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DateInput } from '@/components/ui/date-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useSearchCompanyDirectoryQuery } from '@/hooks/School/Companies/company.queries';
import { useDocumentTemplatesQuery } from '@/hooks/School/DocumentTemplates/documentTemplate.queries';
import { useAuthStore } from '@/stores/auth';
import { Loader2, Save, X } from 'lucide-vue-next';
import type { DocumentTemplateFilters } from '@/types/School/DocumentTemplates/documentTemplate';
import type { Mou, MouPayload } from '@/types/School/Mous/mou';

const props = defineProps<{
  mou?: Mou;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: MouPayload): void;
}>();

const { t } = useI18n();
const router = useRouter();
const NO_TEMPLATE = 'none';

const schema = computed(() => toTypedSchema(z.object({
  company_id: z.number({ required_error: t('schoolMous.validation.companyRequired'), invalid_type_error: t('schoolMous.validation.companyRequired') }),
  template_id: z.string(),
  mou_number: z.string({ required_error: t('schoolMous.validation.mouNumberRequired') }).trim().min(1, t('schoolMous.validation.mouNumberRequired')).max(100, t('schoolMous.validation.mouNumberMax')),
  title: z.string({ required_error: t('schoolMous.validation.titleRequired') }).trim().min(1, t('schoolMous.validation.titleRequired')).max(255, t('schoolMous.validation.titleMax')),
  starts_at: z.string({ required_error: t('schoolMous.validation.startsAtRequired') }).min(1, t('schoolMous.validation.startsAtRequired')),
  ends_at: z.string({ required_error: t('schoolMous.validation.endsAtRequired') }).min(1, t('schoolMous.validation.endsAtRequired')),
  custom_values: z.record(z.string()),
}).refine((data) => !data.starts_at || !data.ends_at || data.ends_at > data.starts_at, {
  message: t('schoolMous.validation.endsAtAfterStart'),
  path: ['ends_at'],
})));

const { handleSubmit, values, setFieldValue } = useForm({
  validationSchema: schema,
  initialValues: {
    company_id: props.mou?.company_id,
    template_id: props.mou?.template_id ? String(props.mou.template_id) : NO_TEMPLATE,
    mou_number: props.mou?.mou_number ?? '',
    title: props.mou?.title ?? '',
    starts_at: props.mou?.starts_at ?? '',
    ends_at: props.mou?.ends_at ?? '',
    custom_values: props.mou?.custom_values ?? {},
  },
});

const companySearch = ref('');
const authStore = useAuthStore();
const { data: companiesData, isFetching: isFetchingCompanies } = authStore.hasPermission('companies:read')
  ? useSearchCompanyDirectoryQuery(companySearch, 10, 0)
  : { data: ref(undefined), isFetching: ref(false) };
const companyOptions = computed(() => (companiesData.value?.data ?? []).map((c) => ({ value: c.id, label: c.name })));

const templateFilters = computed<DocumentTemplateFilters>(() => ({ type: 'mou', is_active: true, per_page: 100 }));
const { data: templatesData } = authStore.hasPermission('document-templates:read') ? useDocumentTemplatesQuery(templateFilters) : { data: ref(undefined) };
const templates = computed(() => templatesData.value?.data?.data ?? []);
const selectedTemplate = computed(() => templates.value.find((tpl) => String(tpl.id) === values.template_id));
const variables = computed(() => selectedTemplate.value?.available_variables ?? []);

const onTemplateChange = (value: unknown) => {
  setFieldValue('template_id', String(value));
  setFieldValue('custom_values', {});
};

const onSubmit = handleSubmit((formValues) => {
  const payload: MouPayload = {
    company_id: formValues.company_id,
    template_id: formValues.template_id === NO_TEMPLATE ? null : Number(formValues.template_id),
    mou_number: formValues.mou_number,
    title: formValues.title,
    starts_at: formValues.starts_at,
    ends_at: formValues.ends_at,
  };
  if (payload.template_id) {
    payload.custom_values = Object.fromEntries(
      variables.value.map((name) => [name, formValues.custom_values[name] ?? '']).filter(([, value]) => value !== '')
    );
  }
  emit('submit', payload);
});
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

      <FormField name="template_id">
        <FormItem class="md:col-span-2">
          <FormLabel>{{ t('schoolMous.form.template') }}</FormLabel>
          <Select :model-value="values.template_id" @update:model-value="onTemplateChange">
            <FormControl>
              <SelectTrigger>
                <SelectValue :placeholder="t('schoolMous.form.templatePlaceholder')" />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              <SelectItem :value="NO_TEMPLATE">{{ t('schoolMous.form.noTemplate') }}</SelectItem>
              <SelectItem v-for="tpl in templates" :key="tpl.id" :value="String(tpl.id)">{{ tpl.title }}</SelectItem>
            </SelectContent>
          </Select>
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

      <div v-if="variables.length > 0" class="md:col-span-2 space-y-4">
        <h3 class="text-sm font-semibold text-navy-internity">{{ t('schoolMous.form.customValues') }}</h3>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div v-for="name in variables" :key="name" class="space-y-2">
            <label class="text-sm font-medium">{{ name }}</label>
            <Input
              :model-value="values.custom_values?.[name] ?? ''"
              @update:model-value="(val) => setFieldValue(`custom_values.${name}`, String(val))"
            />
          </div>
        </div>
      </div>
    </div>

    <div class="pt-4 flex justify-end gap-3">
      <Button type="button" variant="outline" @click="router.push({ name: 'school.mous' })">
        <X class="w-4 h-4" />
        {{ t('common.actions.cancel') }}
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
        <Save v-else class="w-4 h-4" />
        {{ mou ? t('schoolMous.form.submitEdit') : t('schoolMous.form.submitCreate') }}
      </Button>
    </div>
  </form>
</template>
