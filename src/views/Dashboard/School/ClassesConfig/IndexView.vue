<script setup lang="ts">
import { computed, reactive, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useTabQuery } from '@/composables/Common/useTabQuery';
import PageHeader from '@/components/ui/PageHeader.vue';
import PageTabs from '@/components/ui/PageTabs.vue';
import { BookOpen, GraduationCap, Users } from '@lucide/vue';
import MajorsTab from './_components/MajorsTab.vue';
import ClassesTab from './_components/ClassesTab.vue';

type ClassesConfigTab = 'majors' | 'classes';

const { t } = useI18n();
const activeTab = useTabQuery<ClassesConfigTab>(() => ['majors', 'classes']);
const tabs = computed(() => [
  { key: 'majors' as const, label: t('schoolAcademic.classesConfig.index.tabs.majors'), icon: BookOpen },
  { key: 'classes' as const, label: t('schoolAcademic.classesConfig.index.tabs.classes'), icon: Users },
]);

/** Tab baru dipasang saat pertama dibuka, lalu tetap terpasang supaya state tabelnya tidak hilang. */
const visited = reactive<Record<ClassesConfigTab, boolean>>({ majors: false, classes: false });
watch(activeTab, (tab) => { visited[tab] = true; }, { immediate: true });
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolAcademic.classesConfig.index.title')"
      :subtitle="t('schoolAcademic.classesConfig.index.subtitle')"
      :icon="GraduationCap"
    />

    <div class="rounded-2xl bg-white p-5 shadow-card">
      <PageTabs v-model="activeTab" :tabs="tabs" variant="pill" />
    </div>

    <div v-if="visited.majors" v-show="activeTab === 'majors'" class="animate-in fade-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none">
      <MajorsTab />
    </div>
    <div v-if="visited.classes" v-show="activeTab === 'classes'" class="animate-in fade-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none">
      <ClassesTab />
    </div>
  </div>
</template>
