<script setup lang="ts">
import type { HTMLAttributes } from 'vue';
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Check, ChevronDown, Loader2, Search, X } from '@lucide/vue';
import { PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger } from 'reka-ui';
import { cn } from '@/lib/utils';

export interface AsyncSelectOption {
  value: string | number;
  label: string | null;
}

const props = withDefaults(defineProps<{
  options: AsyncSelectOption[];
  selectedLabel?: string | null;
  placeholder?: string;
  loading?: boolean;
  disabled?: boolean;
  clearable?: boolean;
  multiple?: boolean;
  class?: HTMLAttributes['class'];
}>(), {
  selectedLabel: '',
  placeholder: '',
  loading: false,
  disabled: false,
  clearable: false,
  multiple: false,
  class: undefined,
});

const emit = defineEmits<{ open: [] }>();

const model = defineModel<string | number | null>({ default: null });
const selectedValues = defineModel<Array<string | number>>('selectedValues', { default: () => [] });
const search = defineModel<string>('search', { default: '' });

const { t } = useI18n();

const open = ref(false);
const localSearch = ref(search.value);
const labelCache = ref(props.selectedLabel ?? '');
const highlightedIndex = ref(-1);
const searchInputRef = ref<HTMLInputElement | null>(null);

let searchTimer: ReturnType<typeof setTimeout> | undefined;

const resetSearch = () => {
  clearTimeout(searchTimer);
  localSearch.value = '';
  if (search.value !== '') search.value = '';
};

const onSearchInput = () => {
  clearTimeout(searchTimer);
  const next = localSearch.value;
  searchTimer = setTimeout(() => {
    search.value = next;
  }, 400);
};

watch(open, (isOpen) => {
  if (isOpen) {
    emit('open');
    highlightedIndex.value = -1;
    nextTick(() => searchInputRef.value?.focus());
  } else {
    resetSearch();
  }
});

watch(() => props.selectedLabel, (value) => {
  if (value) labelCache.value = value;
});

watch(() => props.options, () => {
  highlightedIndex.value = -1;
});

onBeforeUnmount(() => clearTimeout(searchTimer));

const hasSingleValue = computed(() => model.value !== null && model.value !== undefined && model.value !== '');
const selectedCount = computed(() => (props.multiple ? selectedValues.value.length : (hasSingleValue.value ? 1 : 0)));

const displayText = computed(() => {
  if (props.multiple) {
    return selectedValues.value.length > 0
      ? t('ui.asyncSelect.selectedCount', { count: selectedValues.value.length })
      : '';
  }
  if (!hasSingleValue.value) return '';
  const option = props.options.find((item) => item.value === model.value);
  return option ? (option.label ?? '') : labelCache.value;
});

const isSelected = (value: string | number): boolean =>
  props.multiple ? selectedValues.value.includes(value) : model.value === value;

const selectOption = (option: AsyncSelectOption) => {
  if (props.multiple) {
    const exists = selectedValues.value.includes(option.value);
    selectedValues.value = exists
      ? selectedValues.value.filter((v) => v !== option.value)
      : [...selectedValues.value, option.value];
    return;
  }
  labelCache.value = option.label ?? '';
  model.value = option.value;
  open.value = false;
};

const clear = () => {
  if (props.multiple) {
    selectedValues.value = [];
  } else {
    labelCache.value = '';
    model.value = null;
  }
  resetSearch();
};

const showClearTrigger = computed(() => props.clearable && !props.disabled && selectedCount.value > 0);
const showFooter = computed(() => props.multiple || props.clearable);

const moveHighlight = (delta: number) => {
  const count = props.options.length;
  if (count === 0) return;
  if (highlightedIndex.value < 0) {
    highlightedIndex.value = delta > 0 ? 0 : count - 1;
    return;
  }
  highlightedIndex.value = (highlightedIndex.value + delta + count) % count;
};

const selectHighlighted = () => {
  const option = props.options[highlightedIndex.value];
  if (option) selectOption(option);
};
</script>

<template>
  <PopoverRoot v-model:open="open">
    <PopoverTrigger
      :disabled="disabled"
      data-slot="select-trigger"
      :class="cn(
        'border-input focus-visible:border-ring focus-visible:ring-ring/50 dark:bg-input/30 dark:hover:bg-input/50 flex h-9 w-full items-center justify-between gap-2 rounded-lg border bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50',
        props.class,
      )"
    >
      <span :class="cn('min-w-0 flex-1 truncate text-left', !displayText && 'text-muted-foreground')">
        {{ displayText || placeholder || t('ui.asyncSelect.searchPlaceholder') }}
      </span>
      <span class="flex shrink-0 items-center gap-1.5">
        <Loader2 v-if="loading && !open" class="text-muted-foreground size-4 animate-spin" />
        <span
          v-if="showClearTrigger"
          role="button"
          tabindex="-1"
          class="text-muted-foreground hover:text-foreground cursor-pointer rounded-xs p-0.5 transition-colors"
          :aria-label="t('ui.asyncSelect.clear')"
          @click.stop.prevent="clear"
          @keydown.enter.stop.prevent="clear"
        >
          <X class="size-3.5" />
        </span>
        <ChevronDown class="text-muted-foreground size-4 opacity-50" />
      </span>
    </PopoverTrigger>

    <PopoverPortal>
      <PopoverContent
        data-slot="select-content"
        align="start"
        :side-offset="4"
        class="bg-popover text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 relative z-50 w-(--reka-popover-trigger-width) overflow-hidden rounded-lg border shadow-md"
      >
        <div class="border-b border-border p-2">
          <div class="relative flex items-center">
            <Search class="text-muted-foreground pointer-events-none absolute left-2.5 size-4" />
            <input
              ref="searchInputRef"
              v-model="localSearch"
              type="text"
              :placeholder="t('ui.asyncSelect.searchPlaceholder')"
              class="border-input bg-background placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 h-8 w-full rounded-md border pl-8 pr-8 text-sm outline-none focus-visible:ring-2"
              @input="onSearchInput"
              @keydown.down.prevent="moveHighlight(1)"
              @keydown.up.prevent="moveHighlight(-1)"
              @keydown.enter.prevent="selectHighlighted"
              @keydown.esc.prevent="open = false"
            />
            <Loader2 v-if="loading" class="text-muted-foreground pointer-events-none absolute right-2.5 size-4 animate-spin" />
          </div>
        </div>

        <div class="max-h-60 overflow-y-auto p-1">
          <div v-if="options.length === 0" class="text-muted-foreground px-2 py-6 text-center text-sm">
            {{ loading ? t('ui.asyncSelect.loading') : t('ui.asyncSelect.empty') }}
          </div>
          <button
            v-for="(option, index) in options"
            :key="option.value"
            type="button"
            :class="cn(
              'relative flex w-full cursor-default items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-left text-sm outline-hidden select-none transition-colors',
              index === highlightedIndex ? 'bg-accent text-accent-foreground' : 'hover:bg-accent hover:text-accent-foreground',
            )"
            @mouseenter="highlightedIndex = index"
            @click="selectOption(option)"
          >
            <span class="truncate">{{ option.label }}</span>
            <Check v-if="isSelected(option.value)" class="text-teal-internity size-4 shrink-0" />
          </button>
        </div>

        <div v-if="showFooter" class="border-t border-border flex items-center justify-between px-3 py-2 text-xs">
          <span class="text-muted-foreground">
            {{ t('ui.asyncSelect.selectedCount', { count: selectedCount }) }}
          </span>
          <button
            type="button"
            :disabled="selectedCount === 0"
            class="text-muted-foreground hover:text-foreground font-medium transition-colors disabled:pointer-events-none disabled:opacity-40"
            @click="clear"
          >
            {{ t('ui.asyncSelect.clearLabel') }}
          </button>
        </div>
      </PopoverContent>
    </PopoverPortal>
  </PopoverRoot>
</template>
