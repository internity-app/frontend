<script setup lang="ts">
/**
 * Latar halaman Auth: kanvas navy dengan cahaya teal yang bergerak pelan, pola titik, dan bintang dekoratif.
 * Dipasang sebagai anak pertama wadah `relative isolate`; seluruhnya dekoratif.
 */
const STAR_PATH = 'M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z';
</script>

<template>
  <div class="pointer-events-none absolute inset-0 -z-10 overflow-hidden bg-navy-internity" aria-hidden="true">
    <div class="absolute inset-0 bg-grid-dots opacity-40"></div>

    <div class="absolute -top-40 -left-40 h-160 w-160 rounded-full bg-teal-internity/40 blur-3xl animate-drift motion-reduce:animate-none"></div>
    <div class="absolute -bottom-48 -right-32 h-144 w-144 rounded-full bg-teal-dark-internity/60 blur-3xl animate-drift motion-reduce:animate-none"></div>
    <div class="absolute top-1/3 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-navy-dark-internity blur-3xl"></div>

    <div class="absolute inset-0 bg-linear-to-b from-transparent via-transparent to-navy-darker-internity/70"></div>

    <svg class="absolute top-16 right-1/4 h-8 w-8 text-teal-internity animate-float motion-reduce:animate-none" viewBox="0 0 24 24" fill="currentColor">
      <path :d="STAR_PATH" />
    </svg>
    <svg class="absolute bottom-24 left-16 h-6 w-6 text-white/70 animate-float motion-reduce:animate-none" viewBox="0 0 24 24" fill="currentColor">
      <path :d="STAR_PATH" />
    </svg>
    <svg class="absolute top-1/2 right-12 h-5 w-5 text-white/50 animate-float motion-reduce:animate-none" viewBox="0 0 24 24" fill="currentColor">
      <path :d="STAR_PATH" />
    </svg>
    <svg class="absolute top-24 left-1/4 h-4 w-4 text-teal-internity/80 animate-float motion-reduce:animate-none" viewBox="0 0 24 24" fill="currentColor">
      <path :d="STAR_PATH" />
    </svg>
  </div>
</template>
