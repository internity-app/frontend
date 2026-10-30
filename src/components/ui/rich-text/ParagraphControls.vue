<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import type { Editor } from '@tiptap/vue-3';
import { PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger } from 'reka-ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AlignVerticalSpaceBetween, Check, ListIndentDecrease, ListIndentIncrease, ListTree } from 'lucide-vue-next';
import ToolbarButton from './ToolbarButton.vue';
import {
  BULLET_LIST_STYLES, INDENT_STEP_PT, LINE_HEIGHT_DEFAULT, LINE_HEIGHTS, ORDERED_LIST_STYLES, PARAGRAPH_SPACING_PT,
} from '@/lib/documentStyles';

const props = defineProps<{ editor: Editor }>();

const { t } = useI18n();

const blockAttributes = computed(() => props.editor.getAttributes(props.editor.isActive('heading') ? 'heading' : 'paragraph'));

const lineHeight = computed(() => (blockAttributes.value.lineHeight ? Number(blockAttributes.value.lineHeight) : null));
const hasSpaceBefore = computed(() => parseFloat(blockAttributes.value.spaceBefore ?? '0') > 0);
const hasSpaceAfter = computed(() => parseFloat(blockAttributes.value.spaceAfter ?? '0') > 0);

const spacingOpen = ref(false);
const customHeight = ref('');

const setLineHeight = (value: number | null) => {
  props.editor.chain().focus().setBlockStyle({ lineHeight: value === null ? null : String(value) }).run();
};

const commitCustomHeight = () => {
  const value = Number(customHeight.value);
  if (!Number.isNaN(value) && value >= 0.5 && value <= 5) setLineHeight(value);
  customHeight.value = '';
};

const toggleSpace = (side: 'spaceBefore' | 'spaceAfter', enabled: boolean) => {
  props.editor.chain().focus().setBlockStyle({ [side]: enabled ? '0pt' : `${PARAGRAPH_SPACING_PT * 2}pt` }).run();
};

const indent = computed(() => blockAttributes.value.indent ?? 0);

const listKind = computed(() => {
  if (props.editor.isActive('orderedList')) return 'orderedList';
  return props.editor.isActive('bulletList') ? 'bulletList' : null;
});
const listStyles = computed(() => (listKind.value === 'bulletList' ? BULLET_LIST_STYLES : ORDERED_LIST_STYLES));
const currentListStyle = computed(() => props.editor.getAttributes(listKind.value ?? 'orderedList').listStyleType ?? null);
const listOpen = ref(false);

const applyListStyle = (style: string) => {
  props.editor.chain().focus().setListStyle(style).run();
  listOpen.value = false;
};

/** Kotak pratinjau penanda tiap gaya, seperti pemilih daftar di Word. */
const SAMPLE_ITEMS = ['1', '2', '3'];
</script>

<template>
  <div class="flex shrink-0 items-center gap-1">
    <PopoverRoot v-model:open="spacingOpen">
      <PopoverTrigger as-child>
        <Button type="button" size="icon" variant="ghost" class="shrink-0 text-slate-700" :title="t('schoolDocuments.templates.editor.lineSpacing')"><AlignVerticalSpaceBetween class="w-4 h-4" /></Button>
      </PopoverTrigger>
      <PopoverPortal>
        <PopoverContent :side-offset="4" class="z-50 w-64 space-y-1 rounded-md border bg-white p-2 shadow-lg">
          <button
            type="button"
            class="flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-sm hover:bg-slate-100"
            :class="lineHeight === null ? 'bg-teal-50 text-teal-800' : 'text-slate-700'"
            @click="setLineHeight(null)"
          >
            {{ t('schoolDocuments.templates.editor.lineSpacingDefault', { value: LINE_HEIGHT_DEFAULT }) }}
            <Check v-if="lineHeight === null" class="w-4 h-4" />
          </button>
          <button
            v-for="value in LINE_HEIGHTS"
            :key="value"
            type="button"
            class="flex w-full items-center justify-between rounded px-2 py-1.5 text-left text-sm hover:bg-slate-100"
            :class="lineHeight === value ? 'bg-teal-50 text-teal-800' : 'text-slate-700'"
            @click="setLineHeight(value)"
          >
            {{ value }}
            <Check v-if="lineHeight === value" class="w-4 h-4" />
          </button>
          <Input
            v-model="customHeight"
            type="number"
            step="0.05"
            min="0.5"
            max="5"
            :placeholder="t('schoolDocuments.templates.editor.lineSpacingCustom')"
            @keydown.enter.prevent="commitCustomHeight"
            @blur="commitCustomHeight"
          />
          <div class="border-t pt-1">
            <button type="button" class="block w-full rounded px-2 py-1.5 text-left text-sm text-slate-700 hover:bg-slate-100" @click="toggleSpace('spaceBefore', hasSpaceBefore)">
              {{ hasSpaceBefore ? t('schoolDocuments.templates.editor.spaceBeforeRemove') : t('schoolDocuments.templates.editor.spaceBeforeAdd') }}
            </button>
            <button type="button" class="block w-full rounded px-2 py-1.5 text-left text-sm text-slate-700 hover:bg-slate-100" @click="toggleSpace('spaceAfter', hasSpaceAfter)">
              {{ hasSpaceAfter ? t('schoolDocuments.templates.editor.spaceAfterRemove') : t('schoolDocuments.templates.editor.spaceAfterAdd') }}
            </button>
          </div>
        </PopoverContent>
      </PopoverPortal>
    </PopoverRoot>

    <ToolbarButton :label="t('schoolDocuments.templates.editor.indentDecrease')" shortcut="Shift-Tab" :disabled="indent <= 0" @click="editor.chain().focus().changeIndent(-INDENT_STEP_PT).run()">
      <ListIndentDecrease class="w-4 h-4" />
    </ToolbarButton>
    <ToolbarButton :label="t('schoolDocuments.templates.editor.indentIncrease')" shortcut="Tab" @click="editor.chain().focus().changeIndent(INDENT_STEP_PT).run()">
      <ListIndentIncrease class="w-4 h-4" />
    </ToolbarButton>

    <PopoverRoot v-model:open="listOpen">
      <PopoverTrigger as-child>
        <Button type="button" size="icon" variant="ghost" class="shrink-0 text-slate-700" :disabled="!listKind" :title="t('schoolDocuments.templates.editor.listStyle')"><ListTree class="w-4 h-4" /></Button>
      </PopoverTrigger>
      <PopoverPortal>
        <PopoverContent :side-offset="4" class="z-50 grid w-72 grid-cols-3 gap-2 rounded-md border bg-white p-2 shadow-lg">
          <button
            v-for="style in listStyles"
            :key="style"
            type="button"
            class="rounded border p-2 text-left text-xs hover:border-teal-600"
            :class="currentListStyle === style ? 'border-teal-600 bg-teal-50' : 'border-slate-200'"
            :title="t(`schoolDocuments.templates.editor.listStyles.${style}`)"
            @click="applyListStyle(style)"
          >
            <ul :style="{ listStyleType: style }" class="pl-5">
              <li v-for="item in SAMPLE_ITEMS" :key="item"><span class="block h-1 rounded bg-slate-300" /></li>
            </ul>
            <span class="mt-1 block truncate text-slate-600">{{ t(`schoolDocuments.templates.editor.listStyles.${style}`) }}</span>
          </button>
        </PopoverContent>
      </PopoverPortal>
    </PopoverRoot>
  </div>
</template>
