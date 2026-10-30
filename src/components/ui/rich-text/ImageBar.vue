<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { Editor } from '@tiptap/vue-3';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { BringToFront, ChevronDown, Crop, Layers, RotateCw, SendToBack, Undo2 } from 'lucide-vue-next';
import { isFloating } from './extensions/FloatingImage';
import type { FloatingImageAttributes, ImageWrap } from './extensions/FloatingImage';

const props = defineProps<{
  editor: Editor;
  sizePercents: number[];
}>();

const emit = defineEmits<{
  (e: 'size', percent: number): void;
  (e: 'crop'): void;
}>();

const { t } = useI18n();
const label = (key: string) => t(`schoolDocuments.templates.editor.${key}`);

const attributes = computed(() => props.editor.getAttributes('image') as Partial<FloatingImageAttributes>);
const wrap = computed<ImageWrap>(() => attributes.value.wrap ?? 'inline');
const rotation = computed(() => attributes.value.rotation ?? 0);
const layer = computed(() => attributes.value.layer ?? 0);

const WRAPS: ImageWrap[] = ['inline', 'left', 'right', 'behind', 'front'];

const update = (patch: Partial<FloatingImageAttributes> & { src?: string }) => {
  props.editor.chain().focus().updateAttributes('image', patch).run();
};

const FLOATING_DEFAULT_LAYER: Record<'behind' | 'front', number> = { behind: -1, front: 1 };

const setWrap = (next: ImageWrap) => {
  if (next === 'behind' || next === 'front') update({ wrap: next, layer: FLOATING_DEFAULT_LAYER[next] });
  else update({ wrap: next, layer: 0, offsetX: 0, offsetY: 0 });
};

/** Lapisan semua gambar melayang, dipakai untuk menentukan "bawa ke depan" dan "kirim ke belakang". */
const floatingLayers = () => {
  const layers: number[] = [];
  props.editor.state.doc.descendants((node) => {
    if (node.type.name === 'image' && isFloating(node.attrs.wrap)) layers.push(node.attrs.layer);
  });
  return layers;
};

const moveLayer = (delta: 1 | -1) => {
  const next = layer.value + delta;
  if (wrap.value === 'behind') update({ layer: Math.min(-1, next) });
  else update({ layer: Math.max(1, next) });
};

const bringToFront = () => update({ wrap: 'front', layer: Math.max(0, ...floatingLayers()) + 1 });
const sendToBack = () => update({ wrap: 'behind', layer: Math.min(0, ...floatingLayers()) - 1 });

const onRotation = (value: string | number) => {
  const degrees = Number(value);
  if (Number.isNaN(degrees)) return;
  update({ rotation: Math.max(-360, Math.min(360, Math.round(degrees))) });
};
</script>

<template>
  <div class="no-scrollbar flex items-center gap-1 overflow-x-auto border-b bg-white px-3 py-2 md:justify-center">
    <Button v-for="percent in sizePercents" :key="percent" type="button" size="sm" variant="outline" class="shrink-0" @click="emit('size', percent)">{{ percent }}%</Button>

    <div class="mx-1 h-6 w-px shrink-0 bg-slate-200" />

    <DropdownMenu>
      <DropdownMenuTrigger as-child>
        <Button type="button" size="sm" variant="outline" class="shrink-0 gap-1">
          <Layers class="w-4 h-4" />
          {{ label(`image.wrap.${wrap}`) }}
          <ChevronDown class="w-3 h-3" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuItem v-for="option in WRAPS" :key="option" :class="wrap === option ? 'bg-teal-50 text-teal-800' : ''" @select="setWrap(option)">
          {{ label(`image.wrap.${option}`) }}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>

    <DropdownMenu v-if="isFloating(wrap)">
      <DropdownMenuTrigger as-child>
        <Button type="button" size="sm" variant="outline" class="shrink-0 gap-1">
          {{ label('image.arrange.title') }}
          <ChevronDown class="w-3 h-3" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuItem @select="moveLayer(1)">{{ label('image.arrange.forward') }}</DropdownMenuItem>
        <DropdownMenuItem @select="moveLayer(-1)">{{ label('image.arrange.backward') }}</DropdownMenuItem>
        <DropdownMenuItem @select="bringToFront"><BringToFront class="w-4 h-4" />{{ label('image.arrange.toFront') }}</DropdownMenuItem>
        <DropdownMenuItem @select="sendToBack"><SendToBack class="w-4 h-4" />{{ label('image.arrange.toBack') }}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>

    <div class="flex shrink-0 items-center gap-1">
      <RotateCw class="w-4 h-4 text-slate-600" />
      <Input
        type="number"
        inputmode="numeric"
        min="-360"
        max="360"
        class="w-20 px-2 text-center"
        :model-value="rotation"
        :aria-label="label('image.rotation')"
        @update:model-value="onRotation"
      />
      <span class="text-sm text-slate-600">°</span>
    </div>

    <Button type="button" size="sm" variant="outline" class="shrink-0 gap-1" @click="emit('crop')"><Crop class="w-4 h-4" />{{ label('image.crop') }}</Button>
    <Button v-if="attributes.originalSrc" type="button" size="sm" variant="outline" class="shrink-0 gap-1" @click="update({ src: attributes.originalSrc, originalSrc: null })">
      <Undo2 class="w-4 h-4" />{{ label('image.restoreOriginal') }}
    </Button>
    <Button type="button" size="sm" variant="destructive" class="shrink-0" @click="editor.chain().focus().deleteSelection().run()">{{ label('deleteImage') }}</Button>
  </div>
</template>

<style scoped>
.no-scrollbar { scrollbar-width: none; }
.no-scrollbar::-webkit-scrollbar { display: none; }
</style>
