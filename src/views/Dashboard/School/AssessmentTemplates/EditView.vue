<script setup lang="ts">
import { watch, computed, ref } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm, useFieldArray } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useAssessmentTemplateDetailQuery } from '@/hooks/School/AssessmentTemplates/assessmentTemplate.queries';
import { useUpdateAssessmentTemplateMutation } from '@/hooks/School/AssessmentTemplates/assessmentTemplate.mutations';
import { useTemplateMajors } from '@/composables/School/AssessmentTemplates/useTemplateMajors';
import { ClipboardList, Loader2, Save, X, Plus, Trash2 } from 'lucide-vue-next';
import type { AssessmentTemplatePayload, AssessmentTemplateItemPayload } from '@/types/School/AssessmentTemplates/assessmentTemplate';

const { t } = useI18n();
const router = useRouter();
const route = useRoute();
const templateId = computed(() => Number(route.params.id));

const schema = computed(() => toTypedSchema(z.object({
  major_id: z.number().min(1, t('schoolFeedback.assessmentTemplates.validation.majorInvalid')).optional(),
  name: z.string().min(1, t('schoolFeedback.assessmentTemplates.validation.nameRequired')).max(100, t('schoolFeedback.assessmentTemplates.validation.max100')),
  items: z.array(z.object({
    component_name: z.string().min(1, t('schoolFeedback.assessmentTemplates.validation.componentRequired')).max(100, t('schoolFeedback.assessmentTemplates.validation.max100')),
    weight: z.number({ message: t('schoolFeedback.assessmentTemplates.validation.weightRequired') }).int(t('schoolFeedback.assessmentTemplates.validation.weightInt')).min(0, t('schoolFeedback.assessmentTemplates.validation.weightMin')).max(100, t('schoolFeedback.assessmentTemplates.validation.weightMax')),
  })).optional()
}).superRefine((data, ctx) => {
  const items = data.items ?? [];
  if (items.length > 0) {
    const total = items.reduce((sum, item) => sum + (item.weight || 0), 0);
    if (total !== 100) {
      ctx.addIssue({ code: 'custom', path: ['items'], message: t('schoolFeedback.assessmentTemplates.validation.totalExact', { total }) });
    }
  }
})));

const { handleSubmit, setFieldValue, resetForm, values, errors } = useForm<AssessmentTemplatePayload>({
  validationSchema: schema,
  initialValues: {
    major_id: undefined,
    name: '',
    items: []
  }
});

const { fields, push, remove } = useFieldArray('items');

const { data: detailData, isLoading: isLoadingDetail } = useAssessmentTemplateDetailQuery(templateId);
const { majors, canManageAllMajors } = useTemplateMajors();
const { mutate: updateTemplate, isPending } = useUpdateAssessmentTemplateMutation();

/** Kepala jurusan tidak dapat memindahkan template ke jurusan lain, jadi jurusannya hanya ditampilkan. */
const templateMajor = computed(() => detailData.value?.data?.major ?? null);

const toItemPayload = (items: AssessmentTemplateItemPayload[] | undefined) =>
  (items ?? []).map((i) => ({ component_name: i.component_name.trim(), weight: Number(i.weight) }));

/**
 * Snapshot komponen awal: backend menolak perubahan items bila template sudah dipakai penilaian.
 */
const initialItems = ref('[]');

watch(detailData, (newVal) => {
  if (newVal?.data) {
    const items = toItemPayload(newVal.data.items);
    initialItems.value = JSON.stringify(items);
    resetForm({
      values: {
        major_id: newVal.data.major?.id,
        name: newVal.data.name,
        items
      }
    });
  }
}, { immediate: true });

const totalWeight = computed(() => (values.items ?? []).reduce((sum, item) => sum + (Number(item.weight) || 0), 0));

const onSubmit = handleSubmit((formValues) => {
  const items = toItemPayload(formValues.items);
  const itemsChanged = JSON.stringify(items) !== initialItems.value;
  const payload: AssessmentTemplatePayload = {
    major_id: formValues.major_id,
    name: formValues.name,
    items: itemsChanged && items.length > 0 ? items : undefined
  };
  updateTemplate({ id: templateId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'school.assessment-templates' });
    }
  });
});

const handleAddItem = () => {
  push({ component_name: '', weight: 0 });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolFeedback.assessmentTemplates.edit.title')"
      :subtitle="t('schoolFeedback.assessmentTemplates.edit.subtitle')"
      backUrl="/dashboard/school/assessment-templates"
      :icon="ClipboardList"
    />

    <div v-if="isLoadingDetail" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <form v-else @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-8">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6 border-b border-slate-100">
        <FormField v-slot="{ componentField }" name="name">
          <FormItem>
            <FormLabel>{{ t('schoolFeedback.assessmentTemplates.form.name') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t('schoolFeedback.assessmentTemplates.form.namePlaceholder')" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="major_id">
          <FormItem>
            <FormLabel>{{ t(canManageAllMajors ? 'schoolFeedback.assessmentTemplates.form.majorOptional' : 'schoolFeedback.assessmentTemplates.form.major') }}</FormLabel>
            <p v-if="!canManageAllMajors" class="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-navy-internity">
              {{ templateMajor ? `${templateMajor.code} - ${templateMajor.name}` : '-' }}
            </p>
            <Select
              v-else
              :model-value="componentField.modelValue ? String(componentField.modelValue) : undefined"
              @update:model-value="(val) => setFieldValue('major_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue :placeholder="t('schoolFeedback.assessmentTemplates.form.majorPlaceholder')" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem
                  v-for="major in majors"
                  :key="major.id"
                  :value="String(major.id)"
                >
                  {{ major.name }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage v-if="canManageAllMajors" />
          </FormItem>
        </FormField>
      </div>

      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-lg font-bold text-slate-800">{{ t('schoolFeedback.assessmentTemplates.form.itemsTitle') }}</h3>
            <p class="text-sm text-slate-500">{{ t('schoolFeedback.assessmentTemplates.edit.itemsHint') }}</p>
          </div>
          <Button type="button" variant="outline" size="sm" @click="handleAddItem">
            <Plus class="w-4 h-4 " /> {{ t('schoolFeedback.assessmentTemplates.form.addItem') }}
          </Button>
        </div>

        <div class="flex items-center justify-between rounded-md border px-4 py-2 text-sm" :class="totalWeight === 100 ? 'border-teal-internity text-teal-internity' : 'border-slate-200 text-slate-600'">
          <span>{{ t('schoolFeedback.assessmentTemplates.form.totalWeight') }}</span>
          <span class="font-bold">{{ totalWeight }} / 100%</span>
        </div>
        <p v-if="errors.items" class="text-sm font-medium text-destructive">{{ errors.items }}</p>

        <div v-for="(field, index) in fields" :key="field.key" class="grid grid-cols-1 md:grid-cols-12 gap-4 p-4 rounded-lg border border-slate-200 bg-slate-50 relative group">
          <div class="md:col-span-7">
            <FormField :name="`items[${index}].component_name`" v-slot="{ componentField }">
              <FormItem>
                <FormLabel>{{ t('schoolFeedback.assessmentTemplates.form.componentName') }}</FormLabel>
                <FormControl>
                  <Input :placeholder="t('schoolFeedback.assessmentTemplates.form.componentPlaceholder')" v-bind="componentField" />
                </FormControl>
                <FormMessage />
              </FormItem>
            </FormField>
          </div>
          
          <div class="md:col-span-4">
            <FormField :name="`items[${index}].weight`" v-slot="{ componentField }">
              <FormItem>
                <FormLabel>{{ t('schoolFeedback.assessmentTemplates.form.weight') }}</FormLabel>
                <FormControl>
                  <Input type="number" min="0" max="100" step="1" v-bind="componentField" @update:model-value="(v) => componentField.onInput(Number(v))" />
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
        <Button type="button" variant="outline" @click="router.push('/dashboard/school/assessment-templates')">
          <X class="w-4 h-4 " />
          {{ t('schoolFeedback.common.cancel') }}
        </Button>
        <Button type="submit" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
          <Save v-else class="w-4 h-4 " />
          {{ t('schoolFeedback.assessmentTemplates.edit.submit') }}
        </Button>
      </div>
    </form>
  </div>
</template>
