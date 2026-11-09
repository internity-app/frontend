<script setup lang="ts">
import { computed, reactive, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useTabQuery } from '@/composables/Common/useTabQuery';
import PageHeader from '@/components/ui/PageHeader.vue';
import PageTabs from '@/components/ui/PageTabs.vue';
import { Database, ShieldCheck, UserRound } from '@lucide/vue';
import AuditLogsTab from './_components/AuditLogsTab.vue';
import LoginHistoriesTab from './_components/LoginHistoriesTab.vue';

type SecurityTab = 'audit_logs' | 'login_histories';

const { t } = useI18n();
const activeTab = useTabQuery<SecurityTab>(() => ['audit_logs', 'login_histories']);
const tabs = computed(() => [
  { key: 'audit_logs' as const, label: t('system.security.tabs.auditLogs'), icon: Database },
  { key: 'login_histories' as const, label: t('system.security.tabs.loginHistories'), icon: UserRound },
]);

/** Kata kunci disimpan per tab supaya pencarian di satu tab tidak terbawa ke tab lain. */
const searchByTab = reactive<Record<SecurityTab, string>>({ audit_logs: '', login_histories: '' });

/** Tab baru dipasang (dan datanya diambil) saat pertama kali dibuka, lalu tetap terpasang. */
const visited = reactive<Record<SecurityTab, boolean>>({ audit_logs: false, login_histories: false });
watch(activeTab, (tab) => { visited[tab] = true; }, { immediate: true });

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

    <!--
      v-show menjaga state tiap tab (halaman tabel, jumlah per halaman). Animasi CSS diputar ulang setiap kali
      elemen berubah dari display:none ke tampil, jadi tidak perlu <Transition> yang menunggu animasi keluar.
    -->
    <div v-if="visited.audit_logs" v-show="isAuditTab" class="animate-in fade-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none">
      <AuditLogsTab v-model:search="searchByTab.audit_logs" />
    </div>
    <div v-if="visited.login_histories" v-show="!isAuditTab" class="animate-in fade-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none">
      <LoginHistoriesTab v-model:search="searchByTab.login_histories" />
    </div>
  </div>
</template>
