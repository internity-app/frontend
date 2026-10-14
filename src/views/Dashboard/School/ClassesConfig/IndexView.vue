<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import PageHeader from '@/components/ui/PageHeader.vue';
import { GraduationCap } from 'lucide-vue-next';
import MajorsTab from './_components/MajorsTab.vue';
import ClassesTab from './_components/ClassesTab.vue';

const { t } = useI18n();
const activeTab = ref<'majors' | 'classes'>('majors');
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolAcademic.classesConfig.index.title')"
      :subtitle="t('schoolAcademic.classesConfig.index.subtitle')"
      :icon="GraduationCap"
    />

    <div class="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-4 pt-4 rounded-lg shadow-sm">
      <button
        @click="activeTab = 'majors'"
        :class="['px-4 py-2 text-sm font-bold border-b-2 transition-colors', activeTab === 'majors' ? 'border-teal-internity text-teal-internity' : 'border-transparent text-slate-500 hover:text-slate-700']"
      >
        {{ t('schoolAcademic.classesConfig.index.tabs.majors') }}
      </button>
      <button
        @click="activeTab = 'classes'"
        :class="['px-4 py-2 text-sm font-bold border-b-2 transition-colors', activeTab === 'classes' ? 'border-teal-internity text-teal-internity' : 'border-transparent text-slate-500 hover:text-slate-700']"
      >
        {{ t('schoolAcademic.classesConfig.index.tabs.classes') }}
      </button>
    </div>

    <div v-if="activeTab === 'majors'" class="animate-in fade-in zoom-in-95 duration-300">
      <MajorsTab />
    </div>
    <div v-if="activeTab === 'classes'" class="animate-in fade-in zoom-in-95 duration-300">
      <ClassesTab />
    </div>
  </div>
</template>
