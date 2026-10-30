<script setup lang="ts">
import { computed, ref } from 'vue';
import { useElementSize } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ClipboardPaste, Copy, CopyPlus, Plus, QrCode, Trash2 } from 'lucide-vue-next';
import { computeSnap } from '@/lib/canvasSnap';
import type { SnapBox, SnapGap, SnapGuide } from '@/lib/canvasSnap';
import {
  CERTIFICATE_DEFAULTS, CERTIFICATE_FONT_FAMILIES, CERTIFICATE_FONT_WEIGHTS, CERTIFICATE_LEGACY_FONT_FAMILIES,
  CERTIFICATE_TEMPLATE_FIELDS, CERTIFICATE_TEXT_ALIGNS,
} from '@/types/School/CertificateTemplates/certificateTemplate';
import type { LayoutElement } from '@/types/School/CertificateTemplates/certificateTemplate';

const props = defineProps<{
  canvasWidth: number;
  canvasHeight: number;
  backgroundUrl: string | null;
}>();

const elements = defineModel<LayoutElement[]>({ required: true });

const { t } = useI18n();
const UNSET = 'unset';

const canvas = ref<HTMLElement | null>(null);
const selected = ref(0);

const current = computed(() => elements.value[selected.value]);
const isQr = computed(() => current.value?.field === 'verification_qr');

/** DomPDF tidak mengenal `font-weight: semibold` sehingga tampil normal; pilihan itu hanya ditampilkan untuk template lama yang sudah memakainya. */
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

/** Elemen baru diletakkan di tengah kanvas supaya tidak tertutup elemen lain di pojok. */
const addElement = () => {
  const next = [...elements.value, { field: 'student_name' as const, x: Math.round(props.canvasWidth * 0.4), y: Math.round(props.canvasHeight * 0.45) }];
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

/** Ukuran kotak elemen yang sebenarnya tampil (sudah termasuk geseran rata tengah/kanan), dalam satuan kanvas desain. */
const measure = (node: Element): SnapBox => {
  const canvasRect = (canvas.value as HTMLElement).getBoundingClientRect();
  const rect = node.getBoundingClientRect();
  const ratio = props.canvasWidth / canvasRect.width;
  return { left: (rect.left - canvasRect.left) * ratio, top: (rect.top - canvasRect.top) * ratio, width: rect.width * ratio, height: rect.height * ratio };
};

const SNAP_DISTANCE_PX = 6;
const guides = ref<SnapGuide[]>([]);
const gaps = ref<SnapGap[]>([]);
const hud = ref<{ left: number; top: number; text: string } | null>(null);

interface DragState {
  origin: { x: number; y: number };
  /** Selisih titik sentuh dengan pojok elemen, supaya elemen tidak melompat ke bawah jari saat mulai digeser. */
  grab: { x: number; y: number };
  box: SnapBox;
  others: SnapBox[];
}
let drag: DragState | null = null;

const onPointerDown = (event: PointerEvent, index: number) => {
  selected.value = index;
  if (!canvas.value) return;
  const point = toCanvasPoint(event);
  const element = elements.value[index];
  const target = event.currentTarget as HTMLElement;
  drag = {
    origin: { x: element.x, y: element.y },
    grab: { x: element.x - point.x, y: element.y - point.y },
    box: measure(target),
    others: Array.from(canvas.value.querySelectorAll('[data-element-index]')).filter((node) => node !== target).map(measure),
  };
  target.setPointerCapture(event.pointerId);
};

/** Tahan Alt untuk menggeser bebas tanpa garis bantu. */
const onPointerMove = (event: PointerEvent, index: number) => {
  if (!drag || !(event.currentTarget as HTMLElement).hasPointerCapture(event.pointerId) || !canvas.value) return;
  const point = toCanvasPoint(event);
  let x = clamp(point.x + drag.grab.x, props.canvasWidth);
  let y = clamp(point.y + drag.grab.y, props.canvasHeight);

  if (event.altKey || scale.value === 0) {
    guides.value = [];
    gaps.value = [];
  } else {
    const moving = { ...drag.box, left: drag.box.left + x - drag.origin.x, top: drag.box.top + y - drag.origin.y };
    const snap = computeSnap(moving, drag.others, { width: props.canvasWidth, height: props.canvasHeight }, SNAP_DISTANCE_PX / scale.value);
    x = clamp(x + snap.dx, props.canvasWidth);
    y = clamp(y + snap.dy, props.canvasHeight);
    guides.value = snap.guides;
    gaps.value = snap.gaps;
  }
  update(index, { x, y });
};

const endDrag = () => {
  drag = null;
  guides.value = [];
  gaps.value = [];
};

const MIN_ELEMENT_SIZE = 10;
const MIN_FONT_SIZE = 6;
const MAX_FONT_SIZE = 120;
const DEFAULT_QR_SIZE = 120;

interface ResizeState {
  index: number;
  startX: number;
  box: SnapBox;
  fontSize: number;
  qr: { width: number; height: number };
}
let resize: ResizeState | null = null;

/** Pegangan di pojok kanan bawah: teks diubah lewat ukuran huruf, kode QR lewat lebar dan tinggi. */
const onResizeDown = (event: PointerEvent, index: number) => {
  if (!canvas.value) return;
  const target = event.currentTarget as HTMLElement;
  const element = elements.value[index];
  resize = {
    index,
    startX: toCanvasPoint(event).x,
    box: measure(target.parentElement as HTMLElement),
    fontSize: element.font_size ?? CERTIFICATE_DEFAULTS.font_size,
    qr: { width: element.width ?? DEFAULT_QR_SIZE, height: element.height ?? DEFAULT_QR_SIZE },
  };
  target.setPointerCapture(event.pointerId);
};

const onResizeMove = (event: PointerEvent) => {
  if (!resize || !canvas.value) return;
  const { index, startX, box, fontSize, qr } = resize;
  const ratio = Math.max(0.1, (box.width + toCanvasPoint(event).x - startX) / (box.width || 1));

  if (elements.value[index].field === 'verification_qr') {
    const width = Math.max(MIN_ELEMENT_SIZE, Math.round(qr.width * ratio));
    const height = Math.max(MIN_ELEMENT_SIZE, Math.round(qr.height * ratio));
    update(index, { width, height });
    hud.value = { left: box.left, top: box.top + height, text: t('schoolCertificateTemplates.editor.hudQr', { width, height }) };
    return;
  }

  const size = Math.min(MAX_FONT_SIZE, Math.max(MIN_FONT_SIZE, Math.round(fontSize * ratio)));
  const effectiveRatio = size / fontSize;
  update(index, { font_size: size });
  hud.value = {
    left: box.left,
    top: box.top + box.height * effectiveRatio,
    text: t('schoolCertificateTemplates.editor.hudText', { width: Math.round(box.width * effectiveRatio), height: Math.round(box.height * effectiveRatio), size }),
  };
};

const endResize = () => {
  resize = null;
  hud.value = null;
};

const clipboard = ref<LayoutElement | null>(null);
const COPY_OFFSET = 20;

/** Salinan digeser sedikit supaya tidak menumpuk persis di atas aslinya. */
const insertCopy = (source: LayoutElement) => {
  const copy = { ...source, x: clamp(source.x + COPY_OFFSET, props.canvasWidth), y: clamp(source.y + COPY_OFFSET, props.canvasHeight) };
  const next = [...elements.value, copy];
  elements.value = next;
  selected.value = next.length - 1;
  return copy;
};

const copyElement = (index: number) => {
  clipboard.value = { ...elements.value[index] };
};

const pasteElement = () => {
  if (clipboard.value) clipboard.value = insertCopy(clipboard.value);
};

const duplicateElement = (index: number) => {
  insertCopy(elements.value[index]);
};

const NUDGE: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

const onKeyDown = (event: KeyboardEvent, index: number) => {
  if (event.ctrlKey || event.metaKey) {
    const shortcuts: Record<string, () => void> = { c: () => copyElement(index), v: pasteElement, d: () => duplicateElement(index) };
    const run = shortcuts[event.key.toLowerCase()];
    if (!run) return;
    event.preventDefault();
    run();
    return;
  }
  if (event.key === 'Delete') {
    if (elements.value.length > 1) removeElement(index);
    return;
  }
  const direction = NUDGE[event.key];
  if (!direction) return;
  event.preventDefault();
  const step = event.shiftKey ? 10 : 1;
  update(index, {
    x: clamp(elements.value[index].x + direction[0] * step, props.canvasWidth),
    y: clamp(elements.value[index].y + direction[1] * step, props.canvasHeight),
  });
};

const fieldLabel = (field: string) => t(`schoolCertificateTemplates.fields.${field}`);
const sampleText = (field: string) => t(`schoolCertificateTemplates.sample.${field}`);

/** Backend mendahulukan `text` bila ada; elemen tanpa `field` selalu berupa teks bebas. */
const isTextElement = (element: LayoutElement) => !!element.text || !element.field;
const TEXT_LABEL_LENGTH = 24;
const elementLabel = (element: LayoutElement) => (isTextElement(element)
  ? (element.text?.trim().slice(0, TEXT_LABEL_LENGTH) || t('schoolCertificateTemplates.editor.textElement'))
  : fieldLabel(element.field as string));
const elementPreview = (element: LayoutElement) => (isTextElement(element)
  ? (element.text || t('schoolCertificateTemplates.editor.textElement'))
  : sampleText(element.field as string));

const setContentKind = (kind: string) => {
  if (kind === 'text') update(selected.value, { field: null, text: current.value?.text ?? '' });
  else update(selected.value, { field: 'student_name', text: null });
};

/**
 * Pratinjau mengikuti PDF di backend (pdf/canvas_certificate): ukuran huruf dan lebar diskalakan terhadap kanvas.
 * Seperti di PDF, titik X untuk rata Tengah adalah titik tengah elemen dan untuk rata Kanan adalah tepi kanannya.
 */
const { width: canvasPixelWidth } = useElementSize(canvas);
const scale = computed(() => (canvasPixelWidth.value > 0 ? canvasPixelWidth.value / props.canvasWidth : 0));

/** DomPDF hanya punya Times, Helvetica, dan Courier; Arial dan Georgia tampil sebagai Times di PDF, jadi pratinjau meniru itu. */
const FONT_FAMILY_CSS: Record<string, string> = {
  serif: "'Times New Roman', Times, serif",
  'sans-serif': 'Helvetica, Arial, sans-serif',
  monospace: "'Courier New', Courier, monospace",
  times: "'Times New Roman', Times, serif",
  arial: "'Times New Roman', Times, serif",
  georgia: "'Times New Roman', Times, serif",
  helvetica: 'Helvetica, Arial, sans-serif',
};

/** Pilihan font lama tetap ditampilkan hanya untuk template yang sudah memakainya. */
const familyOptions = computed(() => CERTIFICATE_FONT_FAMILIES.filter((family) => !CERTIFICATE_LEGACY_FONT_FAMILIES.includes(family) || family === current.value?.font_family));
const ALIGN_SHIFT: Record<string, string> = { center: 'translateX(-50%)', right: 'translateX(-100%)' };
const elementStyle = (element: LayoutElement) => {
  const base = {
    left: `${(element.x / props.canvasWidth) * 100}%`,
    top: `${(element.y / props.canvasHeight) * 100}%`,
    transform: ALIGN_SHIFT[element.text_align ?? CERTIFICATE_DEFAULTS.text_align],
  };
  if (element.field === 'verification_qr') return base;
  return {
    ...base,
    fontSize: `${(element.font_size ?? CERTIFICATE_DEFAULTS.font_size) * scale.value}px`,
    fontFamily: FONT_FAMILY_CSS[element.font_family ?? CERTIFICATE_DEFAULTS.font_family],
    fontWeight: element.font_weight === 'bold' ? 'bold' : 'normal',
    color: element.color || CERTIFICATE_DEFAULTS.color,
    lineHeight: 1.2,
    maxWidth: element.max_width ? `${element.max_width * scale.value}px` : undefined,
  };
};

const qrStyle = (element: LayoutElement) => ({
  width: `${(element.width ?? DEFAULT_QR_SIZE) * scale.value}px`,
  height: `${(element.height ?? DEFAULT_QR_SIZE) * scale.value}px`,
});
</script>

<template>
  <div class="space-y-4 xl:grid xl:grid-cols-5 xl:gap-6 xl:space-y-0">
    <div class="space-y-2 xl:col-span-3">
      <p class="text-xs text-slate-500">{{ t('schoolCertificateTemplates.editor.hint') }}</p>

      <div
        ref="canvas"
        class="relative w-full overflow-hidden rounded-md border bg-slate-100 select-none"
        :style="{ aspectRatio: `${canvasWidth} / ${canvasHeight}` }"
      >
        <img v-if="backgroundUrl" :src="backgroundUrl" alt="" class="absolute inset-0 w-full h-full" draggable="false" />
        <p v-else class="absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-slate-400">
          {{ t('schoolCertificateTemplates.editor.noBackgroundPreview') }}
        </p>
        <div
          v-for="(element, index) in elements"
          :key="index"
          role="button"
          tabindex="0"
          :aria-label="elementLabel(element)"
          class="absolute cursor-grab touch-none whitespace-nowrap outline outline-1 outline-dashed focus:outline-2 focus:outline-solid focus:outline-teal-600 active:cursor-grabbing before:absolute before:-inset-2"
          :class="selected === index ? 'z-10 bg-teal-100/40 outline-2 outline-solid outline-teal-600' : 'outline-slate-400'"
          :style="elementStyle(element)"
          :data-element-index="index"
          @pointerdown="onPointerDown($event, index)"
          @pointermove="onPointerMove($event, index)"
          @pointerup="endDrag"
          @pointercancel="endDrag"
          @keydown="onKeyDown($event, index)"
        >
          <span v-if="element.field === 'verification_qr'" class="flex items-center justify-center bg-white text-slate-700" :style="qrStyle(element)">
            <QrCode class="w-3/4 h-3/4" />
          </span>
          <template v-else>{{ elementPreview(element) }}</template>
          <span
            v-if="selected === index"
            class="absolute -bottom-2 -right-2 size-3 cursor-nwse-resize rounded-sm border border-teal-600 bg-white"
            @pointerdown.stop="onResizeDown($event, index)"
            @pointermove.stop="onResizeMove"
            @pointerup.stop="endResize"
            @pointercancel.stop="endResize"
          />
        </div>

        <div
          v-for="guide in guides"
          :key="`guide-${guide.axis}-${guide.position}`"
          class="pointer-events-none absolute z-20 bg-violet-500"
          :class="guide.axis === 'x' ? 'inset-y-0 w-px' : 'inset-x-0 h-px'"
          :style="guide.axis === 'x' ? { left: `${(guide.position / canvasWidth) * 100}%` } : { top: `${(guide.position / canvasHeight) * 100}%` }"
        />
        <div
          v-for="gap in gaps"
          :key="`gap-${gap.axis}-${gap.from}`"
          class="pointer-events-none absolute z-20 bg-fuchsia-500"
          :class="gap.axis === 'x' ? 'h-px' : 'w-px'"
          :style="gap.axis === 'x'
            ? { left: `${(gap.from / canvasWidth) * 100}%`, width: `${((gap.to - gap.from) / canvasWidth) * 100}%`, top: `${(gap.cross / canvasHeight) * 100}%` }
            : { top: `${(gap.from / canvasHeight) * 100}%`, height: `${((gap.to - gap.from) / canvasHeight) * 100}%`, left: `${(gap.cross / canvasWidth) * 100}%` }"
        >
          <span class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-sm bg-fuchsia-500 px-1 text-xs font-semibold text-white">{{ Math.round(gap.to - gap.from) }}</span>
        </div>
        <p
          v-if="hud"
          class="pointer-events-none absolute z-30 translate-y-2 whitespace-nowrap rounded-md bg-slate-800 px-2 py-1 text-xs text-white"
          :style="{ left: `${(hud.left / canvasWidth) * 100}%`, top: `${(hud.top / canvasHeight) * 100}%` }"
        >
          {{ hud.text }}
        </p>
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
          {{ t('schoolCertificateTemplates.editor.addElement') }}
        </Button>
      </div>

      <div v-if="current" :key="selected" class="space-y-4 rounded-md border border-teal-600 p-4">
        <div class="flex items-center justify-between">
          <h4 class="text-sm font-semibold text-navy-internity">{{ t('schoolCertificateTemplates.editor.element', { number: selected + 1 }) }}</h4>
          <div class="flex gap-2">
            <Button type="button" variant="outline" size="icon" :title="t('schoolCertificateTemplates.editor.copy')" @click="copyElement(selected)">
              <Copy class="w-4 h-4" />
            </Button>
            <Button type="button" variant="outline" size="icon" :disabled="!clipboard" :title="t('schoolCertificateTemplates.editor.paste')" @click="pasteElement">
              <ClipboardPaste class="w-4 h-4" />
            </Button>
            <Button type="button" variant="outline" size="icon" :title="t('schoolCertificateTemplates.editor.duplicate')" @click="duplicateElement(selected)">
              <CopyPlus class="w-4 h-4" />
            </Button>
            <Button type="button" variant="destructive" size="icon" :disabled="elements.length <= 1" :title="t('schoolCertificateTemplates.editor.removeElement')" @click="removeElement(selected)">
              <Trash2 class="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-4">
          <h5 class="col-span-2 text-xs font-semibold text-slate-500">{{ t('schoolCertificateTemplates.editor.groups.content') }}</h5>
          <div class="col-span-2 space-y-2">
            <Label>{{ t('schoolCertificateTemplates.editor.contentKind') }}</Label>
            <Select :model-value="isTextElement(current) ? 'text' : 'field'" @update:model-value="(v) => setContentKind(String(v))">
              <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="field">{{ t('schoolCertificateTemplates.editor.kindField') }}</SelectItem>
                <SelectItem value="text">{{ t('schoolCertificateTemplates.editor.kindText') }}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div v-if="isTextElement(current)" class="col-span-2 space-y-2">
            <Label>{{ t('schoolCertificateTemplates.editor.text') }}</Label>
            <Textarea maxlength="500" :model-value="current.text ?? ''" @update:model-value="(v) => update(selected, { text: String(v) })" />
            <p class="text-xs text-slate-500">{{ t('schoolCertificateTemplates.editor.textHint') }}</p>
          </div>
          <div v-else class="col-span-2 space-y-2">
            <Label>{{ t('schoolCertificateTemplates.editor.field') }}</Label>
            <Select :model-value="current.field ?? undefined" @update:model-value="(v) => update(selected, { field: v as LayoutElement['field'] })">
              <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem v-for="field in CERTIFICATE_TEMPLATE_FIELDS" :key="field" :value="field">{{ fieldLabel(field) }}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <h5 class="col-span-2 border-t pt-4 text-xs font-semibold text-slate-500">{{ t('schoolCertificateTemplates.editor.groups.position') }}</h5>
          <div class="space-y-2">
            <Label>{{ t('schoolCertificateTemplates.editor.x') }}</Label>
            <Input type="number" inputmode="numeric" min="0" :model-value="current.x" @update:model-value="(v) => update(selected, { x: Number(v) })" />
          </div>
          <div class="space-y-2">
            <Label>{{ t('schoolCertificateTemplates.editor.y') }}</Label>
            <Input type="number" inputmode="numeric" min="0" :model-value="current.y" @update:model-value="(v) => update(selected, { y: Number(v) })" />
          </div>

          <template v-if="!isQr">
            <h5 class="col-span-2 border-t pt-4 text-xs font-semibold text-slate-500">{{ t('schoolCertificateTemplates.editor.groups.font') }}</h5>
            <div class="space-y-2">
              <Label>{{ t('schoolCertificateTemplates.editor.fontSize') }}</Label>
              <Input type="number" inputmode="numeric" min="6" max="120" :placeholder="t('schoolCertificateTemplates.editor.defaultOption', { value: CERTIFICATE_DEFAULTS.font_size })" :model-value="current.font_size ?? ''" @update:model-value="(v) => update(selected, { font_size: toNumber(v) })" />
            </div>
            <div class="space-y-2">
              <Label>{{ t('schoolCertificateTemplates.editor.color') }}</Label>
              <div class="flex gap-2">
                <input type="color" class="h-9 w-10 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-1" :value="colorValue(current.color)" @input="onColorPicked" />
                <Input :placeholder="CERTIFICATE_DEFAULTS.color" :model-value="current.color ?? ''" @update:model-value="(v) => update(selected, { color: String(v) || null })" />
              </div>
            </div>

            <div class="space-y-2">
              <Label>{{ t('schoolCertificateTemplates.editor.fontWeight') }}</Label>
              <Select :model-value="current.font_weight ?? UNSET" @update:model-value="(v) => update(selected, { font_weight: toChoice(v) })">
                <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem :value="UNSET">{{ defaultLabel(`schoolCertificateTemplates.fontWeight.${CERTIFICATE_DEFAULTS.font_weight}`) }}</SelectItem>
                  <SelectItem v-for="weight in weightOptions" :key="weight" :value="weight">{{ t(`schoolCertificateTemplates.fontWeight.${weight}`) }}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div class="space-y-2">
              <Label>{{ t('schoolCertificateTemplates.editor.fontFamily') }}</Label>
              <Select :model-value="current.font_family ?? UNSET" @update:model-value="(v) => update(selected, { font_family: toChoice(v) })">
                <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem :value="UNSET">{{ defaultLabel(`schoolCertificateTemplates.fontFamily.${CERTIFICATE_DEFAULTS.font_family}`) }}</SelectItem>
                  <SelectItem v-for="family in familyOptions" :key="family" :value="family">{{ t(`schoolCertificateTemplates.fontFamily.${family}`) }}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </template>

          <template v-else>
            <h5 class="col-span-2 border-t pt-4 text-xs font-semibold text-slate-500">{{ t('schoolCertificateTemplates.editor.groups.qr') }}</h5>
            <div class="space-y-2">
              <Label>{{ t('schoolCertificateTemplates.editor.width') }}</Label>
              <Input type="number" inputmode="numeric" min="10" placeholder="120" :model-value="current.width ?? ''" @update:model-value="(v) => update(selected, { width: toNumber(v) })" />
            </div>
            <div class="space-y-2">
              <Label>{{ t('schoolCertificateTemplates.editor.height') }}</Label>
              <Input type="number" inputmode="numeric" min="10" placeholder="120" :model-value="current.height ?? ''" @update:model-value="(v) => update(selected, { height: toNumber(v) })" />
            </div>
          </template>

          <h5 class="col-span-2 border-t pt-4 text-xs font-semibold text-slate-500">{{ t('schoolCertificateTemplates.editor.groups.align') }}</h5>
          <div class="col-span-2 space-y-2">
            <Label>{{ t('schoolCertificateTemplates.editor.textAlign') }}</Label>
            <Select :model-value="current.text_align ?? UNSET" @update:model-value="(v) => update(selected, { text_align: toChoice(v) })">
              <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem :value="UNSET">{{ defaultLabel(`schoolCertificateTemplates.textAlign.${CERTIFICATE_DEFAULTS.text_align}`) }}</SelectItem>
                <SelectItem v-for="align in CERTIFICATE_TEXT_ALIGNS" :key="align" :value="align">{{ t(`schoolCertificateTemplates.textAlign.${align}`) }}</SelectItem>
              </SelectContent>
            </Select>
            <p class="text-xs text-slate-500">{{ t('schoolCertificateTemplates.editor.textAlignHint') }}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
