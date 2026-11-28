<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatDateTime, formatDateTimeShort } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import SearchInput from '@/components/shared/SearchInput.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DateInput } from '@/components/ui/date-input';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription
} from '@/components/ui/dialog';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { Eye, Activity, Download, Loader2 } from '@lucide/vue';
import { useAuthStore } from '@/lib/stores/auth';
import { toast } from '@/lib/toast';
import { useAuditLogsQuery } from '@/hooks/System/AuditLogs/auditLog.queries';
import { useExportAuditLogsMutation } from '@/hooks/System/AuditLogs/auditLog.mutations';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import UserFilterSelect from './UserFilterSelect.vue';
import { AUDIT_ACTIONS } from '@/types/System/AuditLogs/auditLog';
import type { AuditLog, AuditLogFilters } from '@/types/System/AuditLogs/auditLog';

const { t, te } = useI18n();

const ACTION_BADGE_CLASS: Record<string, string> = {
  created: 'border-transparent bg-green-100 text-green-700',
  updated: 'border-transparent bg-teal-internity/10 text-navy-internity',
  deleted: 'border-transparent bg-red-100 text-red-700',
};

const actionLabel = (action: string) => {
  const key = `system.security.audit.actions.${action}`;
  return te(key) ? t(key) : action;
};
const search = defineModel<string>('search', { required: true });

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();

const authStore = useAuthStore();
const canExport = computed(() => authStore.hasPermission('audit-logs:export'));
const canFilterUser = ['school-users:read', 'rbac:read', 'companies:read'].some(authStore.hasPermission);

const action = ref('all');
const tableName = ref('');
const userId = ref<number | null>(null);
const startDate = ref('');
const endDate = ref('');
const isDateRangeValid = computed(() => !startDate.value || !endDate.value || endDate.value >= startDate.value);

watch(isDateRangeValid, (isValid) => {
  if (isValid) return;
  toast.error(t('system.security.audit.dateRangeError'));
  endDate.value = '';
});

const queryFilters = computed<AuditLogFilters>(() => {
  const f: AuditLogFilters = { page: pageIndex.value, per_page: perPage.value };
  if (search.value) f.search = search.value;
  if (action.value !== 'all') f.action = action.value;
  if (tableName.value.trim()) f.table_name = tableName.value.trim();
  if (userId.value) f.user_id = userId.value;
  if (isDateRangeValid.value) {
    if (startDate.value) f.start_date = startDate.value;
    if (endDate.value) f.end_date = endDate.value;
  }
  return f;
});

const { data, isLoading } = useAuditLogsQuery(queryFilters);
const { mutate: exportAuditLogs, isPending: isExporting } = useExportAuditLogsMutation();
const items = computed<AuditLog[]>(() => data.value?.data?.data ?? []);

const handleExport = () => {
  const { page, per_page, ...activeFilters } = queryFilters.value;
  exportAuditLogs(activeFilters);
};

const hasActiveFilters = computed(() => search.value.trim() !== '' || action.value !== 'all' || tableName.value.trim() !== ''
  || userId.value !== null || startDate.value !== '' || endDate.value !== '');

const handleResetFilters = () => {
  search.value = '';
  action.value = 'all';
  tableName.value = '';
  userId.value = null;
  startDate.value = '';
  endDate.value = '';
};

watch([search, action, tableName, userId, startDate, endDate], resetPage);

const isModalOpen = ref(false);
const selectedLog = ref<AuditLog | null>(null);

const openDetail = (log: AuditLog) => {
  selectedLog.value = log;
  isModalOpen.value = true;
};
</script>

<template>
  <div>
    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4 space-y-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <SearchInput v-model="search" :placeholder="t('system.security.audit.searchPlaceholder')" />
          <Select v-model="action">
            <SelectTrigger>
              <SelectValue :placeholder="t('system.security.audit.allActions')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('system.security.audit.allActions') }}</SelectItem>
              <SelectItem v-for="item in AUDIT_ACTIONS" :key="item" :value="item">{{ actionLabel(item) }}</SelectItem>
            </SelectContent>
          </Select>
          <SearchInput v-model="tableName" :placeholder="t('system.security.audit.tablePlaceholder')" />
          <UserFilterSelect v-if="canFilterUser" v-model="userId" />
          <div>
            <label class="text-xs font-medium text-slate-600" for="audit-start-date">{{ t('system.security.audit.startDate') }}</label>
            <DateInput id="audit-start-date" v-model="startDate" />
          </div>
          <div>
            <label class="text-xs font-medium text-slate-600" for="audit-end-date">{{ t('system.security.audit.endDate') }}</label>
            <DateInput id="audit-end-date" v-model="endDate" :min="startDate || undefined" />
          </div>
        </FilterContainer>
        <div v-if="canExport" class="flex justify-end">
          <Button type="button" variant="gradientTeal" :disabled="isExporting" @click="handleExport">
            <Loader2 v-if="isExporting" class="w-4 h-4 animate-spin" />
            <Download v-else class="w-4 h-4" />
            {{ t('system.security.audit.export') }}
          </Button>
        </div>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('system.common.no') }}</TableHead>
              <TableHead>{{ t('system.security.audit.columns.table') }}</TableHead>
              <TableHead>{{ t('system.security.audit.columns.action') }}</TableHead>
              <TableHead>{{ t('system.security.audit.columns.user') }}</TableHead>
              <TableHead>{{ t('system.common.ipAddress') }}</TableHead>
              <TableHead>{{ t('system.security.audit.columns.time') }}</TableHead>
              <TableHead>{{ t('system.common.action') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <span class="font-semibold text-navy-internity">{{ row.table_name }}</span>
                </TableCell>
                <TableCell>
                  <Badge variant="neutralSoft" :class="`font-semibold ${ACTION_BADGE_CLASS[row.action] ?? ''}`">
                    {{ actionLabel(row.action) }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <span class="text-slate-700">{{ row.user?.full_name ?? t('system.common.systemGuest') }}</span>
                </TableCell>
                <TableCell>
                  <span class="text-slate-700">{{ row.ip_address }}</span>
                </TableCell>
                <TableCell>
                  <span class="text-slate-700">{{ formatDateTimeShort(row.created_at) }}</span>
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
      <DialogContent class="sm:max-w-2xl overflow-x-hidden">
        <DialogHeader>
          <DialogTitle class="flex items-center gap-2">
            <Activity class="w-5 h-5 text-navy-internity" />
            {{ t('system.security.audit.detailTitle') }}
          </DialogTitle>
          <DialogDescription>
            {{ t('system.security.audit.detailDescription') }}
          </DialogDescription>
        </DialogHeader>

        <div v-if="selectedLog" class="space-y-6">
          <div class="grid grid-cols-1 gap-4 bg-slate-50 p-4 rounded-md border border-slate-100 sm:grid-cols-2">
            <div>
              <p class="text-xs text-slate-500 uppercase font-semibold mb-1">{{ t('system.security.audit.columns.action') }}</p>
              <Badge variant="outline" class="uppercase">{{ selectedLog.action }}</Badge>
            </div>
            <div>
              <p class="text-xs text-slate-500 uppercase font-semibold mb-1">{{ t('system.security.audit.tableRecord') }}</p>
              <p class="text-sm font-mono text-navy-internity font-semibold">{{ selectedLog.table_name }} (#{{ selectedLog.record_id }})</p>
            </div>
            <div>
              <p class="text-xs text-slate-500 uppercase font-semibold mb-1">{{ t('system.security.audit.columns.user') }}</p>
              <p class="text-sm text-slate-800">{{ selectedLog.user ? selectedLog.user.full_name : t('system.common.systemGuest') }}</p>
            </div>
            <div>
              <p class="text-xs text-slate-500 uppercase font-semibold mb-1">{{ t('system.security.audit.ipAndTime') }}</p>
              <p class="text-sm text-slate-800">{{ selectedLog.ip_address }} &bull; {{ formatDateTime(selectedLog.created_at) }}</p>
            </div>
            <div class="col-span-2">
              <p class="text-xs text-slate-500 uppercase font-semibold mb-1">{{ t('system.common.userAgent') }}</p>
              <p class="text-xs text-slate-600 truncate bg-white p-2 rounded border" :title="selectedLog.user_agent">{{ selectedLog.user_agent }}</p>
            </div>
          </div>

          <div class="space-y-4">
            <div v-if="selectedLog.old_value">
              <p class="text-xs text-slate-500 uppercase font-semibold mb-2">{{ t('system.security.audit.oldValue') }}</p>
              <pre class="bg-slate-900 text-slate-50 p-4 rounded-md text-xs overflow-x-auto">{{ JSON.stringify(selectedLog.old_value, null, 2) }}</pre>
            </div>
            <div v-if="selectedLog.new_value">
              <p class="text-xs text-slate-500 uppercase font-semibold mb-2">{{ t('system.security.audit.newValue') }}</p>
              <pre class="bg-teal-950 text-teal-50 p-4 rounded-md text-xs overflow-x-auto">{{ JSON.stringify(selectedLog.new_value, null, 2) }}</pre>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  </div>
</template>
