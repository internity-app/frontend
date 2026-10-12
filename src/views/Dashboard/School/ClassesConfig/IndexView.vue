<script setup lang="ts">
import { ref } from 'vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import { GraduationCap } from 'lucide-vue-next';
import MajorsTab from './_components/MajorsTab.vue';
import ClassesTab from './_components/ClassesTab.vue';

const activeTab = ref<'majors' | 'classes'>('majors');
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      title="Jurusan & Kelas"
      subtitle="Kelola data jurusan dan kelas sekolah."
      :icon="GraduationCap"
    />

    <!-- Tabs -->
    <div class="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-4 pt-4 rounded-lg shadow-sm">
      <button
        @click="activeTab = 'majors'"
        :class="['px-4 py-2 text-sm font-bold border-b-2 transition-colors', activeTab === 'majors' ? 'border-teal-internity text-teal-internity' : 'border-transparent text-slate-500 hover:text-slate-700']"
      >
        Jurusan
      </button>
      <button
        @click="activeTab = 'classes'"
        :class="['px-4 py-2 text-sm font-bold border-b-2 transition-colors', activeTab === 'classes' ? 'border-teal-internity text-teal-internity' : 'border-transparent text-slate-500 hover:text-slate-700']"
      >
        Kelas
      </button>
    </div>

    <!-- Tab Content -->
    <div v-if="activeTab === 'majors'" class="animate-in fade-in zoom-in-95 duration-300">
      <MajorsTab />
    </div>
    <div v-if="activeTab === 'classes'" class="animate-in fade-in zoom-in-95 duration-300">
      <ClassesTab />
    </div>
  </div>
</template>
