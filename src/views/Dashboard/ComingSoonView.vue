<script setup lang="ts">
import { Wrench } from 'lucide-vue-next';
</script>

<template>
  <div class="flex flex-col items-center justify-center py-24 md:py-32 text-center px-4 animate-in fade-in zoom-in-95 duration-500">
    <div class="h-24 w-24 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mb-6">
      <Wrench :size="48" />
    </div>
    <h1 class="text-3xl font-black text-navy-internity mb-2">Segera Hadir</h1>
    <p class="text-slate-500 max-w-md">
      Halaman ini masih dalam tahap pengembangan. Kami sedang bekerja keras untuk membawa fitur ini secepatnya.
    </p>
    <button @click="$router.push('/dashboard')" class="mt-8 px-6 py-2.5 bg-teal-internity text-white font-bold rounded-lg hover:bg-teal-700 transition">
      Kembali ke Dashboard Utama
    </button>
  </div>
</template>
