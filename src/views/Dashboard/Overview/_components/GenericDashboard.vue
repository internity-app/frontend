<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { ShieldCheck, Activity, Users, Settings } from '@lucide/vue';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import type { DashboardResponseData } from '@/types/Dashboard/Overview/dashboard';

defineProps<{
  data?: DashboardResponseData;
}>();

const { t } = useI18n();
const authStore = useAuthStore();
</script>

<template>
  <div class="space-y-6 animate-in fade-in zoom-in-95 duration-500">
    <slot name="filters" />

    <PageHeader
      :title="t('dashboard.welcome', { name: authStore.user?.full_name || t('dashboard.generic.defaultName') })"
      :subtitle="t('dashboard.generic.subtitle')"
      :icon="ShieldCheck"
      :badge="t('dashboard.generic.badge')"
    />

    <div class="grid gap-6 md:grid-cols-3">
      <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center justify-center text-center hover:border-teal-internity transition-colors cursor-pointer group">
        <div class="h-14 w-14 rounded-full bg-teal-50 text-teal-600 flex items-center justify-center mb-4 group-hover:bg-teal-internity group-hover:text-white transition-colors">
          <Users :size="24" />
        </div>
        <h3 class="font-bold text-navy-internity">{{ t('dashboard.generic.usersTitle') }}</h3>
        <p class="text-xs text-slate-500 mt-1">{{ t('dashboard.generic.usersDescription') }}</p>
      </div>

      <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center justify-center text-center hover:border-blue-500 transition-colors cursor-pointer group">
        <div class="h-14 w-14 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mb-4 group-hover:bg-blue-600 group-hover:text-white transition-colors">
          <Activity :size="24" />
        </div>
        <h3 class="font-bold text-navy-internity">{{ t('dashboard.generic.auditTitle') }}</h3>
        <p class="text-xs text-slate-500 mt-1">{{ t('dashboard.generic.auditDescription') }}</p>
      </div>

      <div class="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center justify-center text-center hover:border-amber-500 transition-colors cursor-pointer group">
        <div class="h-14 w-14 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mb-4 group-hover:bg-amber-500 group-hover:text-white transition-colors">
          <Settings :size="24" />
        </div>
        <h3 class="font-bold text-navy-internity">{{ t('dashboard.generic.configTitle') }}</h3>
        <p class="text-xs text-slate-500 mt-1">{{ t('dashboard.generic.configDescription') }}</p>
      </div>
    </div>
  </div>
</template>
