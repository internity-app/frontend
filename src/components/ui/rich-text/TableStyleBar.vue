<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import type { Editor } from '@tiptap/vue-3';
import { PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger } from 'reka-ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  AlignCenter, AlignLeft, AlignRight, BetweenHorizontalEnd, BetweenHorizontalStart, BetweenVerticalEnd, BetweenVerticalStart,
  PaintBucket, Ruler, SquareDashed, TableCellsMerge, TableCellsSplit, Trash2,
} from 'lucide-vue-next';
import ToolbarButton from './ToolbarButton.vue';
import type { BorderTarget, TableAlign } from './extensions/TableStyle';
import {
  TABLE_BORDER_DEFAULT, TABLE_BORDER_STYLES, TABLE_BORDER_WIDTHS_PT, TABLE_COLUMN_WIDTH_DEFAULT_PX, TABLE_FILL_COLORS,
  TABLE_LINE_COLORS, TABLE_ROW_HEIGHT_DEFAULT_PT, TABLE_WIDTH_DEFAULT_PERCENT, TRANSPARENT,
} from '@/lib/documentStyles';

const props = defineProps<{ editor: Editor }>();

const { t } = useI18n();
const label = (key: string) => t(`schoolDocuments.templates.editor.${key}`);

const chain = () => props.editor.chain().focus();

const structureItems = () => [
  { key: 'addRowBefore', icon: BetweenHorizontalStart, run: () => chain().addRowBefore().run() },
  { key: 'addRowAfter', icon: BetweenHorizontalEnd, run: () => chain().addRowAfter().run() },
  { key: 'deleteRow', icon: Trash2, run: () => chain().deleteRow().run() },
  { key: 'addColumnBefore', icon: BetweenVerticalStart, run: () => chain().addColumnBefore().run() },
  { key: 'addColumnAfter', icon: BetweenVerticalEnd, run: () => chain().addColumnAfter().run() },
  { key: 'deleteColumn', icon: Trash2, run: () => chain().deleteColumn().run() },
];

const setCellAttributes = (attributes: Record<string, unknown>) => {
  chain().updateAttributes('tableCell', attributes).updateAttributes('tableHeader', attributes).run();
};

const BORDER_TARGETS: BorderTarget[] = ['all', 'outside', 'inside', 'top', 'right', 'bottom', 'left'];

const fillOpen = ref(false);
const applyFill = (color: string | null) => {
  setCellAttributes({ backgroundColor: color });
  fillOpen.value = false;
};
const onFillPicked = (event: Event) => applyFill((event.target as HTMLInputElement).value);

const borderTarget = ref<BorderTarget>('all');
const borderWidth = ref(String(TABLE_BORDER_DEFAULT.width));
const borderStyle = ref<string>(TABLE_BORDER_DEFAULT.style);
const borderColor = ref<string>(TABLE_BORDER_DEFAULT.color);
const borderTransparent = ref(false);
const bordersOpen = ref(false);

const applyBorder = (remove: boolean) => {
  const color = borderTransparent.value ? TRANSPARENT : borderColor.value;
  chain().setTableBorders(borderTarget.value, remove ? 'none' : `${borderWidth.value}pt ${borderStyle.value} ${color}`).run();
  bordersOpen.value = false;
};

const rowHeight = ref('');
const columnWidth = ref('');
const tableWidth = ref('');
const sizeOpen = ref(false);

const readSizes = (open: boolean) => {
  if (!open) return;
  rowHeight.value = String(props.editor.getAttributes('tableRow').height ?? '').replace('pt', '');
  const width = props.editor.getAttributes('tableCell').colwidth?.[0] ?? props.editor.getAttributes('tableHeader').colwidth?.[0];
  columnWidth.value = width ? String(width) : '';
  tableWidth.value = String(props.editor.getAttributes('table').width ?? '').replace('%', '');
};

const positive = (value: string) => {
  const number = Number(value);
  return value.trim() !== '' && number > 0 ? number : null;
};

const applyRowHeight = () => {
  const height = positive(rowHeight.value);
  chain().updateAttributes('tableRow', { height: height === null ? null : `${height}pt` }).run();
};
const applyColumnWidth = () => {
  chain().setColumnWidth(positive(columnWidth.value)).run();
};
const applyTableWidth = () => {
  const width = positive(tableWidth.value);
  chain().updateAttributes('table', { width: width === null ? null : `${Math.min(100, width)}%` }).run();
};
const applyAlign = (align: TableAlign) => {
  chain().updateAttributes('table', { align: align === 'left' ? null : align }).run();
};

const ALIGN_ITEMS: Array<{ value: TableAlign; icon: typeof AlignLeft; key: string }> = [
  { value: 'left', icon: AlignLeft, key: 'alignLeft' },
  { value: 'center', icon: AlignCenter, key: 'alignCenter' },
  { value: 'right', icon: AlignRight, key: 'alignRight' },
];
</script>

<template>
  <div class="no-scrollbar flex items-center gap-1 overflow-x-auto border-b bg-white px-3 py-2 md:justify-center">
    <ToolbarButton v-for="item in structureItems()" :key="item.key" :label="label(item.key)" @click="item.run">
      <component :is="item.icon" class="w-4 h-4" />
    </ToolbarButton>
    <ToolbarButton :label="label('table.mergeCells')" :disabled="!editor.can().mergeCells()" @click="chain().mergeCells().run()"><TableCellsMerge class="w-4 h-4" /></ToolbarButton>
    <ToolbarButton :label="label('table.splitCells')" :disabled="!editor.can().splitCell()" @click="chain().splitCell().run()"><TableCellsSplit class="w-4 h-4" /></ToolbarButton>

    <div class="mx-1 h-6 w-px shrink-0 bg-slate-200" />

    <PopoverRoot v-model:open="fillOpen">
      <PopoverTrigger as-child>
        <Button type="button" size="icon" variant="ghost" class="shrink-0 text-slate-700" :title="label('table.cellColor')"><PaintBucket class="w-4 h-4" /></Button>
      </PopoverTrigger>
      <PopoverPortal>
        <PopoverContent :side-offset="4" class="z-50 w-60 space-y-2 rounded-md border bg-white p-3 shadow-lg">
          <div class="flex flex-wrap gap-2">
            <button v-for="color in TABLE_FILL_COLORS" :key="color" type="button" class="size-6 rounded-full border" :style="{ backgroundColor: color }" :title="color" @click="applyFill(color)" />
            <input type="color" class="h-6 w-8 cursor-pointer rounded border bg-transparent p-0" :title="label('table.customColor')" @change="onFillPicked" />
          </div>
          <Button type="button" size="sm" variant="outline" class="w-full" @click="applyFill(TRANSPARENT)">{{ label('table.transparent') }}</Button>
          <Button type="button" size="sm" variant="outline" class="w-full" @click="applyFill(null)">{{ label('table.restoreDefault') }}</Button>
        </PopoverContent>
      </PopoverPortal>
    </PopoverRoot>

    <PopoverRoot v-model:open="bordersOpen">
      <PopoverTrigger as-child>
        <Button type="button" size="icon" variant="ghost" class="shrink-0 text-slate-700" :title="label('table.borders')"><SquareDashed class="w-4 h-4" /></Button>
      </PopoverTrigger>
      <PopoverPortal>
        <PopoverContent :side-offset="4" class="z-50 w-72 space-y-3 rounded-md border bg-white p-3 shadow-lg">
          <div class="flex flex-wrap gap-1">
            <Button
              v-for="target in BORDER_TARGETS"
              :key="target"
              type="button"
              size="sm"
              :variant="borderTarget === target ? 'navy' : 'outline'"
              @click="borderTarget = target"
            >
              {{ label(`table.borderTargets.${target}`) }}
            </Button>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div class="space-y-1">
              <Label>{{ label('table.borderWidth') }}</Label>
              <Select v-model="borderWidth">
                <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem v-for="width in TABLE_BORDER_WIDTHS_PT" :key="width" :value="String(width)">{{ width }} pt</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div class="space-y-1">
              <Label>{{ label('table.borderStyle') }}</Label>
              <Select v-model="borderStyle">
                <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem v-for="style in TABLE_BORDER_STYLES" :key="style" :value="style">{{ label(`table.borderStyles.${style}`) }}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div class="space-y-1">
            <Label>{{ label('table.borderColor') }}</Label>
            <div class="flex flex-wrap items-center gap-2">
              <button
                v-for="color in TABLE_LINE_COLORS"
                :key="color"
                type="button"
                class="size-6 rounded-full border"
                :class="!borderTransparent && borderColor === color ? 'ring-2 ring-teal-600' : ''"
                :style="{ backgroundColor: color }"
                :title="color"
                @click="borderColor = color; borderTransparent = false"
              />
              <input v-model="borderColor" type="color" class="h-6 w-8 cursor-pointer rounded border bg-transparent p-0" :title="label('table.customColor')" @input="borderTransparent = false" />
            </div>
            <label class="flex items-center gap-2 text-sm text-slate-700">
              <input v-model="borderTransparent" type="checkbox" class="size-4 accent-teal-600" />
              {{ label('table.borderTransparent') }}
            </label>
          </div>
          <div class="flex justify-end gap-2">
            <Button type="button" size="sm" variant="outline" @click="applyBorder(true)">{{ label('table.borderRemove') }}</Button>
            <Button type="button" size="sm" variant="navy" @click="applyBorder(false)">{{ label('table.borderApply') }}</Button>
          </div>
        </PopoverContent>
      </PopoverPortal>
    </PopoverRoot>

    <PopoverRoot v-model:open="sizeOpen" @update:open="readSizes">
      <PopoverTrigger as-child>
        <Button type="button" size="icon" variant="ghost" class="shrink-0 text-slate-700" :title="label('table.size')"><Ruler class="w-4 h-4" /></Button>
      </PopoverTrigger>
      <PopoverPortal>
        <PopoverContent :side-offset="4" class="z-50 w-72 space-y-3 rounded-md border bg-white p-3 shadow-lg">
          <div class="space-y-1">
            <Label>{{ label('table.rowHeight') }}</Label>
            <Input v-model="rowHeight" type="number" min="1" :placeholder="String(TABLE_ROW_HEIGHT_DEFAULT_PT)" @keydown.enter.prevent="applyRowHeight" @blur="applyRowHeight" />
          </div>
          <div class="space-y-1">
            <Label>{{ label('table.columnWidth') }}</Label>
            <Input v-model="columnWidth" type="number" min="1" :placeholder="String(TABLE_COLUMN_WIDTH_DEFAULT_PX)" @keydown.enter.prevent="applyColumnWidth" @blur="applyColumnWidth" />
          </div>
          <div class="space-y-1">
            <Label>{{ label('table.tableWidth') }}</Label>
            <Input v-model="tableWidth" type="number" min="1" max="100" :placeholder="String(TABLE_WIDTH_DEFAULT_PERCENT)" @keydown.enter.prevent="applyTableWidth" @blur="applyTableWidth" />
          </div>
          <div class="space-y-1">
            <Label>{{ label('table.tableAlign') }}</Label>
            <div class="flex gap-1">
              <Button v-for="item in ALIGN_ITEMS" :key="item.value" type="button" size="icon" variant="outline" :title="label(item.key)" @click="applyAlign(item.value)">
                <component :is="item.icon" class="w-4 h-4" />
              </Button>
            </div>
            <p class="text-xs text-slate-500">{{ label('table.tableAlignHint') }}</p>
          </div>
          <p class="text-xs text-slate-500">{{ label('table.sizeHint') }}</p>
        </PopoverContent>
      </PopoverPortal>
    </PopoverRoot>

    <div class="mx-1 h-6 w-px shrink-0 bg-slate-200" />

    <Button type="button" size="sm" variant="destructive" class="shrink-0" @click="chain().deleteTable().run()">{{ label('deleteTable') }}</Button>
  </div>
</template>

<style scoped>
.no-scrollbar { scrollbar-width: none; }
.no-scrollbar::-webkit-scrollbar { display: none; }
</style>
