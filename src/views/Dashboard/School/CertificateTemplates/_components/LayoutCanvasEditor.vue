<script setup lang="ts">
import { computed, ref } from 'vue';
import { useElementSize } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, QrCode, Trash2 } from 'lucide-vue-next';
import {
  CERTIFICATE_ELEMENT_TYPES, CERTIFICATE_FONT_FAMILIES, CERTIFICATE_FONT_WEIGHTS,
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
const hasAdvanced = computed(() => !!current.value && [current.value.type, current.value.max_width, current.value.width, current.value.height].some((value) => value !== null && value !== undefined));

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

/** Selisih titik sentuh dengan pojok elemen, supaya elemen tidak melompat ke bawah jari saat mulai digeser. */
let grabOffset = { x: 0, y: 0 };

const onPointerDown = (event: PointerEvent, index: number) => {
  selected.value = index;
  if (!canvas.value) return;
  const point = toCanvasPoint(event);
  grabOffset = { x: elements.value[index].x - point.x, y: elements.value[index].y - point.y };
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
};

const onPointerMove = (event: PointerEvent, index: number) => {
  if (!(event.currentTarget as HTMLElement).hasPointerCapture(event.pointerId) || !canvas.value) return;
  const point = toCanvasPoint(event);
  update(index, {
    x: clamp(point.x + grabOffset.x, props.canvasWidth),
    y: clamp(point.y + grabOffset.y, props.canvasHeight),
  });
};

const NUDGE: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

const onKeyDown = (event: KeyboardEvent, index: number) => {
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
 * Rata teks tidak ditampilkan di pratinjau, posisi selalu dari pojok kiri atas elemen.
 */
const { width: canvasPixelWidth } = useElementSize(canvas);
const scale = computed(() => (canvasPixelWidth.value > 0 ? canvasPixelWidth.value / props.canvasWidth : 0));

const FONT_FAMILY_CSS: Record<string, string> = {
  serif: 'serif',
  'sans-serif': 'sans-serif',
  monospace: 'monospace',
  times: "'Times New Roman', Times, serif",
  arial: 'Arial, sans-serif',
  georgia: 'Georgia, serif',
  helvetica: 'Helvetica, Arial, sans-serif',
};
const elementStyle = (element: LayoutElement) => {
  const base = {
    left: `${(element.x / props.canvasWidth) * 100}%`,
    top: `${(element.y / props.canvasHeight) * 100}%`,
  };
  if (element.field === 'verification_qr') return base;
  return {
    ...base,
    fontSize: `${(element.font_size ?? 24) * scale.value}px`,
    fontFamily: FONT_FAMILY_CSS[element.font_family ?? 'sans-serif'],
    fontWeight: element.font_weight === 'semibold' ? 600 : (element.font_weight ?? 'normal'),
    color: element.color || '#000000',
    lineHeight: 1.2,
    maxWidth: element.max_width ? `${element.max_width * scale.value}px` : undefined,
  };
};

const qrStyle = (element: LayoutElement) => ({
  width: `${(element.width ?? 120) * scale.value}px`,
  height: `${(element.height ?? 120) * scale.value}px`,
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
          @pointerdown="onPointerDown($event, index)"
          @pointermove="onPointerMove($event, index)"
          @keydown="onKeyDown($event, index)"
        >
          <span v-if="element.field === 'verification_qr'" class="flex items-center justify-center bg-white text-slate-700" :style="qrStyle(element)">
            <QrCode class="w-3/4 h-3/4" />
          </span>
          <template v-else>{{ elementPreview(element) }}</template>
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
          {{ t('schoolCertificateTemplates.editor.addElement') }}
        </Button>
      </div>

      <div v-if="current" :key="selected" class="space-y-4 rounded-md border border-teal-600 p-4">
        <div class="flex items-center justify-between">
          <h4 class="text-sm font-semibold text-navy-internity">{{ t('schoolCertificateTemplates.editor.element', { number: selected + 1 }) }}</h4>
          <Button type="button" variant="destructive" size="icon" :disabled="elements.length <= 1" :title="t('schoolCertificateTemplates.editor.removeElement')" @click="removeElement(selected)">
            <Trash2 class="w-4 h-4" />
          </Button>
        </div>

        <div class="grid grid-cols-2 gap-4">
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

          <div class="space-y-2">
            <Label>{{ t('schoolCertificateTemplates.editor.x') }}</Label>
            <Input type="number" inputmode="numeric" min="0" :model-value="current.x" @update:model-value="(v) => update(selected, { x: Number(v) })" />
          </div>
          <div class="space-y-2">
            <Label>{{ t('schoolCertificateTemplates.editor.y') }}</Label>
            <Input type="number" inputmode="numeric" min="0" :model-value="current.y" @update:model-value="(v) => update(selected, { y: Number(v) })" />
          </div>

          <div class="space-y-2">
            <Label>{{ t('schoolCertificateTemplates.editor.fontSize') }}</Label>
            <Input type="number" inputmode="numeric" min="6" max="120" :model-value="current.font_size ?? ''" @update:model-value="(v) => update(selected, { font_size: toNumber(v) })" />
          </div>
          <div class="space-y-2">
            <Label>{{ t('schoolCertificateTemplates.editor.color') }}</Label>
            <Input placeholder="#000000" :model-value="current.color ?? ''" @update:model-value="(v) => update(selected, { color: String(v) || null })" />
          </div>

          <div class="space-y-2">
            <Label>{{ t('schoolCertificateTemplates.editor.fontWeight') }}</Label>
            <Select :model-value="current.font_weight ?? UNSET" @update:model-value="(v) => update(selected, { font_weight: toChoice(v) })">
              <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem :value="UNSET">-</SelectItem>
                <SelectItem v-for="weight in CERTIFICATE_FONT_WEIGHTS" :key="weight" :value="weight">{{ t(`schoolCertificateTemplates.fontWeight.${weight}`) }}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div class="space-y-2">
            <Label>{{ t('schoolCertificateTemplates.editor.fontFamily') }}</Label>
            <Select :model-value="current.font_family ?? UNSET" @update:model-value="(v) => update(selected, { font_family: toChoice(v) })">
              <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem :value="UNSET">-</SelectItem>
                <SelectItem v-for="family in CERTIFICATE_FONT_FAMILIES" :key="family" :value="family">{{ t(`schoolCertificateTemplates.fontFamily.${family}`) }}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div class="col-span-2 space-y-2">
            <Label>{{ t('schoolCertificateTemplates.editor.textAlign') }}</Label>
            <Select :model-value="current.text_align ?? UNSET" @update:model-value="(v) => update(selected, { text_align: toChoice(v) })">
              <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem :value="UNSET">-</SelectItem>
                <SelectItem v-for="align in CERTIFICATE_TEXT_ALIGNS" :key="align" :value="align">{{ t(`schoolCertificateTemplates.textAlign.${align}`) }}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <details :open="hasAdvanced" class="group">
          <summary class="cursor-pointer text-sm font-medium text-teal-700">{{ t('schoolCertificateTemplates.editor.advanced') }}</summary>
          <div class="mt-4 grid grid-cols-2 gap-4">
            <div class="col-span-2 space-y-2">
              <Label>{{ t('schoolCertificateTemplates.editor.type') }}</Label>
              <Select :model-value="current.type ?? UNSET" @update:model-value="(v) => update(selected, { type: toChoice(v) })">
                <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem :value="UNSET">-</SelectItem>
                  <SelectItem v-for="type in CERTIFICATE_ELEMENT_TYPES" :key="type" :value="type">{{ t(`schoolCertificateTemplates.elementType.${type}`) }}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div class="col-span-2 space-y-2">
              <Label>{{ t('schoolCertificateTemplates.editor.maxWidth') }}</Label>
              <Input type="number" inputmode="numeric" min="10" :model-value="current.max_width ?? ''" @update:model-value="(v) => update(selected, { max_width: toNumber(v) })" />
            </div>
            <div class="space-y-2">
              <Label>{{ t('schoolCertificateTemplates.editor.width') }}</Label>
              <Input type="number" inputmode="numeric" min="10" :model-value="current.width ?? ''" @update:model-value="(v) => update(selected, { width: toNumber(v) })" />
            </div>
            <div class="space-y-2">
              <Label>{{ t('schoolCertificateTemplates.editor.height') }}</Label>
              <Input type="number" inputmode="numeric" min="10" :model-value="current.height ?? ''" @update:model-value="(v) => update(selected, { height: toNumber(v) })" />
            </div>
          </div>
        </details>
      </div>
    </div>
  </div>
</template>
