<script setup lang="ts" generic="T extends string">
/**
 * Tab bergaya garis bawah untuk halaman. Satu-satunya tempat tab memakai tag `<button>` langsung,
 * karena gaya garis bawah tidak ada di variant `Button`; halaman cukup memakai komponen ini.
 */
defineProps<{
  tabs: Array<{ key: T; label: string }>;
}>();

const model = defineModel<T>({ required: true });
</script>

<template>
  <div class="flex flex-wrap items-center gap-2 border-b border-slate-200">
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
