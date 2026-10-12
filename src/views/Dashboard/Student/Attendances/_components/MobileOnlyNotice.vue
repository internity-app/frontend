<script setup lang="ts">
import { Smartphone } from 'lucide-vue-next';
</script>

<template>
  <div class="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
    <div class="flex h-16 w-16 items-center justify-center rounded-full bg-red-50 text-red-600">
      <Smartphone class="w-8 h-8" />
    </div>
    <h2 class="text-xl font-bold text-navy-internity">Khusus Perangkat Seluler</h2>
    <p class="max-w-md text-sm text-slate-500">
      Demi keamanan dan akurasi, absensi wajah hanya dapat dilakukan dari HP atau tablet yang memiliki kamera depan,
      GPS, dan sensor gerak. Silakan buka halaman ini dari perangkat seluler Anda.
    </p>
  </div>
</template>
