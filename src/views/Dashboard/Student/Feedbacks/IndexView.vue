<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import PageHeader from '@/components/ui/PageHeader.vue';
import PageTabs from '@/components/ui/PageTabs.vue';
import { ClipboardCheck } from 'lucide-vue-next';
import { useAuthStore } from '@/stores/auth';
import FeedbacksTab from './_components/FeedbacksTab.vue';
import QuestionnairesTab from './_components/QuestionnairesTab.vue';

type Tab = 'feedbacks' | 'questionnaires';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

/** Kuesioner perusahaan hanya untuk siswa; wali hanya melihat survei sekolah, jadi tab tidak ditampilkan. */
const canSeeQuestionnaires = computed(() => authStore.hasPermission('company-questionnaires:read') && authStore.hasRoleType('Student'));

const activeTab = computed<Tab>(() => (canSeeQuestionnaires.value && route.query.tab === 'questionnaires' ? 'questionnaires' : 'feedbacks'));

const tabs = computed<Array<{ key: Tab; label: string }>>(() => [
  { key: 'feedbacks', label: t('studentServices.feedbacks.index.tabs.feedbacks') },
  { key: 'questionnaires', label: t('studentServices.feedbacks.index.tabs.questionnaires') },
]);

const selectTab = (tab: Tab) => {
  router.replace({ query: tab === 'feedbacks' ? {} : { tab } });
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="canSeeQuestionnaires ? t('studentServices.feedbacks.index.hubTitle') : t('studentServices.feedbacks.index.title')"
      :subtitle="canSeeQuestionnaires ? t('studentServices.feedbacks.index.hubSubtitle') : t('studentServices.feedbacks.index.subtitle')"
      :icon="ClipboardCheck"
    />

    <PageTabs v-if="canSeeQuestionnaires" :model-value="activeTab" :tabs="tabs" @update:model-value="selectTab" />

    <FeedbacksTab v-if="activeTab === 'feedbacks'" />
    <QuestionnairesTab v-else />
  </div>
</template>
