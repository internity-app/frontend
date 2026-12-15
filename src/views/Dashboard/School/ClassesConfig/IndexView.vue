<script setup lang="ts">
import { computed, defineAsyncComponent } from 'vue';
import { useI18n } from 'vue-i18n';
import { useTabQuery } from '@/composables/Common/useTabQuery';
import PageHeader from '@/components/shared/PageHeader.vue';
import PageTabs from '@/components/shared/PageTabs.vue';
import { BookOpen, GraduationCap, Layers, Users } from '@lucide/vue';

const SkillProgramsTab = defineAsyncComponent(() => import('./_components/SkillProgramsTab.vue'));
const MajorsTab = defineAsyncComponent(() => import('./_components/MajorsTab.vue'));
const ClassesTab = defineAsyncComponent(() => import('./_components/ClassesTab.vue'));

type ClassesConfigTab = 'skill_programs' | 'majors' | 'classes';

const { t } = useI18n();
const activeTab = useTabQuery<ClassesConfigTab>(() => ['skill_programs', 'majors', 'classes']);
const tabs = computed(() => [
  { key: 'skill_programs' as const, label: t('schoolAcademic.classesConfig.index.tabs.skillPrograms'), icon: Layers },
  { key: 'majors' as const, label: t('schoolAcademic.classesConfig.index.tabs.majors'), icon: BookOpen },
  { key: 'classes' as const, label: t('schoolAcademic.classesConfig.index.tabs.classes'), icon: Users },
]);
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

    <SkillProgramsTab v-if="activeTab === 'skill_programs'" />
    <MajorsTab v-else-if="activeTab === 'majors'" @go-to-skill-programs="activeTab = 'skill_programs'" />
    <ClassesTab v-else />
  </div>
</template>
