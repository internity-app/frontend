<template>
  <div :class="$slots.aside ? 'grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-start' : 'space-y-6'">
    <div :class="['space-y-6', $slots.aside ? 'lg:col-span-2' : '']">
      <slot />
    </div>
    <aside v-if="$slots.aside" class="space-y-6">
      <slot name="aside" />
    </aside>
  </div>
</template>
