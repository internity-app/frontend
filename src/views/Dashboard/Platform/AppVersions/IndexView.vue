<script setup lang="ts">
import { formatDate } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';
import { ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import { Button } from '@/components/ui/button';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { useAppVersionsQuery } from '@/hooks/Platform/AppVersions/appVersion.queries';
import CheckVersionDialog from './_components/CheckVersionDialog.vue';
import { Rocket, Plus, Edit, FlaskConical, Download, Apple, Bot, Globe } from '@lucide/vue';
import type { Component } from 'vue';
import { APP_VERSION_PLATFORM_OPTIONS, APP_VERSION_PLATFORM_LABELS } from '@/types/Platform/AppVersions/appVersion';
import type { AppVersion, AppVersionFilters, AppVersionPlatform } from '@/types/Platform/AppVersions/appVersion';

const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('app-versions:create'));
const canUpdate = computed(() => authStore.hasPermission('app-versions:update'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const platform = ref<AppVersionPlatform | undefined>(undefined);
const status = ref<'all' | 'active' | 'inactive'>('all');
const isCheckOpen = ref(false);

const queryFilters = computed<AppVersionFilters>(() => {
  const f: AppVersionFilters = { page: pageIndex.value, per_page: perPage.value };
  if (platform.value) f.platform = platform.value;
  if (status.value !== 'all') f.is_active = status.value === 'active';
  return f;
});

const { data, isLoading } = useAppVersionsQuery(queryFilters);
const items = computed<AppVersion[]>(() => data.value?.data?.data ?? []);

const hasActiveFilters = computed(() => platform.value !== undefined || status.value !== 'all');

watch([platform, status], resetPage);

const handleResetFilters = () => {
  platform.value = undefined;
  status.value = 'all';
  resetPage();
};

const PLATFORM_BADGE: Record<AppVersionPlatform, { variant: BadgeVariants['variant']; icon: Component }> = {
  Android: { variant: 'success', icon: Bot },
  iOS: { variant: 'navy', icon: Apple },
  Web: { variant: 'teal', icon: Globe },
};

const openDownloadUrl = (url: string) => {
  window.open(url, '_blank', 'noopener');
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('platform.appVersions.index.title')"
      :subtitle="t('platform.appVersions.index.subtitle')"
      :icon="Rocket"
    >
      <template #action>
        <div class="flex flex-wrap gap-2">
          <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'platform.app-versions.create' })">
            <Plus class="w-4 h-4" /> {{ t('platform.appVersions.index.add') }}
          </Button>
          <Button variant="outline" @click="isCheckOpen = true">
            <FlaskConical class="w-4 h-4" /> {{ t('platform.appVersions.index.checkVersion') }}
          </Button>
        </div>
      </template>
    </PageHeader>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Select
            :model-value="platform ?? 'all'"
            @update:model-value="(v) => { platform = v === 'all' ? undefined : (String(v) as AppVersionPlatform); resetPage(); }"
          >
            <SelectTrigger><SelectValue :placeholder="t('platform.appVersions.index.columns.platform')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('platform.appVersions.index.allPlatforms') }}</SelectItem>
              <SelectItem v-for="p in APP_VERSION_PLATFORM_OPTIONS" :key="p" :value="p">{{ APP_VERSION_PLATFORM_LABELS[p] }}</SelectItem>
            </SelectContent>
          </Select>
          <Select
            :model-value="status"
            @update:model-value="(v) => { status = String(v) as 'all' | 'active' | 'inactive'; resetPage(); }"
          >
            <SelectTrigger><SelectValue :placeholder="t('platform.appVersions.index.columns.status')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('platform.appVersions.index.allStatuses') }}</SelectItem>
              <SelectItem value="active">{{ t('platform.appVersions.index.active') }}</SelectItem>
              <SelectItem value="inactive">{{ t('platform.appVersions.index.inactive') }}</SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('platform.appVersions.index.columns.number') }}</TableHead>
              <TableHead>{{ t('platform.appVersions.index.columns.version') }}</TableHead>
              <TableHead>{{ t('platform.appVersions.index.columns.platform') }}</TableHead>
              <TableHead>{{ t('platform.appVersions.index.columns.release') }}</TableHead>
              <TableHead>{{ t('platform.appVersions.index.columns.update') }}</TableHead>
              <TableHead>{{ t('platform.appVersions.index.columns.status') }}</TableHead>
              <TableHead>{{ t('platform.appVersions.index.columns.releasedAt') }}</TableHead>
              <TableHead>{{ t('platform.appVersions.index.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="font-bold text-navy-internity">{{ row.version }}</span>
                    <span class="text-xs text-slate-500">
                      {{ t('platform.appVersions.index.buildInfo', { build: row.build_number, min: row.min_supported_build_number }) }}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge :variant="PLATFORM_BADGE[row.platform].variant" class="gap-1.5 px-2.5 py-1">
                    <component :is="PLATFORM_BADGE[row.platform].icon" class="w-3.5 h-3.5" />
                    {{ APP_VERSION_PLATFORM_LABELS[row.platform] }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div class="flex max-w-sm flex-col">
                    <span class="text-sm font-semibold text-slate-700">{{ row.title }}</span>
                    <span class="text-xs text-slate-500">
                      {{ t('platform.appVersions.index.changelogCount', { count: row.changelog.length }) }}{{ row.blacklisted_build_numbers.length ? `, ${t('platform.appVersions.index.blockedCount', { count: row.blacklisted_build_numbers.length })}` : '' }}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge :variant="row.is_force_update ? 'destructive' : 'secondary'">
                    {{ row.is_force_update ? t('platform.appVersions.index.forced') : t('platform.appVersions.index.optional') }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge :variant="row.is_active ? 'success' : 'secondary'">
                    {{ row.is_active ? t('platform.appVersions.index.active') : t('platform.appVersions.index.inactive') }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <span class="whitespace-nowrap text-sm text-slate-600">{{ formatDate(row.released_at) }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      :title="t('platform.appVersions.index.openDownloadUrl')"
                      @click="openDownloadUrl(row.download_url)"
                    >
                      <Download class="w-4 h-4 text-slate-600" />
                    </Button>
                    <Button
                      v-if="canUpdate"
                      variant="outline"
                      size="icon"
                      :title="t('common.actions.edit')"
                      @click="router.push({ name: 'platform.app-versions.edit', params: { id: row.id } })"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            </template>
            <TableEmpty v-else-if="!isLoading" />
          </TableBody>
        </Table>
      </div>

      <TablePagination
        :page-index="pageIndex"
        :page-count="data?.data?.meta?.last_page || 1"
        :total-data="data?.data?.meta?.total"
        :per-page="perPage"
        :is-loading="isLoading"
        :can-previous-page="pageIndex > 1"
        :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
        @update:page-index="handlePageChange"
        @update:per-page="handlePerPageChange"
      />
    </div>

    <CheckVersionDialog v-model:open="isCheckOpen" />
  </div>
</template>
