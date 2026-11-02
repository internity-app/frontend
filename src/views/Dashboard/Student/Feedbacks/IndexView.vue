<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useTabQuery } from '@/composables/Common/useTabQuery';
import PageHeader from '@/components/ui/PageHeader.vue';
import PageTabs from '@/components/ui/PageTabs.vue';
import { ClipboardCheck } from 'lucide-vue-next';
import { useAuthStore } from '@/stores/auth';
import FeedbacksTab from './_components/FeedbacksTab.vue';
import QuestionnairesTab from './_components/QuestionnairesTab.vue';

type Tab = 'feedbacks' | 'questionnaires';

const { t } = useI18n();
const authStore = useAuthStore();

/** Kuesioner perusahaan hanya untuk siswa; wali hanya melihat survei sekolah, jadi tab tidak ditampilkan. */
const canSeeQuestionnaires = computed(() => authStore.hasPermission('company-questionnaires:read') && authStore.hasRoleType('Student'));

const activeTab = useTabQuery<Tab>(() => (canSeeQuestionnaires.value ? ['feedbacks', 'questionnaires'] : ['feedbacks']));

const tabs = computed<Array<{ key: Tab; label: string }>>(() => [
  { key: 'feedbacks', label: t('studentServices.feedbacks.index.tabs.feedbacks') },
  { key: 'questionnaires', label: t('studentServices.feedbacks.index.tabs.questionnaires') },
]);

</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="canSeeQuestionnaires ? t('studentServices.feedbacks.index.hubTitle') : t('studentServices.feedbacks.index.title')"
      :subtitle="canSeeQuestionnaires ? t('studentServices.feedbacks.index.hubSubtitle') : t('studentServices.feedbacks.index.subtitle')"
      :icon="ClipboardCheck"
    />

    <PageTabs v-if="canSeeQuestionnaires" v-model="activeTab" :tabs="tabs" />

    <FeedbacksTab v-if="activeTab === 'feedbacks'" />
    <QuestionnairesTab v-else />
  </div>
</template>
