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
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import { Color, FontFamily, FontSize, TextStyle } from '@tiptap/extension-text-style';
import { CharacterCount, Placeholder } from '@tiptap/extensions';
import { PaginationPlus } from 'tiptap-pagination-plus';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import type { EditorView } from '@tiptap/pm/view';
import { PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger } from 'reka-ui';
import { sanitizeHtml } from '@/lib/sanitize';
import { confirmDialog } from '@/lib/confirm';
import { toast } from '@/lib/toast';
import { formatShortcut } from '@/lib/shortcut';
import { IMAGE_ROTATION_STEP } from '@/lib/documentStyles';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useUploadDocumentTemplateMediaMutation } from '@/hooks/School/DocumentTemplates/documentTemplate.mutations';
import { DOCUMENT_MEDIA_MAX_SIZE, DOCUMENT_MEDIA_MIME_TYPES } from '@/types/School/DocumentTemplates/documentTemplate';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuShortcut, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import {
  AlignCenter, AlignJustify, AlignLeft, AlignRight, Bold, Braces, ChevronDown, Code, Code2, Ellipsis, FileUp, Highlighter, ImagePlus, Italic, Link2,
  List, ListOrdered, Minus, Move, Palette, Plus, Quote, Redo2, RotateCw, SeparatorHorizontal, Strikethrough, Subscript as SubscriptIcon,
  Superscript as SuperscriptIcon, Table, Underline, Undo2
} from 'lucide-vue-next';
import ToolbarButton from '@/components/ui/rich-text/ToolbarButton.vue';
import ToolbarTip from '@/components/ui/rich-text/ToolbarTip.vue';
import FontControls from '@/components/ui/rich-text/FontControls.vue';
import ParagraphControls from '@/components/ui/rich-text/ParagraphControls.vue';
import TableStyleBar from '@/components/ui/rich-text/TableStyleBar.vue';
import ImageBar from '@/components/ui/rich-text/ImageBar.vue';
import CropDialog from '@/components/ui/rich-text/CropDialog.vue';
import { BlockStyle } from '@/components/ui/rich-text/extensions/BlockStyle';
import { FloatingImage, isFloating } from '@/components/ui/rich-text/extensions/FloatingImage';
import type { FloatingImageAttributes } from '@/components/ui/rich-text/extensions/FloatingImage';
import { addUploadPlaceholder, ImageUploadPlaceholder, takeUploadPlaceholder } from '@/components/ui/rich-text/extensions/ImageUploadPlaceholder';
import { ListStyle } from '@/components/ui/rich-text/extensions/ListStyle';
import { PageBreak } from '@/components/ui/rich-text/extensions/PageBreak';
import { TableStyle } from '@/components/ui/rich-text/extensions/TableStyle';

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
const RADIANS_TO_DEGREES = 180 / Math.PI;

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
}>();

const { t } = useI18n();
const label = (key: string) => t(`schoolDocuments.templates.editor.${key}`);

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

const linkOpen = ref(false);
const linkUrl = ref('');

const imageFiles = (files?: FileList | null) => Array.from(files ?? []).filter((file) => file.type.startsWith('image/'));

/** Alt+klik memilih gambar di depan atau di belakang teks yang tertimpa teks; gambar paling atas di titik itu dipilih. */
const selectFloatingImageAt = (view: EditorView, event: MouseEvent) => {
  const images = Array.from(view.dom.querySelectorAll('img'));
  const hit = images
    .filter((image) => isFloating((image.dataset.wrap ?? 'inline') as FloatingImageAttributes['wrap']))
    .filter((image) => {
      const rect = image.getBoundingClientRect();
      return event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
    })
    .sort((a, b) => Number(b.dataset.layer) - Number(a.dataset.layer))[0];
  if (!hit) return false;
  const positions: number[] = [];
  view.state.doc.descendants((node, pos) => {
    if (node.type.name === 'image') positions.push(pos);
  });
  const pos = positions[images.indexOf(hit)];
  if (pos === undefined) return false;
  editor.value?.chain().focus().setNodeSelection(pos).run();
  return true;
};

const editor = useEditor({
  content: sanitizeHtml(props.modelValue),
  extensions: [
    StarterKit.configure({ heading: { levels: [1, 2, 3] }, link: { openOnClick: false, autolink: true } }),
    TableKit,
    TableStyle,
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    Highlight.configure({ multicolor: true }),
    FloatingImage.configure({ inline: true, allowBase64: true }),
    ImageUploadPlaceholder,
    Subscript,
    Superscript,
    TextStyle,
    Color,
    FontFamily,
    FontSize,
    BlockStyle,
    ListStyle,
    PageBreak,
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
  editorProps: {
    handleDrop: (view, event) => {
      const images = imageFiles(event.dataTransfer?.files);
      if (images.length === 0) return false;
      event.preventDefault();
      void uploadImages(images, view.posAtCoords({ left: event.clientX, top: event.clientY })?.pos ?? view.state.selection.from);
      return true;
    },
    handlePaste: (view, event) => {
      const images = imageFiles(event.clipboardData?.files);
      if (images.length === 0) return false;
      event.preventDefault();
      void uploadImages(images, view.state.selection.from);
      return true;
    },
    handleKeyDown: (_view, event) => {
      if (!(event.ctrlKey || event.metaKey) || event.shiftKey || event.altKey || event.key.toLowerCase() !== 'k') return false;
      event.preventDefault();
      linkOpen.value = true;
      return true;
    },
    handleDOMEvents: {
      mousedown: (view, event) => (event.altKey ? selectFloatingImageAt(view, event) : false),
    },
  },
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
  shortcut?: string;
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
    { key: 'undo', icon: Undo2, shortcut: 'Mod-Z', disabled: !e.can().undo(), run: () => chain().undo().run() },
    { key: 'redo', icon: Redo2, shortcut: 'Mod-Y', disabled: !e.can().redo(), run: () => chain().redo().run() },
  ];
};

const markItems = (): ToolbarItem[] => {
  const e = editor.value;
  if (!e) return [];
  return [
    { key: 'bold', icon: Bold, shortcut: 'Mod-B', active: e.isActive('bold'), run: () => chain().toggleBold().run() },
    { key: 'italic', icon: Italic, shortcut: 'Mod-I', active: e.isActive('italic'), run: () => chain().toggleItalic().run() },
    { key: 'strike', icon: Strikethrough, shortcut: 'Mod-Shift-S', active: e.isActive('strike'), run: () => chain().toggleStrike().run() },
    { key: 'underline', icon: Underline, shortcut: 'Mod-U', active: e.isActive('underline'), run: () => chain().toggleUnderline().run() },
  ];
};

const alignItems = (): ToolbarItem[] => {
  const e = editor.value;
  if (!e) return [];
  return [
    { key: 'alignLeft', icon: AlignLeft, shortcut: 'Mod-Shift-L', active: e.isActive({ textAlign: 'left' }), run: () => chain().setTextAlign('left').run() },
    { key: 'alignCenter', icon: AlignCenter, shortcut: 'Mod-Shift-E', active: e.isActive({ textAlign: 'center' }), run: () => chain().setTextAlign('center').run() },
    { key: 'alignRight', icon: AlignRight, shortcut: 'Mod-Shift-R', active: e.isActive({ textAlign: 'right' }), run: () => chain().setTextAlign('right').run() },
    { key: 'alignJustify', icon: AlignJustify, shortcut: 'Mod-Shift-J', active: e.isActive({ textAlign: 'justify' }), run: () => chain().setTextAlign('justify').run() },
  ];
};

const listItems = (): ToolbarItem[] => {
  const e = editor.value;
  if (!e) return [];
  return [
    { key: 'bulletList', icon: List, shortcut: 'Mod-Shift-8', active: e.isActive('bulletList'), run: () => chain().toggleBulletList().run() },
    { key: 'orderedList', icon: ListOrdered, shortcut: 'Mod-Shift-7', active: e.isActive('orderedList'), run: () => chain().toggleOrderedList().run() },
    { key: 'blockquote', icon: Quote, shortcut: 'Mod-Shift-B', active: e.isActive('blockquote'), run: () => chain().toggleBlockquote().run() },
    { key: 'codeBlock', icon: Code2, shortcut: 'Mod-Alt-C', active: e.isActive('codeBlock'), run: () => chain().toggleCodeBlock().run() },
  ];
};

const moreItems = (): ToolbarItem[] => {
  const e = editor.value;
  if (!e) return [];
  return [
    { key: 'subscript', icon: SubscriptIcon, shortcut: 'Mod-,', active: e.isActive('subscript'), run: () => chain().toggleSubscript().run() },
    { key: 'superscript', icon: SuperscriptIcon, shortcut: 'Mod-.', active: e.isActive('superscript'), run: () => chain().toggleSuperscript().run() },
    { key: 'code', icon: Code, shortcut: 'Mod-E', active: e.isActive('code'), run: () => chain().toggleCode().run() },
    { key: 'horizontalRule', icon: Minus, run: () => chain().setHorizontalRule().run() },
    { key: 'pageBreak', icon: SeparatorHorizontal, shortcut: 'Mod-Enter', run: () => chain().setPageBreak().run() },
  ];
};

const HEADING_OPTIONS = [
  { value: 'p', key: 'paragraph', shortcut: 'Mod-Alt-0' },
  { value: 'h1', key: 'heading1', shortcut: 'Mod-Alt-1' },
  { value: 'h2', key: 'heading2', shortcut: 'Mod-Alt-2' },
  { value: 'h3', key: 'heading3', shortcut: 'Mod-Alt-3' },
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

/**
 * Kotak gambar terpilih dalam koordinat lembar (tanpa zoom). Ukuran memakai ukuran tata letak (tidak terpengaruh rotasi)
 * dan titik tengah memakai kotak yang tampil, supaya handle ikut miring bersama gambar.
 */
interface ImageBox { centerX: number; centerY: number; width: number; height: number; rotation: number; floating: boolean }
interface ImageHud { left: number; top: number; text: string }
const sheet = ref<HTMLElement | null>(null);
const imageBox = ref<ImageBox | null>(null);
const imageHud = ref<ImageHud | null>(null);

const selectedImageElement = () => {
  const selected = editor.value?.view.dom.querySelector<HTMLElement>('.ProseMirror-selectednode');
  return selected?.tagName === 'IMG' ? selected as HTMLImageElement : selected?.querySelector('img') ?? null;
};

const updateImageBox = () => {
  const image = selectedImageElement();
  if (!image || !sheet.value || scale.value <= 0) {
    imageBox.value = null;
    return;
  }
  const imageRect = image.getBoundingClientRect();
  const sheetRect = sheet.value.getBoundingClientRect();
  imageBox.value = {
    centerX: (imageRect.left + imageRect.width / 2 - sheetRect.left) / scale.value,
    centerY: (imageRect.top + imageRect.height / 2 - sheetRect.top) / scale.value,
    width: image.offsetWidth,
    height: image.offsetHeight,
    rotation: Number(image.dataset.rotation) || 0,
    floating: isFloating((image.dataset.wrap ?? 'inline') as FloatingImageAttributes['wrap']),
  };
};

const pageCount = ref(1);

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

const imageInput = ref<HTMLInputElement | null>(null);

const loadImage = (source: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const image = new window.Image();
  image.onload = () => resolve(image);
  image.onerror = reject;
  image.src = source;
});

const { mutateAsync: uploadMedia, isPending: isUploadingImage } = useUploadDocumentTemplateMediaMutation();

/** Gambar diunggah ke penyimpanan publik backend; isi dokumen hanya menyimpan URL-nya. Selama unggah, kotak skeleton tampil di posisi sisip. */
const uploadImages = async (files: File[], position: number) => {
  const view = editor.value?.view;
  if (!view) return;
  let insertAt = position;
  for (const file of files) {
    if (!DOCUMENT_MEDIA_MIME_TYPES.includes(file.type) || file.size > DOCUMENT_MEDIA_MAX_SIZE) {
      toast.error(label('imageInvalid'));
      continue;
    }
    const id = {};
    addUploadPlaceholder(view, id, insertAt);
    const preview = URL.createObjectURL(file);
    try {
      const [{ naturalWidth }, res] = await Promise.all([loadImage(preview), uploadMedia(file)]);
      const pos = takeUploadPlaceholder(view, id);
      if (pos === null) continue;
      editor.value?.chain().insertContentAt(pos, { type: 'image', attrs: { src: res.data.url, alt: file.name, width: Math.min(naturalWidth || CONTENT_WIDTH_PX, CONTENT_WIDTH_PX) } }).run();
      insertAt = pos + 1;
    } catch {
      // Kegagalan unggah sudah ditampilkan oleh toast mutation; gambar yang tidak terbaca ikut ditolak.
      takeUploadPlaceholder(view, id);
    } finally {
      URL.revokeObjectURL(preview);
    }
  }
};

const onImagePicked = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const files = Array.from(input.files ?? []);
  input.value = '';
  if (files.length > 0) void uploadImages(files, editor.value?.state.selection.from ?? 0);
};

const setImageWidth = (percent: number) => {
  chain().updateAttributes('image', { width: Math.round((CONTENT_WIDTH_PX * percent) / 100), height: null }).run();
};

/** Jarak geser dibagi zoom supaya hasilnya sama persis di semua tingkat zoom. */
interface ImageGesture {
  kind: 'resize' | 'rotate' | 'move';
  startX: number;
  startY: number;
  startWidth: number;
  startHeight: number;
  direction: number;
  position: number;
  startOffsetX: number;
  startOffsetY: number;
  centerClientX: number;
  centerClientY: number;
}
let imageGesture: ImageGesture | null = null;

const startImageGesture = (event: PointerEvent, kind: ImageGesture['kind'], direction = 1) => {
  const image = selectedImageElement();
  if (!imageBox.value || !editor.value || !image) return;
  const rect = image.getBoundingClientRect();
  imageGesture = {
    kind,
    startX: event.clientX,
    startY: event.clientY,
    startWidth: imageBox.value.width,
    startHeight: imageBox.value.height,
    direction,
    position: editor.value.state.selection.from,
    startOffsetX: Number(image.dataset.x) || 0,
    startOffsetY: Number(image.dataset.y) || 0,
    centerClientX: rect.left + rect.width / 2,
    centerClientY: rect.top + rect.height / 2,
  };
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
};

/** Pilihan gambar dipulihkan di tiap pembaruan agar handle tidak hilang di tengah geser. */
const applyImageAttributes = (attributes: Partial<FloatingImageAttributes> & { width?: number; height?: number | null }, position: number) => {
  editor.value?.chain().updateAttributes('image', attributes).setNodeSelection(position).run();
};

const moveImageGesture = (event: PointerEvent) => {
  if (!imageGesture || !editor.value || !imageBox.value) return;
  const gesture = imageGesture;
  const box = imageBox.value;

  if (gesture.kind === 'resize') {
    const delta = (gesture.direction * (event.clientX - gesture.startX)) / scale.value;
    const width = Math.round(Math.min(CONTENT_WIDTH_PX, Math.max(MIN_IMAGE_WIDTH_PX, gesture.startWidth + delta)));
    applyImageAttributes({ width, height: null }, gesture.position);
    imageHud.value = {
      left: box.centerX,
      top: box.centerY + (gesture.startHeight * width) / gesture.startWidth / 2,
      text: t('schoolDocuments.templates.editor.image.sizeHud', { width, height: Math.round((gesture.startHeight * width) / gesture.startWidth) }),
    };
    return;
  }

  if (gesture.kind === 'rotate') {
    let degrees = Math.atan2(event.clientY - gesture.centerClientY, event.clientX - gesture.centerClientX) * RADIANS_TO_DEGREES + 90;
    if (degrees > 180) degrees -= 360;
    if (event.shiftKey) degrees = Math.round(degrees / IMAGE_ROTATION_STEP) * IMAGE_ROTATION_STEP;
    const rotation = Math.round(degrees);
    applyImageAttributes({ rotation }, gesture.position);
    imageHud.value = { left: box.centerX, top: box.centerY - box.height / 2 - 24, text: `${rotation}°` };
    return;
  }

  applyImageAttributes({
    offsetX: Math.round(gesture.startOffsetX + (event.clientX - gesture.startX) / scale.value),
    offsetY: Math.round(gesture.startOffsetY + (event.clientY - gesture.startY) / scale.value),
  }, gesture.position);
};

const stopImageGesture = () => {
  imageGesture = null;
  imageHud.value = null;
};

const cropOpen = ref(false);
const cropSource = computed(() => {
  const attributes = editor.value?.getAttributes('image') as Partial<FloatingImageAttributes & { src: string }> | undefined;
  return attributes?.originalSrc ?? attributes?.src ?? null;
});

/** Hasil crop diunggah sebagai gambar baru; gambar asli disimpan di `originalSrc` supaya crop bisa diulang atau dikembalikan. */
const applyCrop = async (result: { file: File; naturalWidth: number }) => {
  const attributes = editor.value?.getAttributes('image') as Partial<FloatingImageAttributes & { src: string }> | undefined;
  if (!attributes?.src) return;
  try {
    const res = await uploadMedia(result.file);
    chain().updateAttributes('image', {
      src: res.data.url,
      originalSrc: attributes.originalSrc ?? attributes.src,
      width: Math.min(result.naturalWidth, CONTENT_WIDTH_PX),
      height: null,
    }).run();
    cropOpen.value = false;
  } catch {
    // Kegagalan unggah sudah ditampilkan oleh toast mutation.
  }
};

const docxInput = ref<HTMLInputElement | null>(null);

const importDocx = async (file: File) => {
  try {
    const { default: mammoth } = await import('mammoth');
    const result = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() }, { styleMap: ['u => u'] });
    editor.value?.commands.setContent(sanitizeHtml(result.value), { emitUpdate: true });
  } catch {
    toast.error(label('importFailed'));
  }
};

const onDocxPicked = async (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  if (!editor.value?.isEmpty) {
    const confirmed = await confirmDialog({
      title: label('importConfirmTitle'),
      message: label('importConfirmMessage'),
    });
    if (!confirmed) return;
  }
  await importDocx(file);
};

const buttonClass = (active?: boolean) => (active ? 'bg-teal-100 text-teal-800 hover:bg-teal-100' : 'text-slate-700');

onBeforeUnmount(() => editor.value?.destroy());
</script>

<template>
  <TooltipProvider v-if="editor" :delay-duration="300">
    <div class="overflow-hidden rounded-2xl border bg-stone-100 shadow-sm">
      <div class="no-scrollbar flex items-center gap-1 overflow-x-auto border-b bg-white px-3 py-2 md:flex-wrap md:justify-center md:overflow-visible">
        <input ref="docxInput" type="file" accept=".docx" class="hidden" @change="onDocxPicked" />
        <Button type="button" size="icon" variant="ghost" class="shrink-0 text-slate-700" :title="label('importDocx')" @click="docxInput?.click()"><FileUp class="w-4 h-4" /></Button>

        <div class="mx-1 h-6 w-px shrink-0 bg-slate-200" />

        <ToolbarButton v-for="item in historyItems()" :key="item.key" :label="label(item.key)" :shortcut="item.shortcut" :disabled="item.disabled" @click="item.run">
          <component :is="item.icon" class="w-4 h-4" />
        </ToolbarButton>

        <div class="mx-1 h-6 w-px shrink-0 bg-slate-200" />

        <Button type="button" size="icon" variant="ghost" class="shrink-0 text-slate-700" :disabled="zoom <= ZOOM_MIN" :title="label('zoomOut')" @click="zoomBy(-ZOOM_STEP)"><Minus class="w-4 h-4" /></Button>
        <span class="w-12 shrink-0 text-center text-sm text-slate-700">{{ zoom }}%</span>
        <Button type="button" size="icon" variant="ghost" class="shrink-0 text-slate-700" :disabled="zoom >= ZOOM_MAX" :title="label('zoomIn')" @click="zoomBy(ZOOM_STEP)"><Plus class="w-4 h-4" /></Button>

        <div class="mx-1 h-6 w-px shrink-0 bg-slate-200" />

        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button type="button" variant="ghost" class="shrink-0 gap-1 px-2 text-slate-700" :title="label('headingLabel')">
              <span class="font-semibold">H</span>
              <ChevronDown class="w-3 h-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem v-for="option in HEADING_OPTIONS" :key="option.value" :class="headingValue === option.value ? 'bg-teal-50 text-teal-800' : ''" @select="setHeading(option.value)">
              {{ label(option.key) }}
              <DropdownMenuShortcut>{{ formatShortcut(option.shortcut) }}</DropdownMenuShortcut>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <FontControls :editor="editor" />

        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button type="button" variant="ghost" class="shrink-0 gap-1 px-2 text-slate-700" :title="label('listMenu')">
              <List class="w-4 h-4" />
              <ChevronDown class="w-3 h-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem v-for="item in listItems()" :key="item.key" :class="item.active ? 'bg-teal-50 text-teal-800' : ''" @select="item.run">
              <component :is="item.icon" class="w-4 h-4" />
              {{ label(item.key) }}
              <DropdownMenuShortcut v-if="item.shortcut">{{ formatShortcut(item.shortcut) }}</DropdownMenuShortcut>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <ParagraphControls :editor="editor" />

        <div class="mx-1 h-6 w-px shrink-0 bg-slate-200" />

        <ToolbarButton v-for="item in markItems()" :key="item.key" :label="label(item.key)" :shortcut="item.shortcut" :active="item.active" @click="item.run">
          <component :is="item.icon" class="w-4 h-4" />
        </ToolbarButton>

        <PopoverRoot>
          <ToolbarTip :label="label('highlight')" shortcut="Mod-Shift-H">
            <PopoverTrigger as-child>
              <Button type="button" size="icon" variant="ghost" class="shrink-0" :class="buttonClass(editor.isActive('highlight'))" :aria-label="label('highlight')"><Highlighter class="w-4 h-4" /></Button>
            </PopoverTrigger>
          </ToolbarTip>
          <PopoverPortal>
            <PopoverContent :side-offset="4" class="z-50 flex w-48 flex-wrap gap-2 rounded-md border bg-white p-3 shadow-lg">
              <button v-for="color in HIGHLIGHTS" :key="color" type="button" class="size-6 rounded-full border" :style="{ backgroundColor: color }" :title="color" @click="applyHighlight(color)" />
              <Button type="button" size="sm" variant="outline" class="w-full" @click="applyHighlight(null)">{{ label('clearColor') }}</Button>
            </PopoverContent>
          </PopoverPortal>
        </PopoverRoot>

        <PopoverRoot>
          <PopoverTrigger as-child>
            <Button type="button" size="icon" variant="ghost" class="shrink-0 text-slate-700" :title="label('textColor')"><Palette class="w-4 h-4" /></Button>
          </PopoverTrigger>
          <PopoverPortal>
            <PopoverContent :side-offset="4" class="z-50 flex w-48 flex-wrap gap-2 rounded-md border bg-white p-3 shadow-lg">
              <button v-for="color in PALETTE" :key="color" type="button" class="size-6 rounded-full border" :style="{ backgroundColor: color }" :title="color" @click="applyColor(color)" />
              <Button type="button" size="sm" variant="outline" class="w-full" @click="applyColor(null)">{{ label('clearColor') }}</Button>
            </PopoverContent>
          </PopoverPortal>
        </PopoverRoot>

        <PopoverRoot v-model:open="linkOpen">
          <ToolbarTip :label="label('link')" shortcut="Mod-K">
            <PopoverTrigger as-child>
              <Button type="button" size="icon" variant="ghost" class="shrink-0" :class="buttonClass(editor.isActive('link'))" :aria-label="label('link')"><Link2 class="w-4 h-4" /></Button>
            </PopoverTrigger>
          </ToolbarTip>
          <PopoverPortal>
            <PopoverContent :side-offset="4" class="z-50 w-72 space-y-2 rounded-md border bg-white p-3 shadow-lg">
              <Input v-model="linkUrl" :placeholder="label('linkPlaceholder')" @keydown.enter.prevent="applyLink" />
              <div class="flex justify-end gap-2">
                <Button v-if="editor.isActive('link')" type="button" size="sm" variant="outline" @click="removeLink">{{ label('linkRemove') }}</Button>
                <Button type="button" size="sm" variant="navy" @click="applyLink">{{ label('linkApply') }}</Button>
              </div>
            </PopoverContent>
          </PopoverPortal>
        </PopoverRoot>

        <div class="mx-1 h-6 w-px shrink-0 bg-slate-200" />

        <ToolbarButton v-for="item in alignItems()" :key="item.key" :label="label(item.key)" :shortcut="item.shortcut" :active="item.active" @click="item.run">
          <component :is="item.icon" class="w-4 h-4" />
        </ToolbarButton>

        <div class="mx-1 h-6 w-px shrink-0 bg-slate-200" />

        <input ref="imageInput" type="file" multiple :accept="DOCUMENT_MEDIA_MIME_TYPES.join(',')" class="hidden" @change="onImagePicked" />
        <Button type="button" size="icon" variant="ghost" class="shrink-0 text-slate-700" :disabled="isUploadingImage" :title="label('image.insert')" @click="imageInput?.click()"><ImagePlus class="w-4 h-4" /></Button>

        <Button type="button" size="icon" variant="ghost" class="shrink-0" :class="buttonClass(editor.isActive('table'))" :title="label('table.insert')" @click="chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()"><Table class="w-4 h-4" /></Button>

        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button type="button" size="icon" variant="ghost" class="shrink-0 text-slate-700" :title="label('moreMenu')"><Ellipsis class="w-4 h-4" /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem v-for="item in moreItems()" :key="item.key" :class="item.active ? 'bg-teal-50 text-teal-800' : ''" @select="item.run">
              <component :is="item.icon" class="w-4 h-4" />
              {{ label(item.key) }}
              <DropdownMenuShortcut v-if="item.shortcut">{{ formatShortcut(item.shortcut) }}</DropdownMenuShortcut>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <div class="mx-1 h-6 w-px shrink-0 bg-slate-200" />

        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button type="button" variant="ghost" class="shrink-0 gap-1 px-2 text-teal-800" :title="label('insertVariable')">
              <Braces class="w-4 h-4" />
              <span class="text-sm">{{ label('variables') }}</span>
              <ChevronDown class="w-3 h-3" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem v-for="token in variableTokens" :key="token" @select="insertVariable(token)">{{ token }}</DropdownMenuItem>
            <DropdownMenuItem v-if="variableTokens.length === 0" disabled>{{ label('noVariables') }}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <TableStyleBar v-if="editor.isActive('table')" :editor="editor" />

      <ImageBar v-if="editor.isActive('image')" :editor="editor" :size-percents="IMAGE_SIZE_PERCENTS" @size="setImageWidth" @crop="cropOpen = true" />

      <BubbleMenu :editor="editor">
        <div class="flex items-center gap-1 rounded-md border bg-white p-1 shadow-lg">
          <Button v-for="item in markItems()" :key="item.key" type="button" size="icon" variant="ghost" :class="buttonClass(item.active)" :title="label(item.key)" @mousedown.prevent @click="item.run">
            <component :is="item.icon" class="w-4 h-4" />
          </Button>
        </div>
      </BubbleMenu>

      <div ref="scroller" class="h-120 overflow-auto p-4 md:p-8">
        <div class="mx-auto" :style="{ width: `${PAGE_WIDTH_PX * scale}px`, height: `${contentHeight * scale}px` }">
          <div
            ref="sheet"
            class="rich-text-editor relative"
            :style="{ width: `${PAGE_WIDTH_PX}px`, transform: `scale(${scale})`, transformOrigin: 'top left', '--page-break-label': `'${label('pageBreakLabel')}'` }"
          >
            <EditorContent :editor="editor" />
            <div
              v-if="imageBox"
              class="pointer-events-none absolute"
              :style="{ left: `${imageBox.centerX - imageBox.width / 2}px`, top: `${imageBox.centerY - imageBox.height / 2}px`, width: `${imageBox.width}px`, height: `${imageBox.height}px`, transform: `rotate(${imageBox.rotation}deg)` }"
            >
              <span
                v-for="handle in IMAGE_HANDLES"
                :key="handle.key"
                class="pointer-events-auto absolute size-3 touch-none rounded-sm border-2 border-white bg-teal-600"
                :class="handle.class"
                @pointerdown.prevent="startImageGesture($event, 'resize', handle.direction)"
                @pointermove="moveImageGesture"
                @pointerup="stopImageGesture"
                @pointercancel="stopImageGesture"
              />
              <span
                class="pointer-events-auto absolute -top-7 left-1/2 flex size-5 -translate-x-1/2 cursor-grab touch-none items-center justify-center rounded-full border-2 border-white bg-teal-600 text-white"
                :title="label('image.rotation')"
                @pointerdown.prevent="startImageGesture($event, 'rotate')"
                @pointermove="moveImageGesture"
                @pointerup="stopImageGesture"
                @pointercancel="stopImageGesture"
              >
                <RotateCw class="size-3" />
              </span>
              <span
                v-if="imageBox.floating"
                class="pointer-events-auto absolute -left-7 -top-7 flex size-5 cursor-move touch-none items-center justify-center rounded-full border-2 border-white bg-teal-600 text-white"
                :title="label('image.move')"
                @pointerdown.prevent="startImageGesture($event, 'move')"
                @pointermove="moveImageGesture"
                @pointerup="stopImageGesture"
                @pointercancel="stopImageGesture"
              >
                <Move class="size-3" />
              </span>
            </div>
            <p
              v-if="imageHud"
              class="pointer-events-none absolute z-30 -translate-x-1/2 translate-y-2 whitespace-nowrap rounded-md bg-slate-800 px-2 py-1 text-xs text-white"
              :style="{ left: `${imageHud.left}px`, top: `${imageHud.top}px` }"
            >
              {{ imageHud.text }}
            </p>
          </div>
        </div>
      </div>

      <div class="flex justify-end gap-3 border-t bg-white px-3 py-1.5 text-xs text-slate-500">
        <span>{{ label('image.floatingHint') }}</span>
        <span>{{ t('schoolDocuments.templates.editor.pages', { count: pageCount }) }}</span>
        <span>{{ t('schoolDocuments.templates.editor.words', { count: editor.storage.characterCount.words() }) }}</span>
        <span>{{ t('schoolDocuments.templates.editor.characters', { count: editor.storage.characterCount.characters() }) }}</span>
      </div>

      <CropDialog v-model:open="cropOpen" :src="cropSource" :is-saving="isUploadingImage" @apply="applyCrop" />
    </div>
  </TooltipProvider>
</template>

<style scoped>
.no-scrollbar { scrollbar-width: none; }
.no-scrollbar::-webkit-scrollbar { display: none; }

/* Gaya dasar meniru CSS PDF di backend (mou_agreement.blade.php), supaya tampilan editor sama dengan hasil PDF. */
.rich-text-editor :deep(.ProseMirror) {
  position: relative;
  z-index: 0;
  background: #ffffff;
  outline: none;
  font-family: 'Times New Roman', Times, serif;
  font-size: 16px;
  line-height: 1.6;
  text-align: justify;
}
.rich-text-editor :deep(.ProseMirror p.is-editor-empty:first-child::before) {
  content: attr(data-placeholder);
  float: left;
  height: 0;
  color: #a8a29e;
  pointer-events: none;
}
.rich-text-editor :deep(p) { margin: 0 0 10px; }
.rich-text-editor :deep(h1) { font-size: 2em; font-weight: 700; margin: 0.67em 0; }
.rich-text-editor :deep(h2) { font-size: 1.5em; font-weight: 700; margin: 0.83em 0; }
.rich-text-editor :deep(h3) { font-size: 1.17em; font-weight: 700; margin: 1em 0; }
.rich-text-editor :deep(ul) { list-style: disc; margin: 8px 0 12px 20px; padding: 0; }
.rich-text-editor :deep(ol) { list-style: decimal; margin: 8px 0 12px 20px; padding: 0; }
.rich-text-editor :deep(li) { margin-bottom: 4px; }
.rich-text-editor :deep(blockquote) { margin: 1em 40px; }
.rich-text-editor :deep(pre) { margin: 1em 0; overflow-x: auto; font-family: monospace; white-space: pre-wrap; }
.rich-text-editor :deep(code) { font-family: monospace; }
.rich-text-editor :deep(a) { color: #0000ee; text-decoration: underline; cursor: pointer; }
.rich-text-editor :deep(mark) { border-radius: 0.125rem; padding: 0 0.125rem; }
.rich-text-editor :deep(img) { max-width: 100%; height: auto; }
/* PaginationPlus menyusun halaman dengan elemen float. Float gambar diisolasi di paragrafnya sendiri supaya tidak terlempar ke bawah halaman. */
.rich-text-editor :deep(p:has(> img[data-wrap="left"], > img[data-wrap="right"])) { display: flow-root; }
.rich-text-editor :deep(.ProseMirror-selectednode img),
.rich-text-editor :deep(img.ProseMirror-selectednode) { outline: 2px solid #0d9488; }
.rich-text-editor :deep(hr) { margin: 1em 0; }
.rich-text-editor :deep(table) { border-collapse: collapse; width: 100%; margin: 15px 0; }
.rich-text-editor :deep(th),
.rich-text-editor :deep(td) { border: 1px solid #333; padding: 6px 8px; min-width: 3rem; vertical-align: top; font-size: 11pt; }
.rich-text-editor :deep(th) { background-color: #f2f2f2; font-weight: 700; text-align: center; }
.rich-text-editor :deep(.selectedCell) { background-color: #ccfbf1; }
.rich-text-editor :deep([data-page-break]) { position: relative; height: 0; margin: 1em 0; border-top: 2px dashed #94a3b8; }
.rich-text-editor :deep([data-page-break])::after {
  content: var(--page-break-label);
  position: absolute;
  top: -0.8em;
  left: 50%;
  transform: translateX(-50%);
  padding: 0 0.5em;
  background: #ffffff;
  color: #64748b;
  font-family: sans-serif;
  font-size: 12px;
}
.rich-text-editor :deep(.variable-chip) { background: #ccfbf1; color: #115e59; border-radius: 0.25rem; padding: 0.0625rem 0.25rem; font-weight: 500; }
</style>
