<script setup lang="ts">
import { computed, defineAsyncComponent, reactive } from 'vue';
import { useI18n } from 'vue-i18n';
import { useTabQuery } from '@/composables/Common/useTabQuery';
import PageHeader from '@/components/shared/PageHeader.vue';
import PageTabs from '@/components/shared/PageTabs.vue';
import { Database, ShieldCheck, UserRound } from '@lucide/vue';

const AuditLogsTab = defineAsyncComponent(() => import('./_components/AuditLogsTab.vue'));
const LoginHistoriesTab = defineAsyncComponent(() => import('./_components/LoginHistoriesTab.vue'));

type SecurityTab = 'audit_logs' | 'login_histories';

const { t } = useI18n();
const activeTab = useTabQuery<SecurityTab>(() => ['audit_logs', 'login_histories']);
const tabs = computed(() => [
  { key: 'audit_logs' as const, label: t('system.security.tabs.auditLogs'), icon: Database },
  { key: 'login_histories' as const, label: t('system.security.tabs.loginHistories'), icon: UserRound },
]);

const searchByTab = reactive<Record<SecurityTab, string>>({ audit_logs: '', login_histories: '' });


const isAuditTab = computed(() => activeTab.value === 'audit_logs');
const pageTitle = computed(() => (isAuditTab.value ? t('system.security.title') : t('system.security.tabs.loginHistories')));
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="pageTitle"
      :badge="t('system.security.title')"
      :subtitle="t('system.security.subtitle')"
      :icon="ShieldCheck"
    />

    <div class="rounded-2xl bg-white p-5 shadow-card">
      <PageTabs v-model="activeTab" :tabs="tabs" variant="pill" />
    </div>

    <AuditLogsTab v-if="isAuditTab" v-model:search="searchByTab.audit_logs" />
    <LoginHistoriesTab v-else v-model:search="searchByTab.login_histories" />
  </div>
</template>
