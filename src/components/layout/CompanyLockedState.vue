<script setup lang="ts">
import { useRouter } from 'vue-router';
import { Lock } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';

const router = useRouter();
</script>

<template>
  <div class="flex flex-col items-center justify-center text-center gap-4 py-16 px-6 bg-white rounded-2xl border border-slate-200 shadow-sm">
    <div class="flex items-center justify-center w-16 h-16 rounded-full bg-slate-100 text-slate-500">
      <Lock class="w-8 h-8" />
    </div>
    <div class="space-y-1 max-w-md">
      <h2 class="text-lg font-bold text-navy-internity">Halaman Terkunci</h2>
      <p class="text-sm text-slate-500">
        Akun Anda belum terhubung dengan perusahaan mana pun, sehingga data perusahaan tidak dapat ditampilkan.
        Hubungi admin sekolah atau admin perusahaan Anda untuk menautkan akun ke perusahaan.
      </p>
    </div>
    <Button variant="outline" @click="router.push({ name: 'dashboard' })">Kembali ke Dashboard</Button>
  </div>
</template>
