<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import PageHeader from '@/components/ui/PageHeader.vue';
import { ShieldCheck } from 'lucide-vue-next';
import AuditLogsTab from './_components/AuditLogsTab.vue';
import LoginHistoriesTab from './_components/LoginHistoriesTab.vue';

const { t } = useI18n();
const activeTab = ref<'audit_logs' | 'login_histories'>('audit_logs');
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('system.security.title')"
      :subtitle="t('system.security.subtitle')"
      :icon="ShieldCheck"
    />

    <div class="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-4 pt-4 rounded-lg shadow-sm">
      <button
        @click="activeTab = 'audit_logs'"
        :class="['px-4 py-2 text-sm font-bold border-b-2 transition-colors', activeTab === 'audit_logs' ? 'border-teal-internity text-teal-internity' : 'border-transparent text-slate-500 hover:text-slate-700']"
      >
        {{ t('system.security.tabs.auditLogs') }}
      </button>
      <button
        @click="activeTab = 'login_histories'"
        :class="['px-4 py-2 text-sm font-bold border-b-2 transition-colors', activeTab === 'login_histories' ? 'border-teal-internity text-teal-internity' : 'border-transparent text-slate-500 hover:text-slate-700']"
      >
        {{ t('system.security.tabs.loginHistories') }}
      </button>
    </div>

    <div v-if="activeTab === 'audit_logs'" class="animate-in fade-in zoom-in-95 duration-300">
      <AuditLogsTab />
    </div>
    <div v-if="activeTab === 'login_histories'" class="animate-in fade-in zoom-in-95 duration-300">
      <LoginHistoriesTab />
    </div>
  </div>
</template>
