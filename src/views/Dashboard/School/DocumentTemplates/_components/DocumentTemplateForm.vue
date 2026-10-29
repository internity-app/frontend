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
import ImagePreviewDialog from '@/components/ui/ImagePreviewDialog.vue';
import { useImagePreview } from '@/composables/Common/useImagePreview';
import { resolveStorageUrl } from '@/lib/chat';
import { DOCUMENT_HEADER_EXTENSIONS, DOCUMENT_HEADER_MAX_SIZE, DOCUMENT_TEMPLATE_BUILTIN_VARIABLES, DOCUMENT_TEMPLATE_TYPE_OPTIONS } from '@/types/School/DocumentTemplates/documentTemplate';
import type { DocumentTemplate, DocumentTemplatePayload } from '@/types/School/DocumentTemplates/documentTemplate';

const props = defineProps<{
  template?: DocumentTemplate;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: DocumentTemplatePayload): void;
}>();

const { t, te } = useI18n();
const { open: previewOpen, images: previewImages, startIndex: previewStart, show: showPreview } = useImagePreview();

const previewHeader = () => {
  const file = props.template?.header_file;
  if (file?.file_path) showPreview([{ url: resolveStorageUrl(file.file_path), title: file.file_name ?? '' }]);
};
const router = useRouter();

const typeLabel = (type: string) => (te(`schoolDocuments.templates.type.${type}`) ? t(`schoolDocuments.templates.type.${type}`) : type);

const schema = computed(() => toTypedSchema(z.object({
  type: z.enum(['mou', 'proposal', 'letterhead'], { required_error: t('schoolDocuments.templates.validation.typeRequired'), invalid_type_error: t('schoolDocuments.templates.validation.typeRequired') }),
  title: z.string({ required_error: t('schoolDocuments.templates.validation.titleRequired') }).trim().min(1, t('schoolDocuments.templates.validation.titleRequired')).max(255, t('schoolDocuments.templates.validation.titleMax')),
  description: z.string().optional(),
  content: z.string().optional(),
  available_variables: z.array(z.string()).optional(),
  header_file: z.custom<File>((value) => value === undefined || value instanceof File)
    .optional()
    .refine((file) => file === undefined || DOCUMENT_HEADER_EXTENSIONS.includes((file.name.split('.').pop() || '').toLowerCase()), t('schoolDocuments.templates.validation.headerFileFormat'))
    .refine((file) => file === undefined || file.size <= DOCUMENT_HEADER_MAX_SIZE, t('schoolDocuments.templates.validation.headerFileTooLarge')),
  is_active: z.enum(['active', 'inactive']),
  /** Sama dengan aturan backend `required_without_all:header_file,header_file_id`: isi boleh kosong bila ada gambar kop. */
}).refine((data) => !!data.content?.trim() || data.header_file !== undefined || !!props.template?.header_file, {
  message: t('schoolDocuments.templates.validation.contentRequired'),
  path: ['content'],
})));

const { handleSubmit, values, setFieldValue } = useForm({
  validationSchema: schema,
  initialValues: {
    type: props.template?.type,
    title: props.template?.title ?? '',
    description: props.template?.description ?? '',
    content: props.template?.content ?? '',
    available_variables: props.template?.available_variables ?? [],
    header_file: undefined as File | undefined,
    is_active: props.template?.is_active === false ? 'inactive' : 'active',
  },
});

/** Variabel otomatis sesuai tipe, digabung dengan variabel kustom supaya bisa disisipkan dari editor. */
const builtinVariables = computed(() => (values.type ? DOCUMENT_TEMPLATE_BUILTIN_VARIABLES[values.type] : []));
const editorVariables = computed(() => [...new Set([...builtinVariables.value, ...(values.available_variables ?? [])])]);
const token = (name: string) => `{{ ${name} }}`;

const onHeaderPicked = (event: Event) => {
  setFieldValue('header_file', (event.target as HTMLInputElement).files?.[0]);
};

const onSubmit = handleSubmit((formValues) => {
  emit('submit', {
    type: formValues.type,
    title: formValues.title,
    description: formValues.description?.trim() ? formValues.description : null,
    content: formValues.content ?? '',
    available_variables: (formValues.available_variables ?? []).map((v) => v.trim()).filter((v) => v !== ''),
    header_file: formValues.header_file,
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
          <p v-if="values.type" class="text-xs text-slate-500">{{ t(`schoolDocuments.templates.form.typeHint.${values.type}`) }}</p>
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
          <p class="text-xs text-slate-500">{{ t('schoolDocuments.templates.form.statusHint') }}</p>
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
          <p class="text-xs text-slate-500">{{ t('schoolDocuments.templates.form.variablesHint') }}</p>
          <FormMessage />
        </FormItem>
      </FormField>

      <div v-if="builtinVariables.length > 0" class="md:col-span-2 space-y-2 rounded-md border bg-slate-50 p-4">
        <p class="text-sm font-semibold text-navy-internity">{{ t('schoolDocuments.templates.form.builtinTitle') }}</p>
        <div class="flex flex-wrap gap-2">
          <code v-for="name in builtinVariables" :key="name" class="rounded bg-white px-2 py-1 text-xs text-slate-800 border">{{ token(name) }}</code>
        </div>
        <p class="text-xs text-slate-500">{{ t('schoolDocuments.templates.form.builtinHint') }}</p>
      </div>

      <FormField v-slot="{ value, handleChange }" name="content">
        <FormItem class="md:col-span-2">
          <FormLabel>{{ t('schoolDocuments.templates.form.content') }}</FormLabel>
          <RichTextEditor
            :model-value="value"
            :variables="editorVariables"
            @update:model-value="handleChange"
          />
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField name="header_file">
        <FormItem>
          <FormLabel>{{ t('schoolDocuments.templates.form.headerFile') }}</FormLabel>
          <FormControl>
            <Input type="file" accept=".png,.jpg,.jpeg,.svg" @change="onHeaderPicked" />
          </FormControl>
          <p class="text-xs text-slate-500">{{ t('schoolDocuments.templates.form.headerFileHint') }}</p>
          <p v-if="values.type" class="text-xs text-slate-500">{{ t(`schoolDocuments.templates.form.headerFileUsage.${values.type}`) }}</p>
          <p v-if="template?.header_file" class="text-xs text-slate-500">
            {{ t('schoolDocuments.templates.form.headerFileCurrent') }}
            <button v-if="template.header_file.file_path" type="button" class="underline text-teal-700" @click="previewHeader">{{ template.header_file.file_name }}</button>
            <template v-else>{{ template.header_file.file_name }}</template>
          </p>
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

    <ImagePreviewDialog v-model:open="previewOpen" :images="previewImages" :start-index="previewStart" />
  </form>
</template>
