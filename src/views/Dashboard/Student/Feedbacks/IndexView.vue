<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useTabQuery } from '@/composables/Common/useTabQuery';
import PageHeader from '@/components/ui/PageHeader.vue';
import PageTabs from '@/components/ui/PageTabs.vue';
import { ClipboardCheck, ClipboardList, MessageSquare } from '@lucide/vue';
import { useAuthStore } from '@/stores/auth';
import FeedbacksTab from './_components/FeedbacksTab.vue';
import QuestionnairesTab from './_components/QuestionnairesTab.vue';

type Tab = 'feedbacks' | 'questionnaires';

const { t } = useI18n();
const authStore = useAuthStore();

/** Kuesioner perusahaan hanya untuk siswa; wali hanya melihat survei sekolah, jadi tab tidak ditampilkan. */
const canSeeQuestionnaires = computed(() => authStore.hasPermission('company-questionnaires:read') && authStore.hasRoleType('Student'));

const activeTab = useTabQuery<Tab>(() => (canSeeQuestionnaires.value ? ['feedbacks', 'questionnaires'] : ['feedbacks']));

const tabs = computed(() => [
  { key: 'feedbacks' as const, label: t('studentServices.feedbacks.index.tabs.feedbacks'), icon: MessageSquare },
  { key: 'questionnaires' as const, label: t('studentServices.feedbacks.index.tabs.questionnaires'), icon: ClipboardList },
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="canSeeQuestionnaires ? t('studentServices.feedbacks.index.hubTitle') : t('studentServices.feedbacks.index.title')"
      :subtitle="canSeeQuestionnaires ? t('studentServices.feedbacks.index.hubSubtitle') : t('studentServices.feedbacks.index.subtitle')"
      :icon="ClipboardCheck"
    />

    <div v-if="canSeeQuestionnaires" class="rounded-2xl bg-white p-5 shadow-card">
      <PageTabs v-model="activeTab" :tabs="tabs" variant="pill" />
    </div>

    <div v-if="activeTab === 'feedbacks'" class="animate-in fade-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none">
      <FeedbacksTab />
    </div>
    <div v-else class="animate-in fade-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none">
      <QuestionnairesTab />
    </div>
  </div>
</template>
