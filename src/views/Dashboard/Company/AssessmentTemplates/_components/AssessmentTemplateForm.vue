<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm, useFieldArray } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { useAuthStore } from '@/stores/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useCompanyOptionsQuery } from '@/hooks/Company/Branches/branch.queries';
import { Loader2, Save, X, Plus, Trash2 } from 'lucide-vue-next';
import type {
  AssessmentTemplateFormPayload,
  CompanyAssessmentTemplate,
  CompanyAssessmentTemplateItemPayload
} from '@/types/Company/AssessmentTemplates/assessmentTemplate';
import type { CompanyFilters } from '@/types/School/Companies/company';

const props = defineProps<{
  template?: CompanyAssessmentTemplate | null;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: AssessmentTemplateFormPayload): void;
}>();

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const isEdit = computed(() => !!props.template);
const needsCompanyField = computed(() => !isEdit.value && !authStore.isCompanyUser);

const canListCompanies = computed(() => needsCompanyField.value && authStore.hasPermission('companies:read'));
const companySearch = ref('');
const companyFilters = computed<CompanyFilters>(() => ({ per_page: 20, search: companySearch.value || undefined }));
const { data: companiesData, isFetching: isFetchingCompanies } = useCompanyOptionsQuery(companyFilters, canListCompanies);
const companyOptions = computed(() => (companiesData.value?.data?.data ?? []).map((c) => ({ value: c.id, label: c.name })));

const schema = computed(() => toTypedSchema(z.object({
  company_id: z.number().nullable().optional(),
  name: z.string().trim().min(1, t('companyAssessment.assessmentTemplates.validation.nameRequired')).max(100, t('companyAssessment.assessmentTemplates.validation.max100')),
  items: z.array(z.object({
    component_name: z.string().trim().min(1, t('companyAssessment.assessmentTemplates.validation.componentRequired')).max(100, t('companyAssessment.assessmentTemplates.validation.max100')),
    weight: z.number({ message: t('companyAssessment.assessmentTemplates.validation.weightRequired') }).int(t('companyAssessment.assessmentTemplates.validation.weightInt')).min(0, t('companyAssessment.assessmentTemplates.validation.weightMin')).max(100, t('companyAssessment.assessmentTemplates.validation.weightMax'))
  })).optional()
}).superRefine((data, ctx) => {
  if (needsCompanyField.value && !data.company_id) {
    ctx.addIssue({ code: 'custom', path: ['company_id'], message: t('companyAssessment.assessmentTemplates.validation.companyRequired') });
  }
  const items = data.items ?? [];
  if (items.length > 0) {
    const total = items.reduce((sum, item) => sum + (item.weight || 0), 0);
    if (total !== 100) {
      ctx.addIssue({ code: 'custom', path: ['items'], message: t('companyAssessment.assessmentTemplates.validation.totalExact', { total }) });
    }
  } else if (isEdit.value && (props.template?.items.length ?? 0) > 0) {
    ctx.addIssue({ code: 'custom', path: ['items'], message: t('companyAssessment.assessmentTemplates.validation.itemsMin') });
  }
})));

interface AssessmentTemplateFormValues {
  company_id: number | null;
  name: string;
  items: CompanyAssessmentTemplateItemPayload[];
}

const tpl = props.template;

const { handleSubmit, setFieldValue, values, errors } = useForm<AssessmentTemplateFormValues>({
  validationSchema: schema,
  initialValues: {
    company_id: tpl?.company?.id ?? null,
    name: tpl?.name ?? '',
    items: tpl
      ? tpl.items.map(item => ({ component_name: item.component_name, weight: Number(item.weight) }))
      : [{ component_name: '', weight: 0 }]
  }
});

const { fields, push, remove } = useFieldArray<CompanyAssessmentTemplateItemPayload>('items');

const totalWeight = computed(() => (values.items ?? []).reduce((sum, item) => sum + (Number(item.weight) || 0), 0));

const handleAddItem = () => {
  push({ component_name: '', weight: 0 });
};

/**
 * Backend menolak perubahan items bila template sudah dipakai penilaian,
 * sehingga saat edit items hanya dikirim jika benar-benar berubah.
 */
const toItemPayload = (items: CompanyAssessmentTemplateItemPayload[] | undefined) =>
  (items ?? []).map(item => ({ component_name: item.component_name.trim(), weight: Number(item.weight) }));
const initialItemsJson = JSON.stringify(toItemPayload(tpl?.items.map(item => ({ component_name: item.component_name, weight: Number(item.weight) }))));

const onSubmit = handleSubmit((formValues) => {
  const items = toItemPayload(formValues.items);
  const itemsChanged = JSON.stringify(items) !== initialItemsJson;

  const payload: AssessmentTemplateFormPayload = {
    name: formValues.name.trim(),
    items: items.length > 0 && (!isEdit.value || itemsChanged) ? items : undefined
  };

  if (needsCompanyField.value && formValues.company_id) {
    payload.company_id = formValues.company_id;
  }

  emit('submit', payload);
});
</script>

<template>
  <form class="bg-white rounded-md border shadow-sm p-6 space-y-8" @submit.prevent="onSubmit">
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6 border-b border-slate-100">
      <FormField v-if="needsCompanyField" name="company_id">
        <FormItem class="md:col-span-2">
          <FormLabel>{{ t('companyAssessment.assessmentTemplates.form.company') }}</FormLabel>
          <FormControl v-if="canListCompanies">
            <AsyncSelect
              v-model:search="companySearch"
              :model-value="values.company_id ?? null"
              :options="companyOptions"
              :loading="isFetchingCompanies"
              :placeholder="t('companyAssessment.assessmentTemplates.form.companyPlaceholder')"
              clearable
              @update:model-value="(val) => setFieldValue('company_id', val === null ? null : Number(val))"
            />
          </FormControl>
          <FormControl v-else>
            <Input
              type="number"
              min="1"
              :placeholder="t('companyAssessment.assessmentTemplates.form.companyIdPlaceholder')"
              class="w-full"
              :model-value="values.company_id ?? ''"
              @update:model-value="(val) => setFieldValue('company_id', val === '' ? null : Number(val))"
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField v-slot="{ componentField }" name="name">
        <FormItem class="md:col-span-2">
          <FormLabel>{{ t('companyAssessment.assessmentTemplates.form.name') }}</FormLabel>
          <FormControl>
            <Input :placeholder="t('companyAssessment.assessmentTemplates.form.namePlaceholder')" class="w-full" v-bind="componentField" />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>
    </div>

    <div class="space-y-4">
      <div class="flex items-center justify-between">
        <div>
          <h3 class="text-lg font-bold text-slate-800">{{ t('companyAssessment.assessmentTemplates.form.itemsTitle') }}</h3>
          <p class="text-sm text-slate-500">{{ t('companyAssessment.assessmentTemplates.form.itemsHint') }}</p>
        </div>
        <Button type="button" variant="outline" size="sm" @click="handleAddItem">
          <Plus class="w-4 h-4 " /> {{ t('companyAssessment.assessmentTemplates.form.addItem') }}
        </Button>
      </div>

      <div
        class="flex items-center justify-between rounded-md border px-4 py-2 text-sm"
        :class="totalWeight === 100 ? 'border-teal-internity text-teal-internity' : 'border-slate-200 text-slate-600'"
      >
        <span>{{ t('companyAssessment.assessmentTemplates.form.totalWeight') }}</span>
        <span class="font-bold">{{ totalWeight }} / 100%</span>
      </div>
      <p v-if="errors.items" class="text-sm font-medium text-destructive">{{ errors.items }}</p>

      <div
        v-for="(field, index) in fields"
        :key="field.key"
        class="grid grid-cols-1 md:grid-cols-12 gap-4 p-4 rounded-lg border border-slate-200 bg-slate-50"
      >
        <div class="md:col-span-7">
          <FormField v-slot="{ componentField }" :name="`items[${index}].component_name`">
            <FormItem>
              <FormLabel>{{ t('companyAssessment.assessmentTemplates.form.componentName') }}</FormLabel>
              <FormControl>
                <Input :placeholder="t('companyAssessment.assessmentTemplates.form.componentPlaceholder')" class="w-full" v-bind="componentField" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>
        </div>

        <div class="md:col-span-4">
          <FormField v-slot="{ componentField }" :name="`items[${index}].weight`">
            <FormItem>
              <FormLabel>{{ t('companyAssessment.assessmentTemplates.form.weight') }}</FormLabel>
              <FormControl>
                <Input
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  class="w-full"
                  v-bind="componentField"
                  @update:model-value="(v) => componentField.onInput(Number(v))"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>
        </div>

        <div class="md:col-span-1 flex items-end justify-center pb-2">
          <Button
            type="button"
            variant="ghost"
            class="text-red-500 hover:text-red-700 hover:bg-red-50"
            @click="remove(index)"
          >
            <Trash2 class="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>

    <div class="pt-6 flex justify-end gap-3 border-t border-slate-100">
      <Button type="button" variant="outline" @click="router.push({ name: 'company.assessment-templates' })">
        <X class="w-4 h-4 " />
        {{ t('common.actions.cancel') }}
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
        <Save v-else class="w-4 h-4 " />
        {{ isEdit ? t('companyAssessment.assessmentTemplates.form.saveChanges') : t('companyAssessment.assessmentTemplates.form.saveData') }}
      </Button>
    </div>
  </form>
</template>
