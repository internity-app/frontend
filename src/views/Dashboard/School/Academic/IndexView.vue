<script setup lang="ts">
import { ref } from 'vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import { Calendar } from 'lucide-vue-next';
import AcademicYearsTab from './_components/AcademicYearsTab.vue';
import InternshipPeriodsTab from './_components/InternshipPeriodsTab.vue';

const activeTab = ref<'academic_years' | 'internship_periods'>('academic_years');
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      title="Kalender Akademik & PKL"
      subtitle="Kelola tahun ajaran dan periode praktik kerja lapangan sekolah."
      :icon="Calendar"
    />

    <!-- Tabs -->
    <div class="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-4 pt-4 rounded-lg shadow-sm">
      <button
        @click="activeTab = 'academic_years'"
        :class="['px-4 py-2 text-sm font-bold border-b-2 transition-colors', activeTab === 'academic_years' ? 'border-teal-internity text-teal-internity' : 'border-transparent text-slate-500 hover:text-slate-700']"
      >
        Tahun Ajaran
      </button>
      <button
        @click="activeTab = 'internship_periods'"
        :class="['px-4 py-2 text-sm font-bold border-b-2 transition-colors', activeTab === 'internship_periods' ? 'border-teal-internity text-teal-internity' : 'border-transparent text-slate-500 hover:text-slate-700']"
      >
        Periode PKL
      </button>
    </div>

    <!-- Tab Content -->
    <div v-if="activeTab === 'academic_years'" class="animate-in fade-in zoom-in-95 duration-300">
      <AcademicYearsTab />
    </div>
    <div v-if="activeTab === 'internship_periods'" class="animate-in fade-in zoom-in-95 duration-300">
      <InternshipPeriodsTab />
    </div>
  </div>
</template>
