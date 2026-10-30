<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Check, Loader2, X } from 'lucide-vue-next';
import { toast } from '@/lib/toast';
import { DOCUMENT_MEDIA_MAX_SIZE } from '@/types/School/DocumentTemplates/documentTemplate';

const props = defineProps<{
  open: boolean;
  src: string | null;
  isSaving: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
  (e: 'apply', result: { file: File; naturalWidth: number }): void;
}>();

const { t } = useI18n();

interface CropRect { x: number; y: number; w: number; h: number }
type HandleKey = 'move' | 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

const MIN_SIZE_PX = 20;
const MAX_OUTPUT_SIDE_PX = 2400;
const JPEG_QUALITY = 0.92;
const HANDLES: Array<{ key: Exclude<HandleKey, 'move'>; class: string }> = [
  { key: 'nw', class: '-left-1.5 -top-1.5 cursor-nwse-resize' },
  { key: 'n', class: 'left-1/2 -top-1.5 -translate-x-1/2 cursor-ns-resize' },
  { key: 'ne', class: '-right-1.5 -top-1.5 cursor-nesw-resize' },
  { key: 'e', class: '-right-1.5 top-1/2 -translate-y-1/2 cursor-ew-resize' },
  { key: 'se', class: '-bottom-1.5 -right-1.5 cursor-nwse-resize' },
  { key: 's', class: '-bottom-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize' },
  { key: 'sw', class: '-bottom-1.5 -left-1.5 cursor-nesw-resize' },
  { key: 'w', class: '-left-1.5 top-1/2 -translate-y-1/2 cursor-ew-resize' },
];

const image = ref<HTMLImageElement | null>(null);
const loadFailed = ref(false);
const bounds = ref({ width: 0, height: 0 });
const rect = ref<CropRect>({ x: 0, y: 0, w: 0, h: 0 });

watch(() => [props.open, props.src], () => {
  loadFailed.value = false;
  bounds.value = { width: 0, height: 0 };
});

const onLoaded = () => {
  const element = image.value;
  if (!element) return;
  bounds.value = { width: element.clientWidth, height: element.clientHeight };
  rect.value = { x: 0, y: 0, w: element.clientWidth, h: element.clientHeight };
};

/** Bagian gambar di luar kotak crop digelapkan: kotak luar dikurangi kotak crop (aturan evenodd). */
const dimmedArea = computed(() => {
  const { x, y, w, h } = rect.value;
  const { width, height } = bounds.value;
  return `polygon(evenodd, 0 0, ${width}px 0, ${width}px ${height}px, 0 ${height}px, 0 0, ${x}px ${y}px, ${x}px ${y + h}px, ${x + w}px ${y + h}px, ${x + w}px ${y}px, ${x}px ${y}px)`;
});

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

let gesture: { key: HandleKey; startX: number; startY: number; start: CropRect } | null = null;

const startGesture = (event: PointerEvent, key: HandleKey) => {
  gesture = { key, startX: event.clientX, startY: event.clientY, start: { ...rect.value } };
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
};

const moveGesture = (event: PointerEvent) => {
  if (!gesture) return;
  const { key, start } = gesture;
  const dx = event.clientX - gesture.startX;
  const dy = event.clientY - gesture.startY;
  const { width, height } = bounds.value;
  const next = { ...start };

  if (key === 'move') {
    next.x = clamp(start.x + dx, 0, width - start.w);
    next.y = clamp(start.y + dy, 0, height - start.h);
  } else {
    if (key.includes('w')) {
      next.x = clamp(start.x + dx, 0, start.x + start.w - MIN_SIZE_PX);
      next.w = start.w - (next.x - start.x);
    }
    if (key.includes('e')) next.w = clamp(start.w + dx, MIN_SIZE_PX, width - start.x);
    if (key.includes('n')) {
      next.y = clamp(start.y + dy, 0, start.y + start.h - MIN_SIZE_PX);
      next.h = start.h - (next.y - start.y);
    }
    if (key.includes('s')) next.h = clamp(start.h + dy, MIN_SIZE_PX, height - start.y);
  }
  rect.value = next;
};

const endGesture = () => {
  gesture = null;
};

const toBlob = (canvas: HTMLCanvasElement, type: string, quality?: number) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

/** Hasil crop dibakar ke berkas baru agar sama persis di editor dan PDF. Foto JPG tetap JPG, lainnya PNG, dan PNG yang terlalu besar dicoba ulang sebagai JPG. */
const apply = async () => {
  const element = image.value;
  if (!element) return;
  const scale = element.naturalWidth / bounds.value.width;
  const sx = rect.value.x * scale;
  const sy = rect.value.y * scale;
  const sw = rect.value.w * scale;
  const sh = rect.value.h * scale;
  const shrink = Math.min(1, MAX_OUTPUT_SIDE_PX / Math.max(sw, sh));

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(sw * shrink));
  canvas.height = Math.max(1, Math.round(sh * shrink));
  const context = canvas.getContext('2d');
  if (!context) return;

  const isJpeg = /\.jpe?g(\?|$)/i.test(props.src ?? '');
  try {
    context.drawImage(element, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    let blob = await toBlob(canvas, isJpeg ? 'image/jpeg' : 'image/png', JPEG_QUALITY);
    if (blob && blob.size > DOCUMENT_MEDIA_MAX_SIZE && !isJpeg) {
      const flattened = document.createElement('canvas');
      flattened.width = canvas.width;
      flattened.height = canvas.height;
      const flatContext = flattened.getContext('2d');
      if (flatContext) {
        flatContext.fillStyle = '#ffffff';
        flatContext.fillRect(0, 0, flattened.width, flattened.height);
        flatContext.drawImage(canvas, 0, 0);
        blob = await toBlob(flattened, 'image/jpeg', JPEG_QUALITY);
      }
    }
    if (!blob) throw new Error('empty');
    const extension = blob.type === 'image/jpeg' ? 'jpg' : 'png';
    emit('apply', { file: new File([blob], `crop.${extension}`, { type: blob.type }), naturalWidth: canvas.width });
  } catch {
    toast.error(t('schoolDocuments.templates.editor.image.cropFailed'));
  }
};
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-2xl">
      <DialogHeader>
        <DialogTitle>{{ t('schoolDocuments.templates.editor.image.cropTitle') }}</DialogTitle>
        <DialogDescription>{{ t('schoolDocuments.templates.editor.image.cropHint') }}</DialogDescription>
      </DialogHeader>

      <div class="flex justify-center rounded-md bg-slate-100 p-3">
        <div class="relative inline-block select-none">
          <img
            v-if="src && open"
            ref="image"
            :src="src"
            crossorigin="anonymous"
            alt=""
            class="block max-h-96 max-w-full"
            draggable="false"
            @load="onLoaded"
            @error="loadFailed = true"
          />
          <template v-if="bounds.width > 0">
            <div class="pointer-events-none absolute inset-0 bg-slate-900/50" :style="{ clipPath: dimmedArea }" />
            <div
              class="absolute cursor-move touch-none border-2 border-white bg-transparent"
              :style="{ left: `${rect.x}px`, top: `${rect.y}px`, width: `${rect.w}px`, height: `${rect.h}px` }"
              @pointerdown.prevent="startGesture($event, 'move')"
              @pointermove="moveGesture"
              @pointerup="endGesture"
              @pointercancel="endGesture"
            >
              <span
                v-for="handle in HANDLES"
                :key="handle.key"
                class="absolute size-3 touch-none rounded-sm border-2 border-white bg-teal-600"
                :class="handle.class"
                @pointerdown.stop.prevent="startGesture($event, handle.key)"
                @pointermove.stop="moveGesture"
                @pointerup.stop="endGesture"
                @pointercancel.stop="endGesture"
              />
            </div>
          </template>
          <p v-if="loadFailed" class="p-6 text-sm text-red-600">{{ t('schoolDocuments.templates.editor.image.cropLoadFailed') }}</p>
        </div>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" @click="emit('update:open', false)">
          <X class="w-4 h-4" />
          {{ t('schoolDocuments.templates.editor.image.cropCancel') }}
        </Button>
        <Button type="button" variant="navy" :disabled="isSaving || bounds.width === 0" @click="apply">
          <Loader2 v-if="isSaving" class="w-4 h-4 animate-spin" />
          <Check v-else class="w-4 h-4" />
          {{ t('schoolDocuments.templates.editor.image.cropApply') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
