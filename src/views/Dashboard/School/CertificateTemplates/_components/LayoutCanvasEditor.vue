<script setup lang="ts">
import { computed, ref } from 'vue';
import { useElementSize } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { Button } from '@/components/ui/button';
import ImageAttachmentPicker from '@/components/shared/ImageAttachmentPicker.vue';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ImageIcon, Plus, QrCode, RotateCw, Trash2 } from '@lucide/vue';
import {
  CERTIFICATE_DEFAULTS, CERTIFICATE_FONT_FAMILIES, CERTIFICATE_FONT_WEIGHTS, CERTIFICATE_LEGACY_FONT_FAMILIES,
  CERTIFICATE_ROTATION_LIMIT, CERTIFICATE_TEMPLATE_FIELDS, CERTIFICATE_TEXT_ALIGNS, CERTIFICATE_TEXT_DECORATIONS,
  elementTypeForField, isDynamicImageField, normalizeElement,
} from '@/types/School/CertificateTemplates/certificateTemplate';
import type { LayoutElement } from '@/types/School/CertificateTemplates/certificateTemplate';

const props = defineProps<{
  canvasWidth: number;
  canvasHeight: number;
  backgroundUrl: string | null;
}>();

const elements = defineModel<LayoutElement[]>({ required: true });

const { t } = useI18n();
const label = (key: string) => t(`schoolCertificateTemplates.editor.${key}`);
const UNSET = 'unset';

const canvas = ref<HTMLElement | null>(null);
const selected = ref(0);

const current = computed(() => elements.value[selected.value]);

const kindOf = (element: LayoutElement) => normalizeElement(element).type ?? 'text';
const isQr = computed(() => !!current.value && kindOf(current.value) === 'qr_code');
const isImage = computed(() => !!current.value && kindOf(current.value) === 'image');
const isStaticImage = computed(() => isImage.value && !isDynamicImageField(current.value?.field));

const weightOptions = computed(() => CERTIFICATE_FONT_WEIGHTS.filter((weight) => weight !== 'semibold' || current.value?.font_weight === 'semibold'));

const defaultLabel = (key: string) => t('schoolCertificateTemplates.editor.defaultOption', { value: t(key) });

const colorValue = (color?: string | null) => {
  if (color && /^#[0-9a-f]{3}$/i.test(color)) return `#${[...color.slice(1)].map((char) => char + char).join('')}`;
  return color && /^#[0-9a-f]{6}$/i.test(color) ? color : CERTIFICATE_DEFAULTS.color;
};
const onColorPicked = (event: Event) => update(selected.value, { color: (event.target as HTMLInputElement).value });

const update = (index: number, patch: Partial<LayoutElement>) => {
  elements.value = elements.value.map((element, i) => (i === index ? { ...element, ...patch } : element));
};

const addElement = () => {
  const next = [...elements.value, { field: 'student_name' as const, type: 'text' as const, x: Math.round(props.canvasWidth * 0.4), y: Math.round(props.canvasHeight * 0.45) }];
  elements.value = next;
  selected.value = next.length - 1;
};

const removeElement = (index: number) => {
  const next = elements.value.filter((_, i) => i !== index);
  elements.value = next;
  selected.value = Math.max(0, Math.min(selected.value, next.length - 1));
};

const toNumber = (value: string | number | undefined): number | null => (value === '' || value === undefined ? null : Number(value));
const toChoice = <T extends string>(value: unknown): T | null => (value === UNSET ? null : (value as T));

const clamp = (value: number, max: number) => Math.round(Math.min(Math.max(value, 0), max));

const toCanvasPoint = (event: PointerEvent) => {
  const rect = (canvas.value as HTMLElement).getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * props.canvasWidth,
    y: ((event.clientY - rect.top) / rect.height) * props.canvasHeight,
  };
};

const measureWidth = (node: Element) => {
  const canvasRect = (canvas.value as HTMLElement).getBoundingClientRect();
  return node.getBoundingClientRect().width * (props.canvasWidth / canvasRect.width);
};

let drag: { x: number; y: number } | null = null;

const onPointerDown = (event: PointerEvent, index: number) => {
  selected.value = index;
  if (!canvas.value) return;
  const point = toCanvasPoint(event);
  const element = elements.value[index];
  drag = { x: element.x - point.x, y: element.y - point.y };
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
};

const onPointerMove = (event: PointerEvent, index: number) => {
  if (!drag || !(event.currentTarget as HTMLElement).hasPointerCapture(event.pointerId) || !canvas.value) return;
  const point = toCanvasPoint(event);
  update(index, { x: clamp(point.x + drag.x, props.canvasWidth), y: clamp(point.y + drag.y, props.canvasHeight) });
};

const endDrag = () => {
  drag = null;
};

const MIN_ELEMENT_SIZE = 10;
const MIN_FONT_SIZE = 6;
const MAX_FONT_SIZE = 120;
const IMAGE_DEFAULT_SIZE = 300;
const ROTATION_STEP = 15;
const RADIANS_TO_DEGREES = 180 / Math.PI;

interface ResizeState {
  index: number;
  startX: number;
  width: number;
  fontSize: number;
  object: { width: number; height: number };
}
let resize: ResizeState | null = null;

const onResizeDown = (event: PointerEvent, index: number) => {
  if (!canvas.value) return;
  const target = event.currentTarget as HTMLElement;
  const element = elements.value[index];
  resize = {
    index,
    startX: toCanvasPoint(event).x,
    width: measureWidth(target.parentElement as HTMLElement),
    fontSize: element.font_size ?? CERTIFICATE_DEFAULTS.font_size,
    object: { width: element.width ?? CERTIFICATE_DEFAULTS.object_size, height: element.height ?? CERTIFICATE_DEFAULTS.object_size },
  };
  target.setPointerCapture(event.pointerId);
};

const onResizeMove = (event: PointerEvent) => {
  if (!resize || !canvas.value) return;
  const { index, startX, width, fontSize, object } = resize;
  const ratio = Math.max(0.1, (width + toCanvasPoint(event).x - startX) / (width || 1));

  if (kindOf(elements.value[index]) !== 'text') {
    update(index, {
      width: Math.max(MIN_ELEMENT_SIZE, Math.round(object.width * ratio)),
      height: Math.max(MIN_ELEMENT_SIZE, Math.round(object.height * ratio)),
    });
    return;
  }

  update(index, { font_size: Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, Math.round(fontSize * ratio))) });
};

const endResize = () => {
  resize = null;
};

interface RotateState {
  index: number;
  centerX: number;
  centerY: number;
}
let rotating: RotateState | null = null;

const onRotateDown = (event: PointerEvent, index: number) => {
  if (!canvas.value) return;
  const target = event.currentTarget as HTMLElement;
  const rect = (target.parentElement as HTMLElement).getBoundingClientRect();
  rotating = { index, centerX: rect.left + rect.width / 2, centerY: rect.top + rect.height / 2 };
  target.setPointerCapture(event.pointerId);
};

const onRotateMove = (event: PointerEvent) => {
  if (!rotating) return;
  const { index, centerX, centerY } = rotating;
  let degrees = Math.atan2(event.clientY - centerY, event.clientX - centerX) * RADIANS_TO_DEGREES + 90;
  if (degrees > 180) degrees -= 360;
  if (event.shiftKey) degrees = Math.round(degrees / ROTATION_STEP) * ROTATION_STEP;
  update(index, { rotation: Math.round(degrees) });
};

const endRotate = () => {
  rotating = null;
};

const fieldLabel = (field: string) => t(`schoolCertificateTemplates.fields.${field}`);
const sampleText = (field: string) => t(`schoolCertificateTemplates.sample.${field}`);

const isTextElement = (element: LayoutElement) => !!element.text || !element.field;
const TEXT_LABEL_LENGTH = 24;
const elementLabel = (element: LayoutElement) => {
  if (kindOf(element) === 'image') {
    return isDynamicImageField(element.field) ? fieldLabel(element.field as string) : label('imageElement');
  }
  return isTextElement(element)
    ? (element.text?.trim().slice(0, TEXT_LABEL_LENGTH) || label('textElement'))
    : fieldLabel(element.field as string);
};
const elementPreview = (element: LayoutElement) => (isTextElement(element)
  ? (element.text || label('textElement'))
  : sampleText(element.field as string));

const contentKind = (element: LayoutElement) => {
  if (kindOf(element) === 'image' && !isDynamicImageField(element.field)) return 'image';
  return isTextElement(element) ? 'text' : 'field';
};

const setContentKind = (kind: string) => {
  const previous = kindOf(current.value);
  const resetSize = previous === 'text' ? {} : { width: null, height: null };
  if (kind === 'text') update(selected.value, { field: null, text: current.value?.text ?? '', type: 'text', ...NO_IMAGE, ...resetSize });
  else if (kind === 'image') update(selected.value, { field: null, text: null, type: 'image', width: current.value?.width ?? IMAGE_DEFAULT_SIZE, height: current.value?.height ?? IMAGE_DEFAULT_SIZE });
  else update(selected.value, { field: 'student_name', text: null, type: 'text', ...NO_IMAGE, ...resetSize });
};

const NO_IMAGE = { image_file: null, image_file_id: null, image_preview: null };

const onImagePicked = (files: File[]) => {
  const file = files[0];
  if (!file) {
    const preview = current.value?.image_preview;
    if (preview) URL.revokeObjectURL(preview);
    update(selected.value, NO_IMAGE);
    return;
  }
  const previous = current.value?.image_preview;
  if (previous) URL.revokeObjectURL(previous);
  update(selected.value, { image_file: file, image_file_id: null, image_preview: URL.createObjectURL(file) });
};

const setField = (field: LayoutElement['field']) => {
  const type = elementTypeForField(field);
  const sizePatch = isDynamicImageField(field)
    ? { width: current.value?.width ?? 210, height: current.value?.height ?? 105 }
    : (type === kindOf(current.value) ? {} : { width: null, height: null });
  update(selected.value, { field, type, ...NO_IMAGE, ...sizePatch });
};

const { width: canvasPixelWidth } = useElementSize(canvas);
const scale = computed(() => (canvasPixelWidth.value > 0 ? canvasPixelWidth.value / props.canvasWidth : 0));

const DEJAVU_SANS = "'DejaVu Sans', Verdana, sans-serif";
const DEJAVU_SERIF = "'DejaVu Serif', Georgia, serif";
const LIBERATION_SANS = "'Liberation Sans', Arial, Helvetica, sans-serif";
const FONT_FAMILY_CSS: Record<string, string> = {
  serif: DEJAVU_SERIF,
  'sans-serif': DEJAVU_SANS,
  monospace: "'DejaVu Sans Mono', Consolas, monospace",
  times: "'Liberation Serif', 'Times New Roman', Times, serif",
  arial: LIBERATION_SANS,
  georgia: DEJAVU_SERIF,
  helvetica: LIBERATION_SANS,
  inter: DEJAVU_SANS,
  poppins: DEJAVU_SANS,
};

const familyOptions = computed(() => CERTIFICATE_FONT_FAMILIES.filter((family) => !CERTIFICATE_LEGACY_FONT_FAMILIES.includes(family) || family === current.value?.font_family));

const ALIGN_SHIFT: Record<string, string> = { center: 'translateX(-50%)', right: 'translateX(-100%)' };
const px = (value: number) => `${value * scale.value}px`;

const transformOf = (element: LayoutElement) => [
  ALIGN_SHIFT[element.text_align ?? CERTIFICATE_DEFAULTS.text_align],
  element.rotation ? `rotate(${element.rotation}deg)` : '',
].filter(Boolean).join(' ') || undefined;

const elementStyle = (element: LayoutElement) => {
  const base = {
    left: `${(element.x / props.canvasWidth) * 100}%`,
    top: `${(element.y / props.canvasHeight) * 100}%`,
    transform: transformOf(element),
  };
  const kind = kindOf(element);
  if (kind === 'qr_code') return base;
  if (kind === 'image') return { ...base, width: px(element.width ?? CERTIFICATE_DEFAULTS.object_size), height: px(element.height ?? CERTIFICATE_DEFAULTS.object_size) };
  return {
    ...base,
    fontSize: px(element.font_size ?? CERTIFICATE_DEFAULTS.font_size),
    fontFamily: FONT_FAMILY_CSS[element.font_family ?? CERTIFICATE_DEFAULTS.font_family],
    fontWeight: element.font_weight === 'bold' ? 'bold' : 'normal',
    textDecoration: element.text_decoration === 'underline' ? 'underline' : undefined,
    color: element.color || CERTIFICATE_DEFAULTS.color,
    lineHeight: 1.25,
    width: element.width ? px(element.width) : undefined,
    maxWidth: element.max_width ? px(element.max_width) : undefined,
  };
};

const qrStyle = (element: LayoutElement) => ({
  width: px(element.width ?? CERTIFICATE_DEFAULTS.object_size),
  height: px(element.height ?? CERTIFICATE_DEFAULTS.object_size),
});
</script>

<template>
  <div class="space-y-4 xl:grid xl:grid-cols-5 xl:gap-6 xl:space-y-0">
    <div class="space-y-2 xl:col-span-3">
      <p class="text-xs text-slate-500">{{ label('hint') }}</p>

      <div
        ref="canvas"
        class="relative w-full overflow-hidden rounded-md border bg-slate-100 select-none"
        :style="{ aspectRatio: `${canvasWidth} / ${canvasHeight}` }"
      >
        <img v-if="backgroundUrl" :src="backgroundUrl" alt="" class="absolute inset-0 w-full h-full" draggable="false" />
        <p v-else class="absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-slate-400">
          {{ label('noBackgroundPreview') }}
        </p>
        <div
          v-for="(element, index) in elements"
          :key="index"
          role="button"
          tabindex="0"
          :aria-label="elementLabel(element)"
          class="absolute cursor-grab touch-none break-words outline outline-1 outline-dashed focus:outline-2 focus:outline-solid focus:outline-teal-600 active:cursor-grabbing before:absolute before:-inset-2"
          :class="selected === index ? 'z-10 bg-teal-100/40 outline-2 outline-solid outline-teal-600' : 'outline-slate-400'"
          :style="elementStyle(element)"
          @pointerdown="onPointerDown($event, index)"
          @pointermove="onPointerMove($event, index)"
          @pointerup="endDrag"
          @pointercancel="endDrag"
        >
          <span v-if="kindOf(element) === 'qr_code'" class="flex items-center justify-center bg-white text-slate-700" :style="qrStyle(element)">
            <QrCode class="w-3/4 h-3/4" />
          </span>
          <template v-else-if="kindOf(element) === 'image'">
            <img v-if="element.image_preview" :src="element.image_preview" alt="" class="size-full object-contain" draggable="false" />
            <span v-else-if="isDynamicImageField(element.field)" class="flex size-full items-center justify-center bg-white/80 px-1 text-center text-xs italic text-slate-500">{{ fieldLabel(element.field as string) }}</span>
            <span v-else class="flex size-full items-center justify-center bg-white text-slate-400"><ImageIcon class="w-1/2 h-1/2" /></span>
          </template>
          <template v-else>{{ elementPreview(element) }}</template>
          <template v-if="selected === index">
            <span
              class="absolute -bottom-2 -right-2 size-3 cursor-nwse-resize rounded-sm border border-teal-600 bg-white"
              @pointerdown.stop="onResizeDown($event, index)"
              @pointermove.stop="onResizeMove"
              @pointerup.stop="endResize"
              @pointercancel.stop="endResize"
            />
            <span
              class="absolute -top-6 left-1/2 flex size-4 -translate-x-1/2 cursor-grab items-center justify-center rounded-full border border-teal-600 bg-white text-teal-700"
              :title="label('rotateHandle')"
              @pointerdown.stop="onRotateDown($event, index)"
              @pointermove.stop="onRotateMove"
              @pointerup.stop="endRotate"
              @pointercancel.stop="endRotate"
            >
              <RotateCw class="size-3" />
            </span>
          </template>
        </div>
      </div>
    </div>

    <div class="space-y-4 xl:col-span-2">
      <div class="flex flex-wrap gap-2">
        <Button
          v-for="(element, index) in elements"
          :key="index"
          type="button"
          size="sm"
          :variant="selected === index ? 'navy' : 'outline'"
          @click="selected = index"
        >
          {{ index + 1 }}. {{ elementLabel(element) }}
        </Button>
        <Button type="button" size="sm" variant="outline" @click="addElement">
          <Plus class="w-4 h-4" />
          {{ label('addElement') }}
        </Button>
      </div>

      <div v-if="current" :key="selected" class="space-y-4 rounded-md border border-teal-600 p-4">
        <div class="flex items-center justify-between">
          <h4 class="text-sm font-semibold text-navy-internity">{{ t('schoolCertificateTemplates.editor.element', { number: selected + 1 }) }}</h4>
          <Button type="button" variant="destructive" size="icon" :disabled="elements.length <= 1" :title="label('removeElement')" @click="removeElement(selected)">
            <Trash2 class="w-4 h-4" />
          </Button>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <h5 class="col-span-2 text-xs font-semibold text-slate-500">{{ label('groups.content') }}</h5>
          <div class="col-span-2 space-y-2">
            <Label>{{ label('contentKind') }}</Label>
            <Select :model-value="contentKind(current)" @update:model-value="(v) => setContentKind(String(v))">
              <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="field">{{ label('kindField') }}</SelectItem>
                <SelectItem value="text">{{ label('kindText') }}</SelectItem>
                <SelectItem value="image">{{ label('kindImage') }}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div v-if="isStaticImage" class="col-span-2 space-y-2">
            <Label>{{ label('image.file') }}</Label>
            <ImageAttachmentPicker
              :model-value="current.image_file ? [current.image_file] : []"
              accept=".png,.jpg,.jpeg"
              :hint="label('image.hint')"
              :max-files="1"
              @update:model-value="onImagePicked"
            />
            <p v-if="!current.image_file && current.image_file_id" class="text-xs text-slate-500">{{ label('image.saved') }}</p>
          </div>
          <div v-else-if="isTextElement(current)" class="col-span-2 space-y-2">
            <Label>{{ label('text') }}</Label>
            <Textarea maxlength="500" :model-value="current.text ?? ''" @update:model-value="(v) => update(selected, { text: String(v) })" />
            <p class="text-xs text-slate-500">{{ label('textHint') }}</p>
          </div>
          <div v-else class="col-span-2 space-y-2">
            <Label>{{ label('field') }}</Label>
            <Select :model-value="current.field ?? undefined" @update:model-value="(v) => setField(v as LayoutElement['field'])">
              <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem v-for="field in CERTIFICATE_TEMPLATE_FIELDS" :key="field" :value="field">{{ fieldLabel(field) }}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <h5 class="col-span-2 border-t pt-4 text-xs font-semibold text-slate-500">{{ label('groups.position') }}</h5>
          <div class="space-y-2">
            <Label>{{ label('x') }}</Label>
            <Input type="number" inputmode="numeric" min="0" :model-value="current.x" @update:model-value="(v) => update(selected, { x: Number(v) })" />
          </div>
          <div class="space-y-2">
            <Label>{{ label('y') }}</Label>
            <Input type="number" inputmode="numeric" min="0" :model-value="current.y" @update:model-value="(v) => update(selected, { y: Number(v) })" />
          </div>
          <div class="col-span-2 space-y-2">
            <Label>{{ label('rotation') }}</Label>
            <Input
              type="number"
              inputmode="numeric"
              :min="-CERTIFICATE_ROTATION_LIMIT"
              :max="CERTIFICATE_ROTATION_LIMIT"
              placeholder="0"
              :model-value="current.rotation ?? ''"
              @update:model-value="(v) => update(selected, { rotation: toNumber(v) })"
            />
            <p class="text-xs text-slate-500">{{ label('rotationHint') }}</p>
          </div>

          <template v-if="!isQr && !isImage">
            <h5 class="col-span-2 border-t pt-4 text-xs font-semibold text-slate-500">{{ label('groups.font') }}</h5>
            <div class="space-y-2">
              <Label>{{ label('fontSize') }}</Label>
              <Input type="number" inputmode="numeric" min="6" max="120" :placeholder="t('schoolCertificateTemplates.editor.defaultOption', { value: CERTIFICATE_DEFAULTS.font_size })" :model-value="current.font_size ?? ''" @update:model-value="(v) => update(selected, { font_size: toNumber(v) })" />
            </div>
            <div class="space-y-2">
              <Label>{{ label('color') }}</Label>
              <div class="flex gap-2">
                <input type="color" class="h-9 w-10 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-1" :value="colorValue(current.color)" @input="onColorPicked" />
                <Input :placeholder="CERTIFICATE_DEFAULTS.color" :model-value="current.color ?? ''" @update:model-value="(v) => update(selected, { color: String(v) || null })" />
              </div>
            </div>

            <div class="space-y-2">
              <Label>{{ label('fontWeight') }}</Label>
              <Select :model-value="current.font_weight ?? UNSET" @update:model-value="(v) => update(selected, { font_weight: toChoice(v) })">
                <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem :value="UNSET">{{ defaultLabel(`schoolCertificateTemplates.fontWeight.${CERTIFICATE_DEFAULTS.font_weight}`) }}</SelectItem>
                  <SelectItem v-for="weight in weightOptions" :key="weight" :value="weight">{{ t(`schoolCertificateTemplates.fontWeight.${weight}`) }}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div class="space-y-2">
              <Label>{{ label('fontFamily') }}</Label>
              <Select :model-value="current.font_family ?? UNSET" @update:model-value="(v) => update(selected, { font_family: toChoice(v) })">
                <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem :value="UNSET">{{ defaultLabel(`schoolCertificateTemplates.fontFamily.${CERTIFICATE_DEFAULTS.font_family}`) }}</SelectItem>
                  <SelectItem v-for="family in familyOptions" :key="family" :value="family">{{ t(`schoolCertificateTemplates.fontFamily.${family}`) }}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div class="col-span-2 space-y-2">
              <Label>{{ label('textDecoration') }}</Label>
              <Select :model-value="current.text_decoration ?? UNSET" @update:model-value="(v) => update(selected, { text_decoration: toChoice(v) })">
                <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem :value="UNSET">{{ defaultLabel('schoolCertificateTemplates.textDecoration.none') }}</SelectItem>
                  <SelectItem v-for="decoration in CERTIFICATE_TEXT_DECORATIONS" :key="decoration" :value="decoration">{{ t(`schoolCertificateTemplates.textDecoration.${decoration}`) }}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <h5 class="col-span-2 border-t pt-4 text-xs font-semibold text-slate-500">{{ label('groups.textWidth') }}</h5>
            <div class="space-y-2">
              <Label>{{ label('fixedWidth') }}</Label>
              <Input type="number" inputmode="numeric" min="10" :placeholder="label('autoWidth')" :model-value="current.width ?? ''" @update:model-value="(v) => update(selected, { width: toNumber(v) })" />
            </div>
            <div class="space-y-2">
              <Label>{{ label('maxWidth') }}</Label>
              <Input type="number" inputmode="numeric" min="10" :placeholder="label('autoWidth')" :model-value="current.max_width ?? ''" @update:model-value="(v) => update(selected, { max_width: toNumber(v) })" />
            </div>
            <p class="col-span-2 -mt-2 text-xs text-slate-500">{{ label('textWidthHint') }}</p>
          </template>

          <template v-else>
            <h5 class="col-span-2 border-t pt-4 text-xs font-semibold text-slate-500">{{ label(isImage ? 'groups.image' : 'groups.qr') }}</h5>
            <div class="space-y-2">
              <Label>{{ label('width') }}</Label>
              <Input type="number" inputmode="numeric" min="10" :placeholder="String(CERTIFICATE_DEFAULTS.object_size)" :model-value="current.width ?? ''" @update:model-value="(v) => update(selected, { width: toNumber(v) })" />
            </div>
            <div class="space-y-2">
              <Label>{{ label('height') }}</Label>
              <Input type="number" inputmode="numeric" min="10" :placeholder="String(CERTIFICATE_DEFAULTS.object_size)" :model-value="current.height ?? ''" @update:model-value="(v) => update(selected, { height: toNumber(v) })" />
            </div>
          </template>

          <h5 class="col-span-2 border-t pt-4 text-xs font-semibold text-slate-500">{{ label('groups.align') }}</h5>
          <div class="col-span-2 space-y-2">
            <Label>{{ label('textAlign') }}</Label>
            <Select :model-value="current.text_align ?? UNSET" @update:model-value="(v) => update(selected, { text_align: toChoice(v) })">
              <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem :value="UNSET">{{ defaultLabel(`schoolCertificateTemplates.textAlign.${CERTIFICATE_DEFAULTS.text_align}`) }}</SelectItem>
                <SelectItem v-for="align in CERTIFICATE_TEXT_ALIGNS" :key="align" :value="align">{{ t(`schoolCertificateTemplates.textAlign.${align}`) }}</SelectItem>
              </SelectContent>
            </Select>
            <p class="text-xs text-slate-500">{{ label('textAlignHint') }}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
