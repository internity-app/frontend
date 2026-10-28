<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Trash2 } from 'lucide-vue-next';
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

const update = (index: number, patch: Partial<LayoutElement>) => {
  elements.value = elements.value.map((element, i) => (i === index ? { ...element, ...patch } : element));
};

const addElement = () => {
  elements.value = [...elements.value, { field: 'student_name', x: 0, y: 0 }];
  selected.value = elements.value.length - 1;
};

const removeElement = (index: number) => {
  elements.value = elements.value.filter((_, i) => i !== index);
  selected.value = Math.max(0, Math.min(selected.value, elements.value.length - 1));
};

const toNumber = (value: string | number | undefined): number | null => (value === '' || value === undefined ? null : Number(value));
const toChoice = <T extends string>(value: unknown): T | null => (value === UNSET ? null : (value as T));

const clamp = (value: number, max: number) => Math.round(Math.min(Math.max(value, 0), max));

const onPointerDown = (event: PointerEvent, index: number) => {
  selected.value = index;
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
};

const onPointerMove = (event: PointerEvent, index: number) => {
  if (!(event.currentTarget as HTMLElement).hasPointerCapture(event.pointerId) || !canvas.value) return;
  const rect = canvas.value.getBoundingClientRect();
  update(index, {
    x: clamp(((event.clientX - rect.left) / rect.width) * props.canvasWidth, props.canvasWidth),
    y: clamp(((event.clientY - rect.top) / rect.height) * props.canvasHeight, props.canvasHeight),
  });
};

const fieldLabel = (field: string) => t(`schoolCertificateTemplates.fields.${field}`);
</script>

<template>
  <div class="space-y-4">
    <p class="text-xs text-slate-500">{{ t('schoolCertificateTemplates.editor.hint') }}</p>

    <div
      ref="canvas"
      class="relative w-full overflow-hidden rounded-md border bg-slate-100 select-none touch-none"
      :style="{ aspectRatio: `${canvasWidth} / ${canvasHeight}` }"
    >
      <img v-if="backgroundUrl" :src="backgroundUrl" alt="" class="absolute inset-0 w-full h-full" />
      <p v-else class="absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-slate-400">
        {{ t('schoolCertificateTemplates.editor.noBackgroundPreview') }}
      </p>
      <div
        v-for="(element, index) in elements"
        :key="index"
        class="absolute cursor-move rounded border px-1 text-xs whitespace-nowrap"
        :class="selected === index ? 'border-teal-600 bg-teal-100 text-teal-900' : 'border-slate-400 bg-white/80 text-slate-700'"
        :style="{ left: `${(element.x / canvasWidth) * 100}%`, top: `${(element.y / canvasHeight) * 100}%` }"
        @pointerdown="onPointerDown($event, index)"
        @pointermove="onPointerMove($event, index)"
      >
        {{ fieldLabel(element.field) }}
      </div>
    </div>

    <div v-for="(element, index) in elements" :key="index" class="space-y-3 rounded-md border p-4" :class="selected === index ? 'border-teal-600' : ''" @click="selected = index">
      <div class="flex items-center justify-between">
        <h4 class="text-sm font-semibold text-navy-internity">{{ t('schoolCertificateTemplates.editor.element', { number: index + 1 }) }}</h4>
        <Button type="button" variant="destructive" size="icon" :disabled="elements.length <= 1" :title="t('schoolCertificateTemplates.editor.removeElement')" @click.stop="removeElement(index)">
          <Trash2 class="w-4 h-4" />
        </Button>
      </div>

      <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div class="space-y-2">
          <Label>{{ t('schoolCertificateTemplates.editor.field') }}</Label>
          <Select :model-value="element.field" @update:model-value="(v) => update(index, { field: v as LayoutElement['field'] })">
            <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem v-for="field in CERTIFICATE_TEMPLATE_FIELDS" :key="field" :value="field">{{ fieldLabel(field) }}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div class="space-y-2">
          <Label>{{ t('schoolCertificateTemplates.editor.type') }}</Label>
          <Select :model-value="element.type ?? UNSET" @update:model-value="(v) => update(index, { type: toChoice(v) })">
            <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem :value="UNSET">-</SelectItem>
              <SelectItem v-for="type in CERTIFICATE_ELEMENT_TYPES" :key="type" :value="type">{{ t(`schoolCertificateTemplates.elementType.${type}`) }}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div class="space-y-2">
          <Label>{{ t('schoolCertificateTemplates.editor.textAlign') }}</Label>
          <Select :model-value="element.text_align ?? UNSET" @update:model-value="(v) => update(index, { text_align: toChoice(v) })">
            <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem :value="UNSET">-</SelectItem>
              <SelectItem v-for="align in CERTIFICATE_TEXT_ALIGNS" :key="align" :value="align">{{ t(`schoolCertificateTemplates.textAlign.${align}`) }}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolCertificateTemplates.editor.x') }}</Label>
          <Input type="number" min="0" :model-value="element.x" @update:model-value="(v) => update(index, { x: Number(v) })" />
        </div>
        <div class="space-y-2">
          <Label>{{ t('schoolCertificateTemplates.editor.y') }}</Label>
          <Input type="number" min="0" :model-value="element.y" @update:model-value="(v) => update(index, { y: Number(v) })" />
        </div>
        <div class="space-y-2">
          <Label>{{ t('schoolCertificateTemplates.editor.fontSize') }}</Label>
          <Input type="number" min="6" max="120" :model-value="element.font_size ?? ''" @update:model-value="(v) => update(index, { font_size: toNumber(v) })" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolCertificateTemplates.editor.fontWeight') }}</Label>
          <Select :model-value="element.font_weight ?? UNSET" @update:model-value="(v) => update(index, { font_weight: toChoice(v) })">
            <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem :value="UNSET">-</SelectItem>
              <SelectItem v-for="weight in CERTIFICATE_FONT_WEIGHTS" :key="weight" :value="weight">{{ t(`schoolCertificateTemplates.fontWeight.${weight}`) }}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div class="space-y-2">
          <Label>{{ t('schoolCertificateTemplates.editor.fontFamily') }}</Label>
          <Select :model-value="element.font_family ?? UNSET" @update:model-value="(v) => update(index, { font_family: toChoice(v) })">
            <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem :value="UNSET">-</SelectItem>
              <SelectItem v-for="family in CERTIFICATE_FONT_FAMILIES" :key="family" :value="family">{{ t(`schoolCertificateTemplates.fontFamily.${family}`) }}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div class="space-y-2">
          <Label>{{ t('schoolCertificateTemplates.editor.color') }}</Label>
          <Input placeholder="#000000" :model-value="element.color ?? ''" @update:model-value="(v) => update(index, { color: String(v) || null })" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolCertificateTemplates.editor.maxWidth') }}</Label>
          <Input type="number" min="10" :model-value="element.max_width ?? ''" @update:model-value="(v) => update(index, { max_width: toNumber(v) })" />
        </div>
        <div class="space-y-2">
          <Label>{{ t('schoolCertificateTemplates.editor.width') }}</Label>
          <Input type="number" min="10" :model-value="element.width ?? ''" @update:model-value="(v) => update(index, { width: toNumber(v) })" />
        </div>
        <div class="space-y-2">
          <Label>{{ t('schoolCertificateTemplates.editor.height') }}</Label>
          <Input type="number" min="10" :model-value="element.height ?? ''" @update:model-value="(v) => update(index, { height: toNumber(v) })" />
        </div>
      </div>
    </div>

    <Button type="button" variant="outline" @click="addElement">
      <Plus class="w-4 h-4" />
      {{ t('schoolCertificateTemplates.editor.addElement') }}
    </Button>
  </div>
</template>
