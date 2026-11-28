<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatDateTime, formatDateTimeNumeric } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import SearchInput from '@/components/shared/SearchInput.vue';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription
} from '@/components/ui/dialog';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { Eye, Key } from '@lucide/vue';
import { useLoginHistoriesQuery } from '@/hooks/System/LoginHistories/loginHistory.queries';
import { useAuthStore } from '@/lib/stores/auth';
import UserFilterSelect from './UserFilterSelect.vue';
import type { LoginHistory, LoginHistoryFilters } from '@/types/System/LoginHistories/loginHistory';

const search = defineModel<string>('search', { required: true });

const { t } = useI18n();
const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const authStore = useAuthStore();
const canFilterUser = ['school-users:read', 'rbac:read', 'companies:read'].some(authStore.hasPermission);
const userId = ref<number | null>(null);

const queryFilters = computed<LoginHistoryFilters>(() => {
  const f: LoginHistoryFilters = { page: pageIndex.value, per_page: perPage.value };
  if (search.value) f.search = search.value;
  if (userId.value) f.user_id = userId.value;
  return f;
});

const { data, isLoading } = useLoginHistoriesQuery(queryFilters);
const items = computed<LoginHistory[]>(() => data.value?.data?.data ?? []);

watch([search, userId], resetPage);

const isModalOpen = ref(false);
const selectedHistory = ref<LoginHistory | null>(null);

const openDetail = (history: LoginHistory) => {
  selectedHistory.value = history;
  isModalOpen.value = true;
};
</script>

<template>
  <div>
    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="search.trim() !== '' || userId !== null" @reset="search = ''; userId = null">
          <SearchInput v-model="search" :placeholder="t('system.security.login.searchPlaceholder')" />
          <UserFilterSelect v-if="canFilterUser" v-model="userId" />
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('system.common.no') }}</TableHead>
              <TableHead>{{ t('system.security.login.columns.user') }}</TableHead>
              <TableHead>{{ t('system.common.ipAddress') }}</TableHead>
              <TableHead>{{ t('system.security.login.columns.loginTime') }}</TableHead>
              <TableHead>{{ t('system.security.login.logoutTime') }}</TableHead>
              <TableHead>{{ t('system.common.action') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <span v-if="!row.user" class="italic text-slate-400">{{ t('system.security.login.userNotFound') }}</span>
                  <div v-else class="flex flex-col">
                    <span class="font-semibold text-slate-800">{{ row.user.full_name }}</span>
                    <span class="text-xs text-slate-500">{{ row.user.email }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <span class="text-slate-700">{{ row.ip_address }}</span>
                </TableCell>
                <TableCell>
                  <span class="text-slate-700">{{ formatDateTimeNumeric(row.login_at) }}</span>
                </TableCell>
                <TableCell>
                  <span class="text-slate-700">{{ row.logout_at ? formatDateTimeNumeric(row.logout_at) : '-' }}</span>
                </TableCell>
                <TableCell>
                  <Button
                    variant="outline"
                    size="icon-sm"
                    :title="t('system.common.detail')"
                    :aria-label="t('system.common.detail')"
                    @click="openDetail(row)"
                  >
                    <Eye class="w-4 h-4 text-slate-600" />
                  </Button>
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

    <Dialog :open="isModalOpen" @update:open="isModalOpen = $event">
      <DialogContent class="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle class="flex items-center gap-2">
            <Key class="w-5 h-5 text-navy-internity" />
            {{ t('system.security.login.detailTitle') }}
          </DialogTitle>
          <DialogDescription>
            {{ t('system.security.login.detailDescription') }}
          </DialogDescription>
        </DialogHeader>

        <div v-if="selectedHistory" class="space-y-6">
          <div class="bg-slate-50 border border-slate-200 rounded-md p-4">
            <div class="flex flex-col gap-4">
              <div class="flex items-center gap-4">
                <div class="w-12 h-12 bg-teal-100 text-teal-800 rounded-full flex items-center justify-center font-bold text-lg">
                  {{ selectedHistory.user ? selectedHistory.user.full_name.charAt(0) : '?' }}
                </div>
                <div>
                  <p class="font-bold text-navy-internity text-lg">{{ selectedHistory.user?.full_name || t('system.security.login.unknownUser') }}</p>
                  <p class="text-sm text-slate-500">{{ selectedHistory.user?.email || '-' }}</p>
                </div>
              </div>
            </div>
          </div>

          <dl class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <dt class="text-xs text-slate-500 uppercase font-semibold mb-1">{{ t('system.common.ipAddress') }}</dt>
              <dd class="text-sm font-mono text-slate-800">{{ selectedHistory.ip_address }}</dd>
            </div>
            <div>
              <dt class="text-xs text-slate-500 uppercase font-semibold mb-1">{{ t('system.security.login.columns.loginTime') }}</dt>
              <dd class="text-sm text-slate-800">{{ formatDateTime(selectedHistory.login_at) }}</dd>
            </div>
            <div>
              <dt class="text-xs text-slate-500 uppercase font-semibold mb-1">{{ t('system.security.login.logoutTime') }}</dt>
              <dd class="text-sm text-slate-800">{{ selectedHistory.logout_at ? formatDateTime(selectedHistory.logout_at) : '-' }}</dd>
            </div>
            <div class="sm:col-span-2">
              <dt class="text-xs text-slate-500 uppercase font-semibold mb-1">{{ t('system.security.login.device') }}</dt>
              <dd class="text-sm text-slate-600 bg-slate-50 p-3 rounded border">{{ selectedHistory.user_agent }}</dd>
            </div>
          </dl>
        </div>
      </DialogContent>
    </Dialog>
  </div>
</template>
