<script setup lang="ts">
import { ShieldCheck, Activity, Users, Settings } from 'lucide-vue-next';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import type { DashboardResponseData } from '@/types/Dashboard/Dashboard';

// Dikirim oleh IndexView lewat komponen dinamis; tampilan ini tidak memakainya
defineProps<{
  data?: DashboardResponseData;
}>();

const authStore = useAuthStore();
</script>

<template>
  <div class="space-y-6 animate-in fade-in zoom-in-95 duration-500">
    <PageHeader 
      :title="`Selamat Datang, ${authStore.user?.full_name || 'Super Admin'}!`"
      subtitle="Anda login dengan akses tingkat tinggi. Anda dapat mengelola data master, konfigurasi sistem, dan memantau keseluruhan aktivitas PKL."
      :icon="ShieldCheck"
      badge="Overview"
    />

    <slot name="filters" />

    <div class="grid gap-6 md:grid-cols-3">
      <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center justify-center text-center hover:border-teal-internity transition-colors cursor-pointer group">
        <div class="h-14 w-14 rounded-full bg-teal-50 text-teal-600 flex items-center justify-center mb-4 group-hover:bg-teal-internity group-hover:text-white transition-colors">
          <Users :size="24" />
        </div>
        <h3 class="font-bold text-navy-internity">Manajemen Pengguna</h3>
        <p class="text-xs text-slate-500 mt-1">Kelola data seluruh entitas sistem</p>
      </div>
      
      <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center justify-center text-center hover:border-blue-500 transition-colors cursor-pointer group">
        <div class="h-14 w-14 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mb-4 group-hover:bg-blue-600 group-hover:text-white transition-colors">
          <Activity :size="24" />
        </div>
        <h3 class="font-bold text-navy-internity">Sistem Log & Audit</h3>
        <p class="text-xs text-slate-500 mt-1">Pantau seluruh pergerakan data</p>
      </div>

      <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center justify-center text-center hover:border-amber-500 transition-colors cursor-pointer group">
        <div class="h-14 w-14 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mb-4 group-hover:bg-amber-500 group-hover:text-white transition-colors">
          <Settings :size="24" />
        </div>
        <h3 class="font-bold text-navy-internity">Konfigurasi Master</h3>
        <p class="text-xs text-slate-500 mt-1">Pengaturan inti platform</p>
      </div>
    </div>
  </div>
</template>
