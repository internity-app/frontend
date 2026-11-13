<script setup lang="ts">
import InfoNote from '@/components/ui/InfoNote.vue';
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import * as z from 'zod';
import LayoutCanvasEditor from './LayoutCanvasEditor.vue';
import ImageAttachmentPicker from '@/components/ui/ImageAttachmentPicker.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2, Save, X } from '@lucide/vue';
import { resolveStorageUrl } from '@/lib/file';
import {
  CERTIFICATE_BACKGROUND_EXTENSIONS, CERTIFICATE_BACKGROUND_MAX_SIZE, CERTIFICATE_DEFAULT_ORIENTATION, CERTIFICATE_DEFAULT_PAPER,
  CERTIFICATE_ELEMENT_TYPES, CERTIFICATE_FONT_FAMILIES, CERTIFICATE_FONT_WEIGHTS, CERTIFICATE_ORIENTATIONS,
  CERTIFICATE_PAPER_SIZES, CERTIFICATE_ROTATION_LIMIT, CERTIFICATE_TEMPLATE_FIELDS, CERTIFICATE_TEXT_ALIGNS,
  canvasForPaper, hasElementImage, normalizeElement, paperRatio,
} from '@/types/School/CertificateTemplates/certificateTemplate';
import type {
  CertificateOrientation, CertificatePaperSize, CertificateTemplate, CertificateTemplatePayload, LayoutElement, LayoutElementResponse,
} from '@/types/School/CertificateTemplates/certificateTemplate';

const props = defineProps<{
  template?: CertificateTemplate;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: CertificateTemplatePayload): void;
}>();

const { t } = useI18n();
const router = useRouter();

const optionalNumber = (min: number, max: number | null, message: string) => {
  const base = z.number({ invalid_type_error: message }).min(min, message);
  return (max === null ? base : base.max(max, message)).nullable().optional();
};

const elementSchema = computed(() => z.object({
  field: z.enum(CERTIFICATE_TEMPLATE_FIELDS).nullable().optional(),
  text: z.string().max(500, t('schoolCertificateTemplates.validation.textMax')).nullable().optional(),
  x: z.number({ invalid_type_error: t('schoolCertificateTemplates.validation.positionMin') }).min(0, t('schoolCertificateTemplates.validation.positionMin')),
  y: z.number({ invalid_type_error: t('schoolCertificateTemplates.validation.positionMin') }).min(0, t('schoolCertificateTemplates.validation.positionMin')),
  font_size: optionalNumber(6, 120, t('schoolCertificateTemplates.validation.fontSizeRange')),
  font_weight: z.enum(CERTIFICATE_FONT_WEIGHTS).nullable().optional(),
  font_family: z.enum(CERTIFICATE_FONT_FAMILIES).nullable().optional(),
  color: z.string().regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, t('schoolCertificateTemplates.validation.colorFormat')).nullable().optional(),
  text_align: z.enum(CERTIFICATE_TEXT_ALIGNS).nullable().optional(),
  max_width: optionalNumber(10, null, t('schoolCertificateTemplates.validation.sizeMin')),
  width: optionalNumber(10, null, t('schoolCertificateTemplates.validation.sizeMin')),
  height: optionalNumber(10, null, t('schoolCertificateTemplates.validation.sizeMin')),
  rotation: z.number({ invalid_type_error: t('schoolCertificateTemplates.validation.rotationRange') })
    .min(-CERTIFICATE_ROTATION_LIMIT, t('schoolCertificateTemplates.validation.rotationRange'))
    .max(CERTIFICATE_ROTATION_LIMIT, t('schoolCertificateTemplates.validation.rotationRange'))
    .nullable().optional(),
  type: z.enum(CERTIFICATE_ELEMENT_TYPES).nullable().optional(),
  image_file: z.custom<File>((value) => value instanceof File).nullable().optional(),
  image_file_id: z.number().nullable().optional(),
}).refine((element) => !!element.field || !!element.text?.trim() || hasElementImage(element), {
  message: t('schoolCertificateTemplates.validation.fieldOrTextRequired'),
  path: ['text'],
}).refine((element) => element.type !== 'image' || hasElementImage(element), {
  message: t('schoolCertificateTemplates.validation.imageRequired'),
  path: ['image_file'],
}));

const schema = computed(() => z.object({
  title: z.string({ required_error: t('schoolCertificateTemplates.validation.titleRequired') }).trim().min(1, t('schoolCertificateTemplates.validation.titleRequired')).max(255, t('schoolCertificateTemplates.validation.titleMax')),
  description: z.string().max(1000, t('schoolCertificateTemplates.validation.descriptionMax')).optional(),
  is_active: z.enum(['active', 'inactive']),
  paper_size: z.enum(CERTIFICATE_PAPER_SIZES),
  orientation: z.enum(CERTIFICATE_ORIENTATIONS),
  canvas_width: z.number({ invalid_type_error: t('schoolCertificateTemplates.validation.canvasWidthRange') }).int().min(600, t('schoolCertificateTemplates.validation.canvasWidthRange')).max(4000, t('schoolCertificateTemplates.validation.canvasWidthRange')),
  canvas_height: z.number({ invalid_type_error: t('schoolCertificateTemplates.validation.canvasHeightRange') }).int().min(400, t('schoolCertificateTemplates.validation.canvasHeightRange')).max(3000, t('schoolCertificateTemplates.validation.canvasHeightRange')),
  background_file: z.custom<File>((value) => value === undefined || value instanceof File)
    .optional()
    .refine((file) => props.template !== undefined || file !== undefined, t('schoolCertificateTemplates.validation.backgroundRequired'))
    .refine((file) => file === undefined || CERTIFICATE_BACKGROUND_EXTENSIONS.includes((file.name.split('.').pop() || '').toLowerCase()), t('schoolCertificateTemplates.validation.backgroundFormat'))
    .refine((file) => file === undefined || file.size <= CERTIFICATE_BACKGROUND_MAX_SIZE, t('schoolCertificateTemplates.validation.backgroundTooLarge')),
  layout_elements: z.array(elementSchema.value).min(1, t('schoolCertificateTemplates.validation.elementsMin')),
}));

/** Objek `image_file` dari backend menjadi URL pratinjau; hanya `image_file_id` yang dikirim kembali saat simpan. */
const elementFromResponse = (element: LayoutElementResponse): LayoutElement => {
  const { image_file: imageFile, ...rest } = element;
  return normalizeElement({ ...rest, image_preview: imageFile?.file_path ? resolveStorageUrl(imageFile.file_path) : null });
};

const defaultCanvas = canvasForPaper(props.template?.paper_size ?? CERTIFICATE_DEFAULT_PAPER, props.template?.orientation ?? CERTIFICATE_DEFAULT_ORIENTATION);

const { handleSubmit, values, errors, setFieldValue } = useForm({
  validationSchema: schema,
  initialValues: {
    title: props.template?.title ?? '',
    description: props.template?.description ?? '',
    is_active: props.template?.is_active === false ? 'inactive' : 'active',
    paper_size: (props.template?.paper_size ?? CERTIFICATE_DEFAULT_PAPER) as CertificatePaperSize,
    orientation: (props.template?.orientation ?? CERTIFICATE_DEFAULT_ORIENTATION) as CertificateOrientation,
    canvas_width: props.template?.canvas_width ?? defaultCanvas.width,
    canvas_height: props.template?.canvas_height ?? defaultCanvas.height,
    background_file: undefined as File | undefined,
    layout_elements: (props.template?.layout_elements ?? [{ field: 'student_name', type: 'text', x: 0, y: 0 }]).map(elementFromResponse),
  },
});

const MIN_FONT_SIZE = 6;
const MAX_FONT_SIZE = 120;
const MIN_OBJECT_SIZE = 10;

/** Ukuran desain dan seluruh isiannya diskalakan bersama saat kertas atau orientasi diganti, supaya tata letak tetap sama secara relatif. */
const rescale = (value: number | null | undefined, factor: number, min: number, max = Number.POSITIVE_INFINITY) => (
  value ? Math.round(Math.min(max, Math.max(min, value * factor))) : value
);

const onLayoutChange = (changed: Partial<{ paper_size: CertificatePaperSize; orientation: CertificateOrientation }>) => {
  const paper = changed.paper_size ?? values.paper_size ?? CERTIFICATE_DEFAULT_PAPER;
  const orientation = changed.orientation ?? values.orientation ?? CERTIFICATE_DEFAULT_ORIENTATION;
  const next = canvasForPaper(paper, orientation);
  const factorX = next.width / (values.canvas_width || next.width);
  const factorY = next.height / (values.canvas_height || next.height);

  setFieldValue('layout_elements', (values.layout_elements ?? []).map((element) => ({
    ...element,
    x: Math.round(element.x * factorX),
    y: Math.round(element.y * factorY),
    font_size: rescale(element.font_size, factorY, MIN_FONT_SIZE, MAX_FONT_SIZE),
    width: rescale(element.width, factorX, MIN_OBJECT_SIZE),
    height: rescale(element.height, factorY, MIN_OBJECT_SIZE),
    max_width: rescale(element.max_width, factorX, MIN_OBJECT_SIZE),
  })) as LayoutElement[]);
  setFieldValue('paper_size', paper);
  setFieldValue('orientation', orientation);
  setFieldValue('canvas_width', next.width);
  setFieldValue('canvas_height', next.height);
};

const RATIO_TOLERANCE = 0.02;
const ratioMismatch = computed(() => {
  if (!values.canvas_width || !values.canvas_height) return false;
  const expected = paperRatio(values.paper_size ?? CERTIFICATE_DEFAULT_PAPER, values.orientation ?? CERTIFICATE_DEFAULT_ORIENTATION);
  return Math.abs(values.canvas_width / values.canvas_height - expected) / expected > RATIO_TOLERANCE;
});

const elements = computed<LayoutElement[]>({
  get: () => (values.layout_elements ?? []) as LayoutElement[],
  set: (value) => setFieldValue('layout_elements', value),
});

const existingBackgroundUrl = computed(() => (props.template?.background_file?.file_path ? resolveStorageUrl(props.template.background_file.file_path) : null));
const backgroundFile = ref<File>();
const backgroundUrl = ref<string | null>(null);
watch(backgroundFile, (file) => {
  if (backgroundUrl.value) URL.revokeObjectURL(backgroundUrl.value);
  backgroundUrl.value = file ? URL.createObjectURL(file) : null;
});
onBeforeUnmount(() => {
  if (backgroundUrl.value) URL.revokeObjectURL(backgroundUrl.value);
});

const onFilePicked = (files: File[]) => {
  backgroundFile.value = files[0];
  setFieldValue('background_file', backgroundFile.value);
};

const elementsError = computed(() => Object.entries(errors.value).find(([key]) => key.startsWith('layout_elements'))?.[1]);

const onSubmit = handleSubmit((formValues) => {
  emit('submit', {
    title: formValues.title,
    description: formValues.description?.trim() ? formValues.description : null,
    canvas_width: formValues.canvas_width,
    canvas_height: formValues.canvas_height,
    paper_size: formValues.paper_size,
    orientation: formValues.orientation,
    is_active: formValues.is_active === 'active',
    background_file: formValues.background_file,
    layout_elements: (formValues.layout_elements as LayoutElement[]).map(normalizeElement),
  });
});
</script>

<template>
  <form @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <FormField v-slot="{ componentField }" name="title">
        <FormItem class="md:col-span-2">
          <FormLabel>{{ t('schoolCertificateTemplates.form.title') }}</FormLabel>
          <FormControl>
            <Input :placeholder="t('schoolCertificateTemplates.form.titlePlaceholder')" v-bind="componentField" />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField v-slot="{ componentField }" name="description">
        <FormItem class="md:col-span-2">
          <FormLabel>{{ t('schoolCertificateTemplates.form.description') }}</FormLabel>
          <FormControl>
            <Textarea :placeholder="t('schoolCertificateTemplates.form.descriptionPlaceholder')" v-bind="componentField" />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField v-slot="{ componentField }" name="is_active">
        <FormItem class="md:col-span-2">
          <FormLabel>{{ t('schoolCertificateTemplates.form.status') }}</FormLabel>
          <Select v-bind="componentField">
            <FormControl>
              <SelectTrigger><SelectValue /></SelectTrigger>
            </FormControl>
            <SelectContent>
              <SelectItem value="active">{{ t('schoolCertificateTemplates.status.active') }}</SelectItem>
              <SelectItem value="inactive">{{ t('schoolCertificateTemplates.status.inactive') }}</SelectItem>
            </SelectContent>
          </Select>
          <p class="text-xs text-slate-500">{{ t('schoolCertificateTemplates.form.statusHint') }}</p>
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField name="paper_size">
        <FormItem>
          <FormLabel>{{ t('schoolCertificateTemplates.form.paperSize') }}</FormLabel>
          <Select :model-value="values.paper_size" @update:model-value="(value) => onLayoutChange({ paper_size: value as CertificatePaperSize })">
            <FormControl>
              <SelectTrigger><SelectValue /></SelectTrigger>
            </FormControl>
            <SelectContent>
              <SelectItem v-for="size in CERTIFICATE_PAPER_SIZES" :key="size" :value="size">{{ size }}</SelectItem>
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField name="orientation">
        <FormItem>
          <FormLabel>{{ t('schoolCertificateTemplates.form.orientation') }}</FormLabel>
          <Select :model-value="values.orientation" @update:model-value="(value) => onLayoutChange({ orientation: value as CertificateOrientation })">
            <FormControl>
              <SelectTrigger><SelectValue /></SelectTrigger>
            </FormControl>
            <SelectContent>
              <SelectItem v-for="orientation in CERTIFICATE_ORIENTATIONS" :key="orientation" :value="orientation">{{ t(`schoolCertificateTemplates.form.orientations.${orientation}`) }}</SelectItem>
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField v-slot="{ componentField }" name="canvas_width">
        <FormItem>
          <FormLabel>{{ t('schoolCertificateTemplates.form.canvasWidth') }}</FormLabel>
          <FormControl>
            <Input type="number" v-bind="componentField" disabled />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField v-slot="{ componentField }" name="canvas_height">
        <FormItem>
          <FormLabel>{{ t('schoolCertificateTemplates.form.canvasHeight') }}</FormLabel>
          <FormControl>
            <Input type="number" v-bind="componentField" disabled />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>
      <InfoNote class="md:col-span-2 -mt-2">{{ t('schoolCertificateTemplates.form.canvasHint') }}</InfoNote>
      <InfoNote v-if="ratioMismatch" variant="warning" class="md:col-span-2 -mt-2">{{ t('schoolCertificateTemplates.form.canvasRatioWarning') }}</InfoNote>

      <FormField name="background_file">
        <FormItem class="md:col-span-2">
          <FormLabel>{{ t('schoolCertificateTemplates.form.background') }}</FormLabel>
          <ImageAttachmentPicker
            :model-value="backgroundFile ? [backgroundFile] : []"
            accept=".png,.jpg,.jpeg"
            :hint="t('schoolCertificateTemplates.form.backgroundHint')"
            :max-files="1"
            :disabled="isPending"
            @update:model-value="onFilePicked"
          />
          <p v-if="template?.background_file" class="text-xs text-slate-500">{{ t('schoolCertificateTemplates.form.backgroundCurrent', { name: template.background_file.file_name }) }}</p>
          <FormMessage />
        </FormItem>
      </FormField>
    </div>

    <div class="space-y-3">
      <Label class="text-base font-semibold">{{ t('schoolCertificateTemplates.editor.title') }}</Label>
      <LayoutCanvasEditor
        v-model="elements"
        :canvas-width="values.canvas_width || 1920"
        :canvas-height="values.canvas_height || 1080"
        :background-url="backgroundUrl ?? existingBackgroundUrl"
      />
      <p v-if="elementsError" class="text-xs font-medium text-red-500">{{ elementsError }}</p>
    </div>

    <div class="pt-4 flex justify-end gap-3">
      <Button type="button" variant="outline" @click="router.push({ name: 'school.certificate-templates' })">
        <X class="w-4 h-4" />
        {{ t('common.actions.cancel') }}
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
        <Save v-else class="w-4 h-4" />
        {{ template ? t('schoolCertificateTemplates.form.submitEdit') : t('schoolCertificateTemplates.form.submitCreate') }}
      </Button>
    </div>
  </form>
</template>
