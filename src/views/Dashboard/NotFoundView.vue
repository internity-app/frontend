<script setup lang="ts">
import { SearchX } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
</script>

<template>
  <div class="flex flex-col items-center justify-center py-24 md:py-32 text-center px-4 animate-in fade-in zoom-in-95 duration-500">
    <div class="h-24 w-24 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center mb-6">
      <SearchX :size="48" />
    </div>
    <h1 class="text-3xl font-black text-navy-internity mb-2">Halaman Tidak Ditemukan</h1>
    <p class="text-slate-500 max-w-md">
      Alamat yang Anda buka tidak tersedia atau sudah dipindahkan. Periksa kembali tautan atau kembali ke dashboard.
    </p>
    <Button variant="navy" class="mt-8" @click="$router.push({ name: 'dashboard' })">
      Kembali ke Dashboard Utama
    </Button>
  </div>
</template>
