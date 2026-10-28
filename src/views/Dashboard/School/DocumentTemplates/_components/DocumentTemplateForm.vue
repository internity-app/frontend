<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import RichTextEditor from '@/components/ui/RichTextEditor.vue';
import StringListEditor from '@/components/ui/StringListEditor.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2, Save, X } from 'lucide-vue-next';
import { DOCUMENT_TEMPLATE_TYPE_OPTIONS } from '@/types/School/DocumentTemplates/documentTemplate';
import type { DocumentTemplate, DocumentTemplatePayload } from '@/types/School/DocumentTemplates/documentTemplate';

const props = defineProps<{
  template?: DocumentTemplate;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: DocumentTemplatePayload): void;
}>();

const { t, te } = useI18n();
const router = useRouter();

const typeLabel = (type: string) => (te(`schoolDocuments.templates.type.${type}`) ? t(`schoolDocuments.templates.type.${type}`) : type);

const schema = computed(() => toTypedSchema(z.object({
  type: z.enum(['mou', 'proposal'], { required_error: t('schoolDocuments.templates.validation.typeRequired'), invalid_type_error: t('schoolDocuments.templates.validation.typeRequired') }),
  title: z.string({ required_error: t('schoolDocuments.templates.validation.titleRequired') }).trim().min(1, t('schoolDocuments.templates.validation.titleRequired')).max(255, t('schoolDocuments.templates.validation.titleMax')),
  description: z.string().optional(),
  content: z.string({ required_error: t('schoolDocuments.templates.validation.contentRequired') }).min(1, t('schoolDocuments.templates.validation.contentRequired')),
  available_variables: z.array(z.string()).optional(),
  header_file_id: z.string().regex(/^-?\d*$/, t('schoolDocuments.templates.validation.headerFileIdInteger')).optional(),
  is_active: z.enum(['active', 'inactive']),
})));

const { handleSubmit, values } = useForm({
  validationSchema: schema,
  initialValues: {
    type: props.template?.type,
    title: props.template?.title ?? '',
    description: props.template?.description ?? '',
    content: props.template?.content ?? '',
    available_variables: props.template?.available_variables ?? [],
    header_file_id: props.template?.header_file_id?.toString() ?? '',
    is_active: props.template?.is_active === false ? 'inactive' : 'active',
  },
});

const onSubmit = handleSubmit((formValues) => {
  const headerFileId = formValues.header_file_id?.trim() ?? '';
  emit('submit', {
    type: formValues.type,
    title: formValues.title,
    description: formValues.description?.trim() ? formValues.description : null,
    content: formValues.content,
    available_variables: (formValues.available_variables ?? []).map((v) => v.trim()).filter((v) => v !== ''),
    header_file_id: headerFileId === '' ? null : Number(headerFileId),
    is_active: formValues.is_active === 'active',
  });
});
</script>

<template>
  <form @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <FormField v-slot="{ componentField }" name="type">
        <FormItem>
          <FormLabel>{{ t('schoolDocuments.templates.form.type') }}</FormLabel>
          <Select v-bind="componentField">
            <FormControl>
              <SelectTrigger>
                <SelectValue :placeholder="t('schoolDocuments.templates.form.typePlaceholder')" />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              <SelectItem v-for="type in DOCUMENT_TEMPLATE_TYPE_OPTIONS" :key="type" :value="type">{{ typeLabel(type) }}</SelectItem>
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField v-slot="{ componentField }" name="is_active">
        <FormItem>
          <FormLabel>{{ t('schoolDocuments.templates.form.status') }}</FormLabel>
          <Select v-bind="componentField">
            <FormControl>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              <SelectItem value="active">{{ t('schoolDocuments.templates.status.active') }}</SelectItem>
              <SelectItem value="inactive">{{ t('schoolDocuments.templates.status.inactive') }}</SelectItem>
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField v-slot="{ componentField }" name="title">
        <FormItem class="md:col-span-2">
          <FormLabel>{{ t('schoolDocuments.templates.form.title') }}</FormLabel>
          <FormControl>
            <Input :placeholder="t('schoolDocuments.templates.form.titlePlaceholder')" v-bind="componentField" />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField v-slot="{ componentField }" name="description">
        <FormItem class="md:col-span-2">
          <FormLabel>{{ t('schoolDocuments.templates.form.description') }}</FormLabel>
          <FormControl>
            <Textarea :placeholder="t('schoolDocuments.templates.form.descriptionPlaceholder')" v-bind="componentField" />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField v-slot="{ value, handleChange }" name="available_variables">
        <FormItem class="md:col-span-2">
          <FormLabel>{{ t('schoolDocuments.templates.form.variables') }}</FormLabel>
          <StringListEditor
            :model-value="value"
            :placeholder="t('schoolDocuments.templates.form.variablesPlaceholder')"
            :add-label="t('schoolDocuments.templates.form.addVariable')"
            :min-rows="0"
            @update:model-value="handleChange"
          />
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField v-slot="{ value, handleChange }" name="content">
        <FormItem class="md:col-span-2">
          <FormLabel>{{ t('schoolDocuments.templates.form.content') }}</FormLabel>
          <RichTextEditor
            :model-value="value"
            :variables="values.available_variables"
            @update:model-value="handleChange"
          />
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField v-slot="{ componentField }" name="header_file_id">
        <FormItem>
          <FormLabel>{{ t('schoolDocuments.templates.form.headerFileId') }}</FormLabel>
          <FormControl>
            <Input inputmode="numeric" :placeholder="t('schoolDocuments.templates.form.headerFileIdPlaceholder')" v-bind="componentField" />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>
    </div>

    <div class="pt-4 flex justify-end gap-3">
      <Button type="button" variant="outline" @click="router.push({ name: 'school.document-templates' })">
        <X class="w-4 h-4" />
        {{ t('common.actions.cancel') }}
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
        <Save v-else class="w-4 h-4" />
        {{ template ? t('schoolDocuments.templates.form.submitEdit') : t('schoolDocuments.templates.form.submitCreate') }}
      </Button>
    </div>
  </form>
</template>
