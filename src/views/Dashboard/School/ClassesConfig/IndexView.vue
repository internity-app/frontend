<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useTabQuery } from '@/composables/Common/useTabQuery';
import PageHeader from '@/components/ui/PageHeader.vue';
import PageTabs from '@/components/ui/PageTabs.vue';
import { GraduationCap } from 'lucide-vue-next';
import MajorsTab from './_components/MajorsTab.vue';
import ClassesTab from './_components/ClassesTab.vue';

const { t } = useI18n();
const activeTab = useTabQuery<'majors' | 'classes'>(() => ['majors', 'classes']);
const tabs = computed(() => [
  { key: 'majors' as const, label: t('schoolAcademic.classesConfig.index.tabs.majors') },
  { key: 'classes' as const, label: t('schoolAcademic.classesConfig.index.tabs.classes') },
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolAcademic.classesConfig.index.title')"
      :subtitle="t('schoolAcademic.classesConfig.index.subtitle')"
      :icon="GraduationCap"
    />

    <PageTabs v-model="activeTab" :tabs="tabs" class="rounded-lg bg-white px-4 pt-4 shadow-sm" />

    <div v-if="activeTab === 'majors'" class="animate-in fade-in zoom-in-95 duration-300">
      <MajorsTab />
    </div>
    <div v-if="activeTab === 'classes'" class="animate-in fade-in zoom-in-95 duration-300">
      <ClassesTab />
    </div>
  </div>
</template>
