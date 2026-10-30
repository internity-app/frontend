<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import type { Editor } from '@tiptap/vue-3';
import { PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger } from 'reka-ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ChevronDown, Minus, Plus } from 'lucide-vue-next';
import {
  FONT_FAMILIES, FONT_FAMILY_GROUPS, FONT_SIZE_DEFAULT_PT, FONT_SIZE_MAX_PT, FONT_SIZE_MIN_PT, FONT_SIZES_PT,
} from '@/lib/documentStyles';
import type { FontFamilyOption } from '@/lib/documentStyles';

const props = defineProps<{ editor: Editor }>();

const { t } = useI18n();

const familyOpen = ref(false);
const sizeOpen = ref(false);
const search = ref('');

const familyLabel = (option: FontFamilyOption) => t(`schoolDocuments.templates.editor.fonts.${option.key}`);

const currentFamily = computed(() => {
  const value = props.editor.getAttributes('textStyle').fontFamily as string | undefined;
  return FONT_FAMILIES.find((option) => option.value === value) ?? null;
});

const familyButtonLabel = computed(() => {
  const value = props.editor.getAttributes('textStyle').fontFamily as string | undefined;
  if (!value) return t('schoolDocuments.templates.editor.fonts.default');
  return currentFamily.value ? familyLabel(currentFamily.value) : value.split(',')[0];
});

const visibleGroups = computed(() => {
  const keyword = search.value.trim().toLowerCase();
  return FONT_FAMILY_GROUPS
    .map((group) => ({
      group,
      options: FONT_FAMILIES.filter((option) => option.group === group && familyLabel(option).toLowerCase().includes(keyword)),
    }))
    .filter(({ options }) => options.length > 0);
});

const applyFamily = (option: FontFamilyOption) => {
  const chain = props.editor.chain().focus();
  if (option.value) chain.setFontFamily(option.value).run();
  else chain.unsetFontFamily().run();
  familyOpen.value = false;
  search.value = '';
};

const PX_TO_PT = 0.75;

/** Ukuran huruf pada seleksi dalam pt; kosong bila tidak ada ukuran khusus. */
const currentSize = computed<number | null>(() => {
  const value = props.editor.getAttributes('textStyle').fontSize as string | undefined;
  if (!value) return null;
  const number = parseFloat(value);
  if (Number.isNaN(number)) return null;
  return Math.round(value.endsWith('px') ? number * PX_TO_PT : number);
});

const sizeText = ref('');
watch(currentSize, (size) => {
  sizeText.value = size === null ? '' : String(size);
}, { immediate: true });

const applySize = (size: number | null) => {
  const chain = props.editor.chain().focus();
  if (size === null || Number.isNaN(size)) chain.unsetFontSize().run();
  else chain.setFontSize(`${Math.min(FONT_SIZE_MAX_PT, Math.max(FONT_SIZE_MIN_PT, Math.round(size)))}pt`).run();
};

const commitSizeText = () => {
  const text = sizeText.value.trim();
  if (text === '') applySize(null);
  else applySize(Number(text));
};

const stepSize = (direction: 1 | -1) => {
  const base = currentSize.value ?? FONT_SIZE_DEFAULT_PT;
  const next = direction > 0
    ? FONT_SIZES_PT.find((size) => size > base)
    : [...FONT_SIZES_PT].reverse().find((size) => size < base);
  applySize(next ?? base);
};

const pickSize = (size: number | null) => {
  applySize(size);
  sizeOpen.value = false;
};
</script>

<template>
  <div class="flex shrink-0 items-center gap-1">
    <PopoverRoot v-model:open="familyOpen">
      <PopoverTrigger as-child>
        <Button type="button" variant="ghost" class="shrink-0 gap-1 px-2 text-slate-700" :title="t('schoolDocuments.templates.editor.fontFamily')">
          <span class="max-w-28 truncate text-sm">{{ familyButtonLabel }}</span>
          <ChevronDown class="w-3 h-3" />
        </Button>
      </PopoverTrigger>
      <PopoverPortal>
        <PopoverContent :side-offset="4" class="z-50 w-64 space-y-2 rounded-md border bg-white p-2 shadow-lg">
          <Input v-model="search" :placeholder="t('schoolDocuments.templates.editor.fontSearch')" />
          <div class="max-h-64 space-y-2 overflow-y-auto">
            <div v-for="entry in visibleGroups" :key="entry.group">
              <p class="px-2 py-1 text-xs font-semibold text-slate-500">{{ t(`schoolDocuments.templates.editor.fontGroups.${entry.group}`) }}</p>
              <button
                v-for="option in entry.options"
                :key="option.key"
                type="button"
                class="block w-full rounded px-2 py-1.5 text-left text-sm hover:bg-slate-100"
                :class="currentFamily?.key === option.key || (!currentFamily && option.value === null) ? 'bg-teal-50 text-teal-800' : 'text-slate-700'"
                :style="{ fontFamily: option.value ?? undefined }"
                @click="applyFamily(option)"
              >
                {{ familyLabel(option) }}
              </button>
            </div>
            <p v-if="visibleGroups.length === 0" class="px-2 py-3 text-sm text-slate-500">{{ t('schoolDocuments.templates.editor.fontEmpty') }}</p>
          </div>
        </PopoverContent>
      </PopoverPortal>
    </PopoverRoot>

    <Button type="button" size="icon" variant="ghost" class="shrink-0 text-slate-700" :title="t('schoolDocuments.templates.editor.fontSizeDecrease')" @click="stepSize(-1)"><Minus class="w-4 h-4" /></Button>
    <Input
      v-model="sizeText"
      type="number"
      inputmode="numeric"
      :min="FONT_SIZE_MIN_PT"
      :max="FONT_SIZE_MAX_PT"
      class="w-16 shrink-0 px-2 text-center"
      :placeholder="String(FONT_SIZE_DEFAULT_PT)"
      :aria-label="t('schoolDocuments.templates.editor.fontSize')"
      @keydown.enter.prevent="commitSizeText"
      @blur="commitSizeText"
    />
    <Button type="button" size="icon" variant="ghost" class="shrink-0 text-slate-700" :title="t('schoolDocuments.templates.editor.fontSizeIncrease')" @click="stepSize(1)"><Plus class="w-4 h-4" /></Button>

    <PopoverRoot v-model:open="sizeOpen">
      <PopoverTrigger as-child>
        <Button type="button" size="icon" variant="ghost" class="shrink-0 text-slate-700" :title="t('schoolDocuments.templates.editor.fontSize')"><ChevronDown class="w-3 h-3" /></Button>
      </PopoverTrigger>
      <PopoverPortal>
        <PopoverContent :side-offset="4" class="z-50 max-h-64 w-28 overflow-y-auto rounded-md border bg-white p-1 shadow-lg">
          <button type="button" class="block w-full rounded px-2 py-1.5 text-left text-sm text-slate-700 hover:bg-slate-100" @click="pickSize(null)">{{ t('schoolDocuments.templates.editor.fontSizeDefault') }}</button>
          <button
            v-for="size in FONT_SIZES_PT"
            :key="size"
            type="button"
            class="block w-full rounded px-2 py-1.5 text-left text-sm hover:bg-slate-100"
            :class="currentSize === size ? 'bg-teal-50 text-teal-800' : 'text-slate-700'"
            @click="pickSize(size)"
          >
            {{ size }}
          </button>
        </PopoverContent>
      </PopoverPortal>
    </PopoverRoot>
  </div>
</template>
