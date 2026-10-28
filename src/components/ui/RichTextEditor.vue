<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import type { Component } from 'vue';
import { useI18n } from 'vue-i18n';
import { useElementSize } from '@vueuse/core';
import { Extension, useEditor, EditorContent } from '@tiptap/vue-3';
import { BubbleMenu } from '@tiptap/vue-3/menus';
import StarterKit from '@tiptap/starter-kit';
import { TableKit } from '@tiptap/extension-table';
import TextAlign from '@tiptap/extension-text-align';
import Highlight from '@tiptap/extension-highlight';
import Image from '@tiptap/extension-image';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import { Color, TextStyle } from '@tiptap/extension-text-style';
import { CharacterCount, Placeholder } from '@tiptap/extensions';
import { PaginationPlus } from 'tiptap-pagination-plus';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import { PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger } from 'reka-ui';
import { sanitizeHtml } from '@/lib/sanitize';
import { confirmDialog } from '@/lib/confirm';
import { toast } from '@/lib/toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import {
  AlignCenter, AlignJustify, AlignLeft, AlignRight, BetweenHorizontalEnd, BetweenHorizontalStart,
  BetweenVerticalEnd, BetweenVerticalStart, Bold, Braces, ChevronDown, Code, Code2, Ellipsis, FileUp, Highlighter, ImagePlus, Italic, Link2,
  List, ListOrdered, Minus, Palette, Plus, Quote, Redo2, Strikethrough, Subscript as SubscriptIcon,
  Superscript as SuperscriptIcon, Table, Trash2, Underline, Undo2
} from 'lucide-vue-next';

const props = defineProps<{
  modelValue?: string;
  variables?: string[];
}>();

/**
 * Kertas A4 seperti PDF dari WeasyPrint di backend: margin halaman bawaan 75 px ditambah margin body 40 px
 * di kiri dan kanan (20 px di atas dan bawah hanya pada awal dan akhir dokumen). Zoom hanya mengubah tampilan.
 */
const PAGE_WIDTH_PX = 794;
const PAGE_HEIGHT_PX = 1123;
const PAGE_GAP_PX = 24;
const PAGE_MARGIN_X_PX = 115;
const PAGE_MARGIN_Y_PX = 75;
const CONTENT_WIDTH_PX = PAGE_WIDTH_PX - 2 * PAGE_MARGIN_X_PX;
const MAX_IMAGE_FILE_SIZE = 5 * 1024 * 1024;
const MAX_IMAGE_SOURCE_WIDTH_PX = 1200;
const IMAGE_SIZE_PERCENTS = [25, 50, 75, 100];
const MIN_IMAGE_WIDTH_PX = 40;
const IMAGE_HANDLES = [
  { key: 'top-left', direction: -1, class: '-left-1.5 -top-1.5 cursor-nwse-resize' },
  { key: 'top-right', direction: 1, class: '-right-1.5 -top-1.5 cursor-nesw-resize' },
  { key: 'bottom-left', direction: -1, class: '-bottom-1.5 -left-1.5 cursor-nesw-resize' },
  { key: 'bottom-right', direction: 1, class: '-bottom-1.5 -right-1.5 cursor-nwse-resize' },
] as const;
const ZOOM_STEP = 10;
const ZOOM_MIN = 30;
const ZOOM_MAX = 200;

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
}>();

const { t } = useI18n();

/** Menandai teks `{{ variabel }}` sebagai chip di editor tanpa mengubah isi HTML yang disimpan. */
const VARIABLE_PATTERN = /\{\{[^{}]+\}\}/g;
const VariableHighlight = Extension.create({
  name: 'variableHighlight',
  addProseMirrorPlugins() {
    return [new Plugin({
      key: new PluginKey('variableHighlight'),
      props: {
        decorations: ({ doc }) => {
          const decorations: Decoration[] = [];
          doc.descendants((node, pos) => {
            if (!node.isText || !node.text) return;
            for (const match of node.text.matchAll(VARIABLE_PATTERN)) {
              const from = pos + (match.index ?? 0);
              decorations.push(Decoration.inline(from, from + match[0].length, { class: 'variable-chip' }));
            }
          });
          return DecorationSet.create(doc, decorations);
        },
      },
    })];
  },
});

const editor = useEditor({
  content: sanitizeHtml(props.modelValue),
  extensions: [
    StarterKit.configure({ heading: { levels: [1, 2, 3] }, link: { openOnClick: false, autolink: true } }),
    TableKit,
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    Highlight.configure({ multicolor: true }),
    Image.configure({ inline: true, allowBase64: true }),
    Subscript,
    Superscript,
    TextStyle,
    Color,
    CharacterCount,
    Placeholder.configure({ placeholder: () => t('schoolDocuments.templates.editor.placeholder') }),
    VariableHighlight,
    PaginationPlus.configure({
      pageWidth: PAGE_WIDTH_PX,
      pageHeight: PAGE_HEIGHT_PX,
      pageGap: PAGE_GAP_PX,
      pageGapBorderColor: '#e7e5e4',
      pageBreakBackground: '#f5f5f4',
      marginTop: PAGE_MARGIN_Y_PX,
      marginBottom: PAGE_MARGIN_Y_PX,
      marginLeft: PAGE_MARGIN_X_PX,
      marginRight: PAGE_MARGIN_X_PX,
      contentMarginTop: 0,
      contentMarginBottom: 0,
      footerRight: '',
    }),
  ],
  onUpdate: ({ editor: current }) => {
    emit('update:modelValue', current.isEmpty ? '' : current.getHTML());
  },
});

watch(() => props.modelValue, (value) => {
  const current = editor.value;
  if (!current) return;
  const incoming = value ?? '';
  const existing = current.isEmpty ? '' : current.getHTML();
  if (incoming !== existing) current.commands.setContent(sanitizeHtml(incoming), { emitUpdate: false });
});

const insertVariable = (token: string) => {
  editor.value?.chain().focus().insertContent(`{{ ${token} }}`).run();
};

const variableTokens = computed(() => (props.variables ?? []).map((token) => token.trim()).filter((token) => token !== ''));

interface ToolbarItem {
  key: string;
  icon: Component;
  active?: boolean;
  disabled?: boolean;
  run: () => void;
}

/** Daftar tombol dibangun ulang tiap render agar status aktif dan tombol nonaktif mengikuti posisi kursor. */
const chain = () => (editor.value as NonNullable<typeof editor.value>).chain().focus();

const historyItems = (): ToolbarItem[] => {
  const e = editor.value;
  if (!e) return [];
  return [
    { key: 'undo', icon: Undo2, disabled: !e.can().undo(), run: () => chain().undo().run() },
    { key: 'redo', icon: Redo2, disabled: !e.can().redo(), run: () => chain().redo().run() },
  ];
};

const markItems = (): ToolbarItem[] => {
  const e = editor.value;
  if (!e) return [];
  return [
    { key: 'bold', icon: Bold, active: e.isActive('bold'), run: () => chain().toggleBold().run() },
    { key: 'italic', icon: Italic, active: e.isActive('italic'), run: () => chain().toggleItalic().run() },
    { key: 'strike', icon: Strikethrough, active: e.isActive('strike'), run: () => chain().toggleStrike().run() },
    { key: 'underline', icon: Underline, active: e.isActive('underline'), run: () => chain().toggleUnderline().run() },
  ];
};

const alignItems = (): ToolbarItem[] => {
  const e = editor.value;
  if (!e) return [];
  return [
    { key: 'alignLeft', icon: AlignLeft, active: e.isActive({ textAlign: 'left' }), run: () => chain().setTextAlign('left').run() },
    { key: 'alignCenter', icon: AlignCenter, active: e.isActive({ textAlign: 'center' }), run: () => chain().setTextAlign('center').run() },
    { key: 'alignRight', icon: AlignRight, active: e.isActive({ textAlign: 'right' }), run: () => chain().setTextAlign('right').run() },
    { key: 'alignJustify', icon: AlignJustify, active: e.isActive({ textAlign: 'justify' }), run: () => chain().setTextAlign('justify').run() },
  ];
};

const listItems = (): ToolbarItem[] => {
  const e = editor.value;
  if (!e) return [];
  return [
    { key: 'bulletList', icon: List, active: e.isActive('bulletList'), run: () => chain().toggleBulletList().run() },
    { key: 'orderedList', icon: ListOrdered, active: e.isActive('orderedList'), run: () => chain().toggleOrderedList().run() },
    { key: 'blockquote', icon: Quote, active: e.isActive('blockquote'), run: () => chain().toggleBlockquote().run() },
    { key: 'codeBlock', icon: Code2, active: e.isActive('codeBlock'), run: () => chain().toggleCodeBlock().run() },
  ];
};

const moreItems = (): ToolbarItem[] => {
  const e = editor.value;
  if (!e) return [];
  return [
    { key: 'subscript', icon: SubscriptIcon, active: e.isActive('subscript'), run: () => chain().toggleSubscript().run() },
    { key: 'superscript', icon: SuperscriptIcon, active: e.isActive('superscript'), run: () => chain().toggleSuperscript().run() },
    { key: 'code', icon: Code, active: e.isActive('code'), run: () => chain().toggleCode().run() },
    { key: 'horizontalRule', icon: Minus, run: () => chain().setHorizontalRule().run() },
  ];
};

const tableItems = (): ToolbarItem[] => [
  { key: 'addRowBefore', icon: BetweenHorizontalStart, run: () => chain().addRowBefore().run() },
  { key: 'addRowAfter', icon: BetweenHorizontalEnd, run: () => chain().addRowAfter().run() },
  { key: 'deleteRow', icon: Trash2, run: () => chain().deleteRow().run() },
  { key: 'addColumnBefore', icon: BetweenVerticalStart, run: () => chain().addColumnBefore().run() },
  { key: 'addColumnAfter', icon: BetweenVerticalEnd, run: () => chain().addColumnAfter().run() },
  { key: 'deleteColumn', icon: Trash2, run: () => chain().deleteColumn().run() },
];

const HEADING_OPTIONS = [
  { value: 'p', key: 'paragraph' },
  { value: 'h1', key: 'heading1' },
  { value: 'h2', key: 'heading2' },
  { value: 'h3', key: 'heading3' },
] as const;

const headingValue = computed(() => {
  const e = editor.value;
  if (!e) return 'p';
  const level = ([1, 2, 3] as const).find((value) => e.isActive('heading', { level: value }));
  return level ? `h${level}` : 'p';
});

const setHeading = (value: string) => {
  if (value === 'p') chain().setParagraph().run();
  else chain().setHeading({ level: Number(value.slice(1)) as 1 | 2 | 3 }).run();
};

const PALETTE = ['#000000', '#dc2626', '#ea580c', '#ca8a04', '#16a34a', '#2563eb', '#7c3aed', '#6b7280'];
const HIGHLIGHTS = ['#fef08a', '#bbf7d0', '#bfdbfe', '#fbcfe8', '#fed7aa', '#e5e7eb'];

const applyColor = (color: string | null) => {
  if (color) chain().setColor(color).run();
  else chain().unsetColor().run();
};

const applyHighlight = (color: string | null) => {
  if (color) chain().setHighlight({ color }).run();
  else chain().unsetHighlight().run();
};

const linkOpen = ref(false);
const linkUrl = ref('');

watch(linkOpen, (open) => {
  if (open) linkUrl.value = editor.value?.getAttributes('link').href ?? '';
});

const applyLink = () => {
  const url = linkUrl.value.trim();
  const link = chain().extendMarkRange('link');
  if (url === '') link.unsetLink().run();
  else link.setLink({ href: /^[a-z][a-z0-9+.-]*:/i.test(url) ? url : `https://${url}` }).run();
  linkOpen.value = false;
};

const removeLink = () => {
  chain().extendMarkRange('link').unsetLink().run();
  linkOpen.value = false;
};

const zoom = ref(100);
const scale = computed(() => zoom.value / 100);
const zoomBy = (delta: number) => {
  zoom.value = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom.value + delta));
};

const scroller = ref<HTMLElement | null>(null);
const { width: scrollerWidth } = useElementSize(scroller);
const fitted = ref(false);
/** Zoom awal menyesuaikan lebar layar agar seluruh lebar kertas terlihat. */
watch(scrollerWidth, (width) => {
  if (fitted.value || width <= 0) return;
  fitted.value = true;
  zoom.value = Math.min(100, Math.max(ZOOM_MIN, Math.floor((width / PAGE_WIDTH_PX) * 20) * 5));
}, { immediate: true });

/** Halaman dipotong oleh PaginationPlus; tinggi dokumen dipakai untuk ukuran pembungkus zoom dan hitungan halaman. */
const contentHeight = ref(0);
/** Kotak gambar terpilih dalam koordinat lembar (tanpa zoom), dipakai untuk menempatkan handle resize. */
interface ImageBox { left: number; top: number; width: number; height: number }
const sheet = ref<HTMLElement | null>(null);
const imageBox = ref<ImageBox | null>(null);

const updateImageBox = () => {
  const image = editor.value?.view.dom.querySelector<HTMLImageElement>('img.ProseMirror-selectednode');
  if (!image || !sheet.value || scale.value <= 0) {
    imageBox.value = null;
    return;
  }
  const imageRect = image.getBoundingClientRect();
  const sheetRect = sheet.value.getBoundingClientRect();
  imageBox.value = {
    left: (imageRect.left - sheetRect.left) / scale.value,
    top: (imageRect.top - sheetRect.top) / scale.value,
    width: imageRect.width / scale.value,
    height: imageRect.height / scale.value,
  };
};

const measureContent = () => {
  const dom = editor.value?.view.dom;
  contentHeight.value = dom?.offsetHeight ?? 0;
  pageCount.value = Math.max(1, dom?.querySelectorAll('.rm-page-break').length ?? 1);
  updateImageBox();
};
watch(zoom, () => window.setTimeout(updateImageBox, 50));
/** PaginationPlus memperbarui halaman sesudah transaksi, jadi ukuran dibaca dua kali. */
const scheduleMeasure = () => {
  window.setTimeout(measureContent, 50);
  window.setTimeout(measureContent, 400);
};
watch(editor, (instance) => {
  if (!instance) return;
  instance.on('transaction', scheduleMeasure);
  scheduleMeasure();
}, { immediate: true });
const pageCount = ref(1);

const imageInput = ref<HTMLInputElement | null>(null);

const loadImage = (source: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const image = new window.Image();
  image.onload = () => resolve(image);
  image.onerror = reject;
  image.src = source;
});

/** Gambar disimpan di dalam isi dokumen sebagai data URI, jadi gambar besar diperkecil dulu agar isi tidak membengkak. */
const readScaledImage = async (file: File) => {
  const original = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
  const image = await loadImage(original);
  if (image.naturalWidth <= MAX_IMAGE_SOURCE_WIDTH_PX) return { src: original, width: image.naturalWidth };
  const canvas = document.createElement('canvas');
  canvas.width = MAX_IMAGE_SOURCE_WIDTH_PX;
  canvas.height = Math.round((image.naturalHeight * MAX_IMAGE_SOURCE_WIDTH_PX) / image.naturalWidth);
  canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
  return { src: canvas.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.85), width: canvas.width };
};

const onImagePicked = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  if (!file.type.startsWith('image/') || file.size > MAX_IMAGE_FILE_SIZE) {
    toast.error(t('schoolDocuments.templates.editor.imageInvalid'));
    return;
  }
  try {
    const { src, width } = await readScaledImage(file);
    chain().setImage({ src, alt: file.name, width: Math.min(width, CONTENT_WIDTH_PX) }).run();
  } catch {
    toast.error(t('schoolDocuments.templates.editor.imageInvalid'));
  }
};

const setImageWidth = (percent: number) => {
  chain().updateAttributes('image', { width: Math.round((CONTENT_WIDTH_PX * percent) / 100), height: null }).run();
};

/** Jarak geser dibagi zoom supaya ukuran gambar sama persis di semua tingkat zoom. */
let imageResize: { startX: number; startWidth: number; direction: number; position: number } | null = null;

const startImageResize = (event: PointerEvent, direction: number) => {
  if (!imageBox.value || !editor.value) return;
  imageResize = { startX: event.clientX, startWidth: imageBox.value.width, direction, position: editor.value.state.selection.from };
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
};

/** Pilihan gambar dipulihkan di tiap pembaruan agar handle tidak hilang di tengah geser. */
const moveImageResize = (event: PointerEvent) => {
  if (!imageResize || !editor.value) return;
  const delta = (imageResize.direction * (event.clientX - imageResize.startX)) / scale.value;
  const width = Math.round(Math.min(CONTENT_WIDTH_PX, Math.max(MIN_IMAGE_WIDTH_PX, imageResize.startWidth + delta)));
  editor.value.chain().updateAttributes('image', { width, height: null }).setNodeSelection(imageResize.position).run();
};

const stopImageResize = () => {
  imageResize = null;
};

const docxInput = ref<HTMLInputElement | null>(null);

const importDocx = async (file: File) => {
  try {
    const { default: mammoth } = await import('mammoth');
    const result = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() }, { styleMap: ['u => u'] });
    editor.value?.commands.setContent(sanitizeHtml(result.value), { emitUpdate: true });
  } catch {
    toast.error(t('schoolDocuments.templates.editor.importFailed'));
  }
};

const onDocxPicked = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  if (!editor.value?.isEmpty) {
    const confirmed = await confirmDialog({
      title: t('schoolDocuments.templates.editor.importConfirmTitle'),
      message: t('schoolDocuments.templates.editor.importConfirmMessage'),
    });
    if (!confirmed) return;
  }
  await importDocx(file);
};

const buttonClass = (active?: boolean) => (active ? 'bg-teal-100 text-teal-800 hover:bg-teal-100' : 'text-slate-700');

onBeforeUnmount(() => editor.value?.destroy());
</script>

<template>
  <div v-if="editor" class="overflow-hidden rounded-2xl border bg-stone-100 shadow-sm">
    <div class="no-scrollbar flex items-center gap-1 overflow-x-auto border-b bg-white px-3 py-2 md:flex-wrap md:justify-center md:overflow-visible">
      <input ref="docxInput" type="file" accept=".docx" class="hidden" @change="onDocxPicked" />
      <Button type="button" size="icon" variant="ghost" class="shrink-0 text-slate-700" :title="t('schoolDocuments.templates.editor.importDocx')" @click="docxInput?.click()"><FileUp class="w-4 h-4" /></Button>

      <div class="mx-1 h-6 w-px shrink-0 bg-slate-200" />

      <Button v-for="item in historyItems()" :key="item.key" type="button" size="icon" variant="ghost" class="shrink-0 text-slate-700" :disabled="item.disabled" :title="t(`schoolDocuments.templates.editor.${item.key}`)" @click="item.run">
        <component :is="item.icon" class="w-4 h-4" />
      </Button>

      <div class="mx-1 h-6 w-px shrink-0 bg-slate-200" />

      <Button type="button" size="icon" variant="ghost" class="shrink-0 text-slate-700" :disabled="zoom <= ZOOM_MIN" :title="t('schoolDocuments.templates.editor.zoomOut')" @click="zoomBy(-ZOOM_STEP)"><Minus class="w-4 h-4" /></Button>
      <span class="w-12 shrink-0 text-center text-sm text-slate-700">{{ zoom }}%</span>
      <Button type="button" size="icon" variant="ghost" class="shrink-0 text-slate-700" :disabled="zoom >= ZOOM_MAX" :title="t('schoolDocuments.templates.editor.zoomIn')" @click="zoomBy(ZOOM_STEP)"><Plus class="w-4 h-4" /></Button>

      <div class="mx-1 h-6 w-px shrink-0 bg-slate-200" />

      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <Button type="button" variant="ghost" class="shrink-0 gap-1 px-2 text-slate-700" :title="t('schoolDocuments.templates.editor.headingLabel')">
            <span class="font-semibold">H</span>
            <ChevronDown class="w-3 h-3" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem v-for="option in HEADING_OPTIONS" :key="option.value" :class="headingValue === option.value ? 'bg-teal-50 text-teal-800' : ''" @select="setHeading(option.value)">
            {{ t(`schoolDocuments.templates.editor.${option.key}`) }}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <Button type="button" variant="ghost" class="shrink-0 gap-1 px-2 text-slate-700" :title="t('schoolDocuments.templates.editor.listMenu')">
            <List class="w-4 h-4" />
            <ChevronDown class="w-3 h-3" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem v-for="item in listItems()" :key="item.key" :class="item.active ? 'bg-teal-50 text-teal-800' : ''" @select="item.run">
            <component :is="item.icon" class="w-4 h-4" />
            {{ t(`schoolDocuments.templates.editor.${item.key}`) }}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <div class="mx-1 h-6 w-px shrink-0 bg-slate-200" />

      <Button v-for="item in markItems()" :key="item.key" type="button" size="icon" variant="ghost" class="shrink-0" :class="buttonClass(item.active)" :title="t(`schoolDocuments.templates.editor.${item.key}`)" :aria-pressed="item.active" @click="item.run">
        <component :is="item.icon" class="w-4 h-4" />
      </Button>

      <PopoverRoot>
        <PopoverTrigger as-child>
          <Button type="button" size="icon" variant="ghost" class="shrink-0" :class="buttonClass(editor.isActive('highlight'))" :title="t('schoolDocuments.templates.editor.highlight')"><Highlighter class="w-4 h-4" /></Button>
        </PopoverTrigger>
        <PopoverPortal>
          <PopoverContent :side-offset="4" class="z-50 flex w-48 flex-wrap gap-2 rounded-md border bg-white p-3 shadow-lg">
            <button v-for="color in HIGHLIGHTS" :key="color" type="button" class="size-6 rounded-full border" :style="{ backgroundColor: color }" :title="color" @click="applyHighlight(color)" />
            <Button type="button" size="sm" variant="outline" class="w-full" @click="applyHighlight(null)">{{ t('schoolDocuments.templates.editor.clearColor') }}</Button>
          </PopoverContent>
        </PopoverPortal>
      </PopoverRoot>

      <PopoverRoot>
        <PopoverTrigger as-child>
          <Button type="button" size="icon" variant="ghost" class="shrink-0 text-slate-700" :title="t('schoolDocuments.templates.editor.textColor')"><Palette class="w-4 h-4" /></Button>
        </PopoverTrigger>
        <PopoverPortal>
          <PopoverContent :side-offset="4" class="z-50 flex w-48 flex-wrap gap-2 rounded-md border bg-white p-3 shadow-lg">
            <button v-for="color in PALETTE" :key="color" type="button" class="size-6 rounded-full border" :style="{ backgroundColor: color }" :title="color" @click="applyColor(color)" />
            <Button type="button" size="sm" variant="outline" class="w-full" @click="applyColor(null)">{{ t('schoolDocuments.templates.editor.clearColor') }}</Button>
          </PopoverContent>
        </PopoverPortal>
      </PopoverRoot>

      <PopoverRoot v-model:open="linkOpen">
        <PopoverTrigger as-child>
          <Button type="button" size="icon" variant="ghost" class="shrink-0" :class="buttonClass(editor.isActive('link'))" :title="t('schoolDocuments.templates.editor.link')"><Link2 class="w-4 h-4" /></Button>
        </PopoverTrigger>
        <PopoverPortal>
          <PopoverContent :side-offset="4" class="z-50 w-72 space-y-2 rounded-md border bg-white p-3 shadow-lg">
            <Input v-model="linkUrl" :placeholder="t('schoolDocuments.templates.editor.linkPlaceholder')" @keydown.enter.prevent="applyLink" />
            <div class="flex justify-end gap-2">
              <Button v-if="editor.isActive('link')" type="button" size="sm" variant="outline" @click="removeLink">{{ t('schoolDocuments.templates.editor.linkRemove') }}</Button>
              <Button type="button" size="sm" variant="navy" @click="applyLink">{{ t('schoolDocuments.templates.editor.linkApply') }}</Button>
            </div>
          </PopoverContent>
        </PopoverPortal>
      </PopoverRoot>

      <div class="mx-1 h-6 w-px shrink-0 bg-slate-200" />

      <Button v-for="item in alignItems()" :key="item.key" type="button" size="icon" variant="ghost" class="shrink-0" :class="buttonClass(item.active)" :title="t(`schoolDocuments.templates.editor.${item.key}`)" @click="item.run">
        <component :is="item.icon" class="w-4 h-4" />
      </Button>

      <div class="mx-1 h-6 w-px shrink-0 bg-slate-200" />

      <input ref="imageInput" type="file" accept="image/png,image/jpeg,image/webp,image/gif" class="hidden" @change="onImagePicked" />
      <Button type="button" size="icon" variant="ghost" class="shrink-0 text-slate-700" :title="t('schoolDocuments.templates.editor.image')" @click="imageInput?.click()"><ImagePlus class="w-4 h-4" /></Button>

      <Button type="button" size="icon" variant="ghost" class="shrink-0" :class="buttonClass(editor.isActive('table'))" :title="t('schoolDocuments.templates.editor.table')" @click="chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()"><Table class="w-4 h-4" /></Button>

      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <Button type="button" size="icon" variant="ghost" class="shrink-0 text-slate-700" :title="t('schoolDocuments.templates.editor.moreMenu')"><Ellipsis class="w-4 h-4" /></Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem v-for="item in moreItems()" :key="item.key" :class="item.active ? 'bg-teal-50 text-teal-800' : ''" @select="item.run">
            <component :is="item.icon" class="w-4 h-4" />
            {{ t(`schoolDocuments.templates.editor.${item.key}`) }}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <div class="mx-1 h-6 w-px shrink-0 bg-slate-200" />

      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <Button type="button" variant="ghost" class="shrink-0 gap-1 px-2 text-teal-800" :title="t('schoolDocuments.templates.editor.insertVariable')">
            <Braces class="w-4 h-4" />
            <span class="text-sm">{{ t('schoolDocuments.templates.editor.variables') }}</span>
            <ChevronDown class="w-3 h-3" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem v-for="token in variableTokens" :key="token" @select="insertVariable(token)">{{ token }}</DropdownMenuItem>
          <DropdownMenuItem v-if="variableTokens.length === 0" disabled>{{ t('schoolDocuments.templates.editor.noVariables') }}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>

    <div v-if="editor.isActive('table')" class="no-scrollbar flex items-center gap-1 overflow-x-auto border-b bg-white px-3 py-2 md:justify-center">
      <Button v-for="item in tableItems()" :key="item.key" type="button" size="icon" variant="ghost" class="shrink-0 text-slate-700" :title="t(`schoolDocuments.templates.editor.${item.key}`)" @click="item.run">
        <component :is="item.icon" class="w-4 h-4" />
      </Button>
      <Button type="button" size="sm" variant="destructive" class="shrink-0" @click="chain().deleteTable().run()">{{ t('schoolDocuments.templates.editor.deleteTable') }}</Button>
    </div>

    <div v-if="editor.isActive('image')" class="no-scrollbar flex items-center gap-1 overflow-x-auto border-b bg-white px-3 py-2 md:justify-center">
      <Button v-for="percent in IMAGE_SIZE_PERCENTS" :key="percent" type="button" size="sm" variant="outline" class="shrink-0" @click="setImageWidth(percent)">{{ percent }}%</Button>
      <Button type="button" size="sm" variant="destructive" class="shrink-0" @click="chain().deleteSelection().run()">{{ t('schoolDocuments.templates.editor.deleteImage') }}</Button>
    </div>

    <BubbleMenu :editor="editor">
      <div class="flex items-center gap-1 rounded-md border bg-white p-1 shadow-lg">
        <Button v-for="item in markItems()" :key="item.key" type="button" size="icon" variant="ghost" :class="buttonClass(item.active)" :title="t(`schoolDocuments.templates.editor.${item.key}`)" @mousedown.prevent @click="item.run">
          <component :is="item.icon" class="w-4 h-4" />
        </Button>
      </div>
    </BubbleMenu>

    <div ref="scroller" class="h-120 overflow-auto p-4 md:p-8">
      <div class="mx-auto" :style="{ width: `${PAGE_WIDTH_PX * scale}px`, height: `${contentHeight * scale}px` }">
        <div ref="sheet" class="rich-text-editor relative" :style="{ width: `${PAGE_WIDTH_PX}px`, transform: `scale(${scale})`, transformOrigin: 'top left' }">
          <EditorContent :editor="editor" />
          <div v-if="imageBox" class="pointer-events-none absolute" :style="{ left: `${imageBox.left}px`, top: `${imageBox.top}px`, width: `${imageBox.width}px`, height: `${imageBox.height}px` }">
            <span
              v-for="handle in IMAGE_HANDLES"
              :key="handle.key"
              class="pointer-events-auto absolute size-3 touch-none rounded-sm border-2 border-white bg-teal-600"
              :class="handle.class"
              @pointerdown.prevent="startImageResize($event, handle.direction)"
              @pointermove="moveImageResize"
              @pointerup="stopImageResize"
              @pointercancel="stopImageResize"
            />
          </div>
        </div>
      </div>
    </div>

    <div class="flex justify-end gap-3 border-t bg-white px-3 py-1.5 text-xs text-slate-500">
      <span>{{ t('schoolDocuments.templates.editor.pages', { count: pageCount }) }}</span>
      <span>{{ t('schoolDocuments.templates.editor.words', { count: editor.storage.characterCount.words() }) }}</span>
      <span>{{ t('schoolDocuments.templates.editor.characters', { count: editor.storage.characterCount.characters() }) }}</span>
    </div>
  </div>
</template>

<style scoped>
.no-scrollbar { scrollbar-width: none; }
.no-scrollbar::-webkit-scrollbar { display: none; }
.rich-text-editor :deep(.ProseMirror) {
  background: #ffffff;
  outline: none;
  font-family: 'Times New Roman', Times, serif;
  font-size: 16px;
  line-height: 1.6;
}
.rich-text-editor :deep(.ProseMirror p.is-editor-empty:first-child::before) {
  content: attr(data-placeholder);
  float: left;
  height: 0;
  color: #a8a29e;
  pointer-events: none;
}
.rich-text-editor :deep(h1) { font-size: 1.5em; font-weight: 700; margin: 0.75em 0 0.5em; }
.rich-text-editor :deep(h2) { font-size: 1.25em; font-weight: 700; margin: 0.75em 0 0.5em; }
.rich-text-editor :deep(h3) { font-size: 1.125em; font-weight: 600; margin: 0.75em 0 0.5em; }
.rich-text-editor :deep(ul) { list-style: disc; padding-left: 1.5em; }
.rich-text-editor :deep(ol) { list-style: decimal; padding-left: 1.5em; }
.rich-text-editor :deep(blockquote) { border-left: 3px solid #cbd5e1; margin: 0.75em 0; padding-left: 1em; color: #475569; }
.rich-text-editor :deep(pre) { background: #0f172a; color: #e2e8f0; border-radius: 0.375em; margin: 0.75em 0; padding: 0.75em 1em; overflow-x: auto; font-family: monospace; font-size: 0.875em; }
.rich-text-editor :deep(code) { background: #f1f5f9; border-radius: 0.25rem; padding: 0.125rem 0.25rem; font-family: monospace; font-size: 0.875em; }
.rich-text-editor :deep(pre code) { background: none; padding: 0; }
.rich-text-editor :deep(a) { color: #0f766e; text-decoration: underline; cursor: pointer; }
.rich-text-editor :deep(mark) { border-radius: 0.125rem; padding: 0 0.125rem; }
.rich-text-editor :deep(img) { max-width: 100%; height: auto; }
.rich-text-editor :deep(img.ProseMirror-selectednode) { outline: 2px solid #0d9488; }
.rich-text-editor :deep(hr) { margin: 1em 0; }
.rich-text-editor :deep(table) { border-collapse: collapse; width: 100%; margin: 0.75em 0; }
.rich-text-editor :deep(th),
.rich-text-editor :deep(td) { border: 1px solid currentColor; padding: 0.25rem 0.5rem; min-width: 3rem; }
.rich-text-editor :deep(th) { font-weight: 600; }
.rich-text-editor :deep(.variable-chip) { background: #ccfbf1; color: #115e59; border-radius: 0.25rem; padding: 0.0625rem 0.25rem; font-weight: 500; }
</style>
