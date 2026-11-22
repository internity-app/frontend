<script setup lang="ts">
import { computed, type Component } from 'vue';
import { useI18n } from 'vue-i18n';
import { ShieldCheck, Activity, Users, Settings, School, Building2, ArrowRight } from '@lucide/vue';
import { useAuthStore } from '@/lib/stores/auth';
import PageHeader from '@/components/shared/PageHeader.vue';
import type { DashboardResponseData } from '@/types/Dashboard/Overview/dashboard';
import DashboardHeaderActions, { type DashboardAction } from './shared/DashboardHeaderActions.vue';

defineProps<{
  data?: DashboardResponseData;
}>();

const { t } = useI18n();
const authStore = useAuthStore();

const headerActions = computed<DashboardAction[]>(() => [
  { label: t('menu.items.platformAddSchool'), icon: School, to: '/dashboard/platform/schools/create', visible: authStore.hasPermission('platform-schools:create') },
  { label: t('menu.items.platformAddCompany'), icon: Building2, to: '/dashboard/platform/companies/create', visible: authStore.hasPermission('platform-companies:create') },
]);

interface ShortcutCard {
  title: string;
  description: string;
  icon: Component;
  tile: string;
  to: string;
  visible: boolean;
}

const shortcuts = computed<ShortcutCard[]>(() => [
  {
    title: t('dashboard.generic.usersTitle'),
    description: t('dashboard.generic.usersDescription'),
    icon: Users,
    tile: 'bg-teal-internity/10 text-teal-internity',
    to: '/dashboard/system/users',
    visible: authStore.hasPermission('school-users:read') || authStore.hasPermission('rbac:read') || authStore.hasPermission('companies:read'),
  },
  {
    title: t('dashboard.generic.auditTitle'),
    description: t('dashboard.generic.auditDescription'),
    icon: Activity,
    tile: 'bg-navy-internity/10 text-navy-internity',
    to: '/dashboard/system/security',
    visible: authStore.hasPermission('audit-logs:read'),
  },
  {
    title: t('dashboard.generic.configTitle'),
    description: t('dashboard.generic.configDescription'),
    icon: Settings,
    tile: 'bg-amber-100 text-amber-700',
    to: '/dashboard/system/roles',
    visible: authStore.hasPermission('rbac:read'),
  },
]);
</script>

<template>
  <div class="space-y-6 animate-in fade-in zoom-in-95 duration-500">
    <PageHeader
      :title="t('dashboard.welcome', { name: authStore.user?.full_name || t('dashboard.generic.defaultName') })"
      :subtitle="t('dashboard.generic.subtitle')"
      :icon="ShieldCheck"
      :badge="t('dashboard.generic.badge')"
    >
      <template #action>
        <DashboardHeaderActions :actions="headerActions" />
      </template>
    </PageHeader>

    <slot name="filters" />

    <div class="grid gap-4 md:grid-cols-3">
      <component
        :is="card.visible ? 'RouterLink' : 'div'"
        v-for="card in shortcuts"
        :key="card.to"
        v-bind="card.visible ? { to: card.to } : {}"
        :class="['group flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow', card.visible ? 'hover:shadow-md' : 'opacity-60']"
      >
        <span :class="['flex size-12 shrink-0 items-center justify-center rounded-xl', card.tile]">
          <component :is="card.icon" class="size-5" />
        </span>
        <span class="min-w-0 flex-1">
          <span class="block font-bold text-navy-internity">{{ card.title }}</span>
          <span class="mt-1 block text-sm text-slate-500">{{ card.description }}</span>
        </span>
        <ArrowRight v-if="card.visible" class="mt-1 size-4 shrink-0 text-slate-300 transition-colors group-hover:text-teal-internity" />
      </component>
    </div>
  </div>
</template>
