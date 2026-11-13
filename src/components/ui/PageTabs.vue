<script setup lang="ts" generic="T extends string">
import { nextTick, onMounted, ref, watch, type Component, type ComponentPublicInstance } from 'vue';
import { useResizeObserver } from '@vueuse/core';
import { Button } from '@/components/ui/button';

/**
 * Tab halaman. Gaya `pill` memakai `Button` biasa dengan latar aktif yang bergeser; gaya garis bawah
 * memakai `<button>` langsung karena garis bawah tidak ada di variant `Button`.
 */
const props = withDefaults(defineProps<{
  tabs: Array<{ key: T; label: string; icon?: Component }>;
  variant?: 'underline' | 'pill';
  /** Gaya `pill` memenuhi lebar induk dan tiap tab dibagi rata. */
  full?: boolean;
}>(), {
  variant: 'underline',
  full: false,
});

const model = defineModel<T>({ required: true });

const container = ref<HTMLElement | null>(null);
const buttonEls = new Map<string, HTMLElement>();
const indicator = ref<{ width: string; height: string; transform: string } | null>(null);

const setButtonRef = (key: T, el: Element | ComponentPublicInstance | null) => {
  const node = el && '$el' in el ? (el.$el as HTMLElement) : (el as HTMLElement | null);
  if (node) buttonEls.set(key, node);
  else buttonEls.delete(key);
};

/** Posisi diukur dari tombol aktif, jadi tetap pas saat lebar label berubah karena ganti bahasa. */
const updateIndicator = () => {
  const el = buttonEls.get(model.value);
  if (!el) return;
  indicator.value = {
    width: `${el.offsetWidth}px`,
    height: `${el.offsetHeight}px`,
    transform: `translate(${el.offsetLeft}px, ${el.offsetTop}px)`,
  };
};

onMounted(() => nextTick(updateIndicator));
watch([model, () => props.tabs], () => nextTick(updateIndicator));
useResizeObserver(container, updateIndicator);
</script>

<template>
  <div
    v-if="variant === 'pill'"
    ref="container"
    :class="[
      'relative flex w-full flex-col gap-1 rounded-xl bg-slate-100 p-1 md:flex-row md:items-center',
      full ? '' : 'md:inline-flex md:w-auto',
    ]"
  >
    <span
      v-if="indicator"
      aria-hidden="true"
      class="pointer-events-none absolute left-0 top-0 rounded-lg bg-white shadow-sm transition-all duration-300 ease-out motion-reduce:transition-none"
      :style="indicator"
    />
    <Button
      v-for="tab in tabs"
      :key="tab.key"
      :ref="(el) => setButtonRef(tab.key, el)"
      type="button"
      variant="ghost"
      :aria-pressed="model === tab.key"
      :class="[
        'relative z-10 duration-300 hover:bg-transparent',
        full ? 'md:flex-1' : '',
        model === tab.key ? 'font-semibold text-navy-internity hover:text-navy-internity' : 'text-slate-500 hover:text-navy-internity',
      ]"
      @click="model = tab.key"
    >
      <component :is="tab.icon" v-if="tab.icon" :class="model === tab.key ? 'text-teal-internity' : ''" />
      {{ tab.label }}
    </Button>
  </div>

  <div v-else class="flex flex-wrap items-center gap-2 border-b border-slate-200">
    <button
      v-for="tab in tabs"
      :key="tab.key"
      type="button"
      :class="[
        'px-4 py-2 text-sm font-bold border-b-2 transition-colors',
        model === tab.key ? 'border-teal-internity text-teal-internity' : 'border-transparent text-slate-500 hover:text-slate-700',
      ]"
      @click="model = tab.key"
    >
      {{ tab.label }}
    </button>
  </div>
</template>
