<script setup lang="ts">
import type { HTMLAttributes } from 'vue';
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Check, ChevronDown, Loader2, X } from '@lucide/vue';
import {
  ComboboxAnchor,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  ComboboxPortal,
  ComboboxRoot,
  ComboboxTrigger,
  ComboboxViewport
} from 'reka-ui';
import { cn } from '@/lib/utils';

export interface AsyncSelectOption {
  value: string | number;
  label: string | null;
  /** Keterangan di bawah label pada daftar pilihan, satu baris per item (misalnya NIS, kelas, jurusan). */
  details?: Array<{ label: string; value: string }>;
}

/**
 * Select dengan pencarian ke server. Komponen ini tidak memanggil API sendiri: induk memegang query-nya
 * dan mengisi `options` dari hasil pencarian `v-model:search` (sudah di-debounce).
 * `selectedLabel` dipakai untuk menampilkan nilai awal (mode edit) yang belum ada di `options`.
 */
const props = withDefaults(defineProps<{
  options: AsyncSelectOption[];
  selectedLabel?: string | null;
  placeholder?: string;
  loading?: boolean;
  disabled?: boolean;
  clearable?: boolean;
  class?: HTMLAttributes['class'];
}>(), {
  selectedLabel: '',
  placeholder: '',
  loading: false,
  disabled: false,
  clearable: false,
  class: undefined
});

const model = defineModel<string | number | null>({ default: null });
const search = defineModel<string>('search', { default: '' });

const { t } = useI18n();

const labelCache = ref(props.selectedLabel ?? '');

let searchTimer: ReturnType<typeof setTimeout> | undefined;

/**
 * Pencarian hanya mengikuti ketikan pengguna. Teks input yang berubah karena memilih opsi (nama pilihan) tidak boleh
 * menjadi kata kunci, kalau tidak daftar tinggal berisi pilihan itu, termasuk di select lain yang memakai `search` yang sama.
 */
const onInput = (event: Event) => {
  clearTimeout(searchTimer);
  const value = (event.target as HTMLInputElement).value;
  searchTimer = setTimeout(() => {
    search.value = value;
  }, 400);
};

const resetSearch = () => {
  clearTimeout(searchTimer);
  if (search.value !== '') search.value = '';
};

const onOpenChange = (open: boolean) => {
  if (!open) resetSearch();
};

onBeforeUnmount(() => clearTimeout(searchTimer));

watch(() => props.selectedLabel, (value) => {
  if (value) labelCache.value = value;
});

const displayValue = (value: unknown): string => {
  if (value === null || value === undefined || value === '') return '';
  const option = props.options.find((item) => item.value === value);
  return option ? (option.label ?? '') : labelCache.value;
};

const onSelect = (value: unknown) => {
  const picked = props.options.find((option) => option.value === value);
  labelCache.value = picked?.label ?? '';
  model.value = picked ? picked.value : null;
  resetSearch();
};

const clear = () => {
  labelCache.value = '';
  model.value = null;
  resetSearch();
};

const showClear = computed(() => props.clearable && !props.disabled && model.value !== null && model.value !== '');
</script>

<template>
  <ComboboxRoot
    :model-value="model ?? undefined"
    :disabled="disabled"
    ignore-filter
    open-on-click
    @update:model-value="onSelect"
    @update:open="onOpenChange"
  >
    <ComboboxAnchor
      :class="cn(
        'border-input focus-within:border-ring focus-within:ring-ring/50 dark:bg-input/30 flex h-9 w-full items-center gap-1 rounded-md border bg-transparent px-3 text-sm shadow-xs transition-[color,box-shadow] focus-within:ring-3',
        disabled && 'cursor-not-allowed opacity-50',
        props.class
      )"
    >
      <ComboboxInput
        :display-value="displayValue"
        @input="onInput"
        :placeholder="placeholder || t('ui.asyncSelect.searchPlaceholder')"
        class="placeholder:text-muted-foreground min-w-0 flex-1 bg-transparent py-2 outline-none"
      />
      <Loader2 v-if="loading" class="text-muted-foreground size-4 shrink-0 animate-spin" />
      <button
        v-if="showClear"
        type="button"
        class="text-muted-foreground hover:text-foreground shrink-0"
        :aria-label="t('ui.asyncSelect.clear')"
        @click="clear"
      >
        <X class="size-4" />
      </button>
      <ComboboxTrigger class="shrink-0" :disabled="disabled">
        <ChevronDown class="size-4 opacity-50" />
      </ComboboxTrigger>
    </ComboboxAnchor>

    <ComboboxPortal>
      <ComboboxContent
        position="popper"
        class="bg-popover text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 relative z-50 max-h-72 w-(--reka-combobox-trigger-width) overflow-y-auto rounded-md border shadow-md data-[side=bottom]:translate-y-1"
      >
        <ComboboxViewport class="p-1">
          <ComboboxEmpty class="text-muted-foreground px-2 py-1.5 text-sm">
            {{ loading ? t('ui.asyncSelect.loading') : t('ui.asyncSelect.empty') }}
          </ComboboxEmpty>
          <ComboboxItem
            v-for="option in options"
            :key="option.value"
            :value="option.value"
            class="data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground relative flex w-full cursor-default items-center rounded-sm py-1.5 pr-8 pl-2 text-sm outline-hidden select-none"
          >
            <span v-if="!option.details?.length" class="truncate">{{ option.label }}</span>
            <span v-else class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-medium">{{ option.label }}</span>
              <span v-for="detail in option.details" :key="detail.label" class="flex min-w-0 gap-1.5 text-xs">
                <span class="shrink-0 text-slate-400">{{ detail.label }}</span>
                <span class="truncate text-slate-600">{{ detail.value }}</span>
              </span>
            </span>
            <span class="absolute right-2 flex size-3.5 items-center justify-center">
              <ComboboxItemIndicator>
                <Check class="size-4" />
              </ComboboxItemIndicator>
            </span>
          </ComboboxItem>
        </ComboboxViewport>
      </ComboboxContent>
    </ComboboxPortal>
  </ComboboxRoot>
</template>
