<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { Eraser } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';

const { t } = useI18n();

const props = withDefaults(defineProps<{
  width?: number;
  height?: number;
}>(), {
  width: 400,
  height: 200,
});

const emit = defineEmits<{
  (e: 'save', blob: Blob | null): void;
}>();

const canvasRef = ref<HTMLCanvasElement | null>(null);
const isDrawing = ref(false);

onMounted(() => {
  if (canvasRef.value) {
    const ctx = canvasRef.value.getContext('2d');
    if (ctx) {
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }
  }
});

const getCoordinates = (e: MouseEvent | TouchEvent) => {
  const canvas = canvasRef.value;
  if (!canvas) return { x: 0, y: 0 };
  const rect = canvas.getBoundingClientRect();
  
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;

  let x, y;
  if ('touches' in e) {
    x = (e.touches[0].clientX - rect.left) * scaleX;
    y = (e.touches[0].clientY - rect.top) * scaleY;
  } else {
    x = ((e as MouseEvent).clientX - rect.left) * scaleX;
    y = ((e as MouseEvent).clientY - rect.top) * scaleY;
  }
  return { x, y };
};

const startDrawing = (e: MouseEvent | TouchEvent) => {
  if (e.cancelable) e.preventDefault();
  isDrawing.value = true;
  const { x, y } = getCoordinates(e);
  const ctx = canvasRef.value?.getContext('2d');
  if (ctx) {
    ctx.beginPath();
    ctx.moveTo(x, y);
  }
};

const draw = (e: MouseEvent | TouchEvent) => {
  if (e.cancelable) e.preventDefault();
  if (!isDrawing.value) return;
  const { x, y } = getCoordinates(e);
  const ctx = canvasRef.value?.getContext('2d');
  if (ctx) {
    ctx.lineTo(x, y);
    ctx.stroke();
  }
};

const stopDrawing = (e: MouseEvent | TouchEvent) => {
  if (e.cancelable) e.preventDefault();
  if (isDrawing.value) {
    const ctx = canvasRef.value?.getContext('2d');
    if (ctx) {
      ctx.closePath();
    }
    isDrawing.value = false;
    updateBlob();
  }
};

const updateBlob = () => {
  if (canvasRef.value) {
    canvasRef.value.toBlob((blob) => {
      emit('save', blob);
    }, 'image/png');
  }
};

const clear = () => {
  const canvas = canvasRef.value;
  if (canvas) {
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    emit('save', null);
  }
};
</script>

<template>
  <div class="flex flex-col items-center gap-3 w-full">
    <div 
      class="w-full max-w-md border-2 border-dashed border-slate-200 rounded-sm overflow-hidden bg-white hover:border-teal-internity transition-colors"
      style="touch-action: none"
    >
      <canvas
        ref="canvasRef"
        :width="width"
        :height="height"
        class="w-full h-auto cursor-crosshair bg-transparent block"
        @mousedown="startDrawing"
        @mousemove="draw"
        @mouseup="stopDrawing"
        @mouseleave="stopDrawing"
        @touchstart="startDrawing"
        @touchmove="draw"
        @touchend="stopDrawing"
      ></canvas>
    </div>
    <div class="flex justify-between w-full max-w-md">
      <p class="text-xs text-slate-500 mt-2">{{ t('ui.signature.hint') }}</p>
      <Button type="button" variant="ghost" size="sm" @click="clear" class="flex items-center gap-1.5 h-8">
        <Eraser :size="14" />
        {{ t('ui.signature.clear') }}
      </Button>
    </div>
  </div>
</template>
