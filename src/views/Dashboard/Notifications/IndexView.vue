<script setup lang="ts">
import { confirmThen } from '@/lib/confirm';
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatDateTime } from '@/lib/date';
import { useNotificationsQuery } from '@/hooks/Notifications/notification.queries';
import { useBulkReadMutation, useBulkDeleteMutation, useDeleteNotificationMutation, useMarkAsReadMutation } from '@/hooks/Notifications/notification.mutations';
import { useNotificationNavigation } from '@/composables/Notifications/useNotificationNavigation';
import { useAuthStore } from '@/lib/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import { useTabQuery } from '@/composables/Common/useTabQuery';
import { Bell, BellDot, Trash2, CheckCheck, Loader2, ChevronRight, ExternalLink } from '@lucide/vue';
import { extractNotificationLinks, stripNotificationLinks } from '@/lib/domain/notification';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import PageHeader from '@/components/shared/PageHeader.vue';
import PageTabs from '@/components/shared/PageTabs.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import SearchInput from '@/components/shared/SearchInput.vue';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TablePagination } from '@/components/ui/table';
import { useDebounce } from '@vueuse/core';
import { NOTIFICATION_TYPES } from '@/types/Notifications/notification';

const { t, te } = useI18n();
const authStore = useAuthStore();
const canUpdate = computed(() => authStore.hasPermission('auth:update'));
const { handleNotificationClick: navigateToTarget } = useNotificationNavigation();
const activeTab = useTabQuery<'all' | 'unread'>(() => ['all', 'unread']);
const { pageIndex: currentPage, perPage, resetPage, handlePageChange: setPage, handlePerPageChange: setPerPage } = usePagination();

const search = ref('');
const debouncedSearch = useDebounce(search, 400);
const type = ref('all');

const filters = computed(() => ({
  page: currentPage.value,
  per_page: perPage.value,
  is_read: activeTab.value === 'unread' ? false : undefined,
  type: type.value === 'all' ? undefined : type.value,
  search: debouncedSearch.value.trim() || undefined,
}));

const hasActiveFilters = computed(() => search.value.trim() !== '' || type.value !== 'all');
const handleResetFilters = () => {
  search.value = '';
  type.value = 'all';
};
const typeLabel = (value: string) => (te(`notifications.types.${value}`) ? t(`notifications.types.${value}`) : value);

const { data: notificationsData, isLoading, isFetching } = useNotificationsQuery(filters);
const notifications = computed(() => notificationsData.value?.data?.data || []);
const meta = computed(() => notificationsData.value?.data?.meta);

const selectedIds = ref<number[]>([]);

const tabs = computed(() => [
  { key: 'all' as const, label: t('notifications.tabs.all'), icon: Bell },
  { key: 'unread' as const, label: t('notifications.tabs.unread'), icon: BellDot },
]);

watch([activeTab, debouncedSearch, type], () => {
  resetPage();
  selectedIds.value = [];
});
const isAllSelected = computed(() => {
  if (notifications.value.length === 0) return false;
  return selectedIds.value.length === notifications.value.length;
});

const toggleSelectAll = (checked: boolean) => {
  if (checked) {
    selectedIds.value = notifications.value.map(n => Number(n.id));
  } else {
    selectedIds.value = [];
  }
};

const toggleSelection = (id: number) => {
  const index = selectedIds.value.indexOf(id);
  if (index === -1) {
    selectedIds.value.push(id);
  } else {
    selectedIds.value.splice(index, 1);
  }
};

const { mutate: markAsRead } = useMarkAsReadMutation();
const { mutate: bulkRead, isPending: isBulkReading } = useBulkReadMutation();
const { mutate: bulkDelete, isPending: isBulkDeleting } = useBulkDeleteMutation();
const { mutate: deleteNotification } = useDeleteNotificationMutation();

const handleMarkAsRead = (id: number) => {
  markAsRead(id);
};

const handleDelete = (id: number) => {
  confirmThen({ title: t('notifications.confirmTitle'), message: t('notifications.confirmDelete') }, () => deleteNotification(id));
};

const handleBulkRead = () => {
  if (selectedIds.value.length === 0) return;
  bulkRead({ notification_ids: selectedIds.value });
  selectedIds.value = [];
};

const handleBulkDelete = () => {
  if (selectedIds.value.length === 0) return;
  confirmThen({ title: t('notifications.confirmTitle'), message: t('notifications.confirmBulkDelete', { count: selectedIds.value.length }) }, () => {
    bulkDelete({ notification_ids: selectedIds.value });
    selectedIds.value = [];
  });
};

const handleClearRead = () => {
  confirmThen({ title: t('notifications.confirmTitle'), message: t('notifications.confirmClearRead') }, () => {
    bulkDelete({ clear_read: true });
    selectedIds.value = [];
  });
};

const handlePageChange = (newPage: number) => {
  setPage(newPage);
  selectedIds.value = [];
};

const handlePerPageChange = (value: number) => {
  setPerPage(value);
  selectedIds.value = [];
};

const formatDate = (dateStr: string | null) => {
  if (!dateStr) return '-';
  if (isNaN(new Date(dateStr).getTime())) return '-';
  return formatDateTime(dateStr);
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('notifications.title')"
      :subtitle="t('notifications.subtitle')"
      :icon="Bell"
    />

    <div class="overflow-hidden rounded-2xl bg-white shadow-card">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between p-5 border-b border-slate-100 gap-4">
        <PageTabs v-model="activeTab" :tabs="tabs" variant="pill" />

        <div class="flex items-center gap-2" v-if="canUpdate && selectedIds.length > 0">
          <span class="text-sm font-semibold text-slate-500">{{ t('notifications.selected', { count: selectedIds.length }) }}</span>
          <Button variant="outline" size="sm" @click="handleBulkRead" :disabled="isBulkReading" class="gap-1.5">
            <CheckCheck :size="14" />
            {{ t('notifications.markRead') }}
          </Button>
          <Button variant="destructive" size="sm" @click="handleBulkDelete" :disabled="isBulkDeleting" class="gap-1.5">
            <Trash2 :size="14" />
            {{ t('notifications.delete') }}
          </Button>
        </div>
        <Button v-else-if="canUpdate" variant="outline" size="sm" @click="handleClearRead" :disabled="isBulkDeleting" class="gap-1.5">
          <Trash2 :size="14" />
          {{ t('notifications.clearRead') }}
        </Button>
      </div>

      <div class="p-5 border-b border-slate-100">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <SearchInput v-model="search" :placeholder="t('notifications.searchPlaceholder')" />
          <Select v-model="type">
            <SelectTrigger>
              <SelectValue :placeholder="t('notifications.allTypes')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('notifications.allTypes') }}</SelectItem>
              <SelectItem v-for="item in NOTIFICATION_TYPES" :key="item" :value="item">{{ typeLabel(item) }}</SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </div>

      <div class="p-0">
        <div v-if="isLoading" class="flex flex-col items-center justify-center py-12 text-slate-500">
          <Loader2 :size="32" class="animate-spin mb-4 text-teal-internity" />
          <p class="text-sm font-medium">{{ t('notifications.loading') }}</p>
        </div>
        
        <div v-else-if="notifications.length === 0" class="flex flex-col items-center justify-center py-16 text-slate-400">
          <Bell :size="48" class="mb-4 text-slate-200" />
          <h3 class="text-lg font-bold text-slate-500 mb-1">{{ t('notifications.emptyTitle') }}</h3>
          <p class="text-sm text-center">{{ t('notifications.emptyDescription') }}</p>
        </div>

        <div v-else class="divide-y divide-slate-100 relative">
          <div v-if="isFetching" class="absolute inset-0 bg-white/50 z-10 flex items-center justify-center backdrop-blur-sm">
            <Loader2 :size="24" class="animate-spin text-teal-internity" />
          </div>

          <div v-if="canUpdate" class="flex items-center p-4 bg-slate-50/50">
            <input 
              type="checkbox"
              :checked="isAllSelected" 
              @change="(e) => toggleSelectAll((e.target as HTMLInputElement).checked)" 
              id="select-all"
              class="mr-4 w-4 h-4 rounded border-slate-300 text-teal-internity focus:ring-teal-internity cursor-pointer"
            />
            <label for="select-all" class="text-sm font-semibold text-slate-600 cursor-pointer">{{ t('notifications.selectAll') }}</label>
          </div>

          <div 
            v-for="notif in notifications" 
            :key="notif.id"
            @click="navigateToTarget(notif)"
            :class="[
              'p-4 flex gap-4 transition-all hover:bg-slate-50/90 cursor-pointer group select-none',
              notif.is_read ? 'bg-white' : 'bg-slate-50/80'
            ]"
          >
            <div v-if="canUpdate" class="pt-1 shrink-0" @click.stop>
              <input 
                type="checkbox"
                :checked="selectedIds.includes(Number(notif.id))" 
                @change="() => toggleSelection(Number(notif.id))" 
                class="w-4 h-4 rounded border-slate-300 text-teal-internity focus:ring-teal-internity cursor-pointer mt-1"
              />
            </div>
            
            <div class="flex-1 min-w-0">
              <div class="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-1 mb-1.5">
                <div class="flex min-w-0 items-center gap-2">
                  <span v-if="!notif.is_read" class="size-2 shrink-0 rounded-full bg-teal-internity">
                    <span class="sr-only">{{ t('notifications.tabs.unread') }}</span>
                  </span>
                  <h4 :class="['text-sm sm:text-base font-bold line-clamp-1 group-hover:text-teal-internity transition-colors', notif.is_read ? 'text-slate-700' : 'text-navy-internity']">
                    {{ notif.title }}
                  </h4>
                </div>
                <Badge variant="outline" class="whitespace-nowrap self-start">
                  {{ formatDate(notif.created_at) }}
                </Badge>
              </div>
              <p :class="['text-sm leading-relaxed mb-3 line-clamp-2', notif.is_read ? 'text-slate-500' : 'text-slate-600 font-medium']">
                {{ stripNotificationLinks(notif.content) }}
              </p>

              <div v-if="extractNotificationLinks(notif.content).length > 0" class="mb-3 flex flex-wrap gap-2" @click.stop>
                <Button
                  v-for="link in extractNotificationLinks(notif.content)"
                  :key="link.href"
                  as-child
                  variant="outline"
                  size="xs"
                >
                  <a :href="link.href" target="_blank" rel="noopener noreferrer">
                    <ExternalLink class="size-3.5" />
                    {{ link.label }}
                  </a>
                </Button>
              </div>

              <div class="flex items-center justify-between">
                <div v-if="canUpdate" class="flex items-center gap-2" @click.stop>
                  <Button 
                    v-if="!notif.is_read" 
                    variant="outline"
                    size="xs"
                    @click="handleMarkAsRead(Number(notif.id))"
                  >
                    {{ t('notifications.markRead') }}
                  </Button>
                  <Button 
                    variant="destructive"
                    size="xs"
                    @click="handleDelete(Number(notif.id))"
                  >
                    {{ t('notifications.delete') }}
                  </Button>
                </div>
                <div class="text-xs font-semibold text-teal-internity flex items-center gap-1 ml-auto">
                  <span>{{ t('notifications.openModule') }}</span>
                  <ChevronRight :size="14" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div class="px-5 pb-4">
        <TablePagination
          :page-index="currentPage"
          :page-count="meta?.last_page || 1"
          :total-data="meta?.total"
          :per-page="perPage"
          :is-loading="isLoading"
          :can-previous-page="currentPage > 1"
          :can-next-page="currentPage < (meta?.last_page || 1)"
          @update:page-index="handlePageChange"
          @update:per-page="handlePerPageChange"
        />
      </div>
    </div>
  </div>
</template>
