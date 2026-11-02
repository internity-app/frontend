<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useTabQuery } from '@/composables/Common/useTabQuery';
import PageHeader from '@/components/ui/PageHeader.vue';
import PageTabs from '@/components/ui/PageTabs.vue';
import { ShieldCheck } from 'lucide-vue-next';
import AuditLogsTab from './_components/AuditLogsTab.vue';
import LoginHistoriesTab from './_components/LoginHistoriesTab.vue';

const { t } = useI18n();
const activeTab = useTabQuery<'audit_logs' | 'login_histories'>(() => ['audit_logs', 'login_histories']);
const tabs = computed(() => [
  { key: 'audit_logs' as const, label: t('system.security.tabs.auditLogs') },
  { key: 'login_histories' as const, label: t('system.security.tabs.loginHistories') },
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('system.security.title')"
      :subtitle="t('system.security.subtitle')"
      :icon="ShieldCheck"
    />

    <PageTabs v-model="activeTab" :tabs="tabs" class="rounded-lg bg-white px-4 pt-4 shadow-sm" />

    <div v-if="activeTab === 'audit_logs'" class="animate-in fade-in zoom-in-95 duration-300">
      <AuditLogsTab />
    </div>
    <div v-if="activeTab === 'login_histories'" class="animate-in fade-in zoom-in-95 duration-300">
      <LoginHistoriesTab />
    </div>
  </div>
</template>
