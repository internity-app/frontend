<script setup lang="ts">
import { confirmThen } from '@/lib/confirm';
import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatDateTime } from '@/lib/date';
import { useNotificationsQuery } from '@/hooks/Notifications/notification.queries';
import { useBatchReadMutation, useBatchDeleteMutation, useDeleteNotificationMutation, useMarkAsReadMutation } from '@/hooks/Notifications/notification.mutations';
import { useNotificationNavigation } from '@/composables/Notifications/useNotificationNavigation';
import { useAuthStore } from '@/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import { useTabQuery } from '@/composables/Common/useTabQuery';
import { Bell, Trash2, CheckCheck, Loader2, ChevronRight, ExternalLink } from '@lucide/vue';
import { extractNotificationLinks, stripNotificationLinks } from '@/lib/notification';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import PageHeader from '@/components/ui/PageHeader.vue';

const { t } = useI18n();
const authStore = useAuthStore();
const canUpdate = computed(() => authStore.hasPermission('auth:update'));
const { handleNotificationClick: navigateToTarget } = useNotificationNavigation();
const activeTab = useTabQuery<'all' | 'unread'>(() => ['all', 'unread']);
const { pageIndex: currentPage, perPage, resetPage, handlePageChange: setPage } = usePagination();

const filters = computed(() => ({
  page: currentPage.value,
  per_page: perPage.value,
  is_read: activeTab.value === 'unread' ? false : undefined,
}));

const { data: notificationsData, isLoading, isFetching } = useNotificationsQuery(filters);
const notifications = computed(() => notificationsData.value?.data?.data || []);
const meta = computed(() => notificationsData.value?.data?.meta);

const selectedIds = ref<number[]>([]);

const selectTab = (tab: 'all' | 'unread') => {
  activeTab.value = tab;
  resetPage();
  selectedIds.value = [];
};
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
const { mutate: batchRead, isPending: isBatchReading } = useBatchReadMutation();
const { mutate: batchDelete, isPending: isBatchDeleting } = useBatchDeleteMutation();
const { mutate: deleteNotification } = useDeleteNotificationMutation();

const handleMarkAsRead = (id: number) => {
  markAsRead(id);
};

const handleDelete = (id: number) => {
  confirmThen({ title: t('notifications.confirmTitle'), message: t('notifications.confirmDelete') }, () => deleteNotification(id));
};

const handleBatchRead = () => {
  if (selectedIds.value.length === 0) return;
  batchRead({ notification_ids: selectedIds.value });
  selectedIds.value = [];
};

const handleBatchDelete = () => {
  if (selectedIds.value.length === 0) return;
  confirmThen({ title: t('notifications.confirmTitle'), message: t('notifications.confirmBatchDelete', { count: selectedIds.value.length }) }, () => {
    batchDelete({ notification_ids: selectedIds.value });
    selectedIds.value = [];
  });
};

const handlePageChange = (newPage: number) => {
  setPage(newPage);
  selectedIds.value = [];
};

const formatDate = (dateStr: string | null) => {
  if (!dateStr) return '-';
  if (isNaN(new Date(dateStr).getTime())) return '-';
  return formatDateTime(dateStr);
};
</script>

<template>
  <div class="space-y-6 animate-in fade-in duration-200">
    <PageHeader
      :title="t('notifications.title')"
      :subtitle="t('notifications.subtitle')"
      :icon="Bell"
    />

    <div class="rounded-lg border border-slate-200 bg-white overflow-hidden shadow-sm">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between p-4 border-b border-slate-200 bg-slate-50 gap-4">
        <div class="flex items-center space-x-1 bg-white p-1 rounded-md border border-slate-200 self-start">
          <Button :variant="activeTab === 'all' ? 'secondary' : 'ghost'" size="sm" @click="selectTab('all')">
            {{ t('notifications.tabs.all') }}
          </Button>
          <Button :variant="activeTab === 'unread' ? 'secondary' : 'ghost'" size="sm" @click="selectTab('unread')">
            {{ t('notifications.tabs.unread') }}
          </Button>
        </div>

        <div class="flex items-center gap-2" v-if="canUpdate && selectedIds.length > 0">
          <span class="text-sm font-semibold text-slate-500">{{ t('notifications.selected', { count: selectedIds.length }) }}</span>
          <Button variant="tealOutline" size="sm" @click="handleBatchRead" :disabled="isBatchReading" class="gap-1.5">
            <CheckCheck :size="14" />
            {{ t('notifications.markRead') }}
          </Button>
          <Button variant="destructive" size="sm" @click="handleBatchDelete" :disabled="isBatchDeleting" class="gap-1.5">
            <Trash2 :size="14" />
            {{ t('notifications.delete') }}
          </Button>
        </div>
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
              notif.is_read ? 'bg-white' : 'bg-slate-50/80 border-l-4 border-l-teal-internity'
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
                <h4 :class="['text-sm sm:text-base font-bold line-clamp-1 group-hover:text-teal-internity transition-colors', notif.is_read ? 'text-slate-700' : 'text-navy-internity']">
                  {{ notif.title }}
                </h4>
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
                  variant="tealOutline"
                  size="xs"
                >
                  <a :href="link.href" target="_blank" rel="noopener noreferrer">
                    <ExternalLink class="size-3.5" />
                    {{ link.label }}
                  </a>
                </Button>
              </div>

              <div class="flex items-center justify-between">
                <div v-if="canUpdate" class="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity" @click.stop>
                  <Button 
                    v-if="!notif.is_read" 
                    variant="tealOutline"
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
                <div class="text-xs font-semibold text-teal-internity opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 ml-auto">
                  <span>{{ t('notifications.openModule') }}</span>
                  <ChevronRight :size="14" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div v-if="meta && meta.last_page > 1" class="p-4 border-t border-slate-200 flex items-center justify-between bg-slate-50">
        <i18n-t keypath="notifications.showing" tag="span" scope="global" class="text-sm font-medium text-slate-500">
          <template #from><span class="text-navy-internity font-bold">{{ meta.from }}</span></template>
          <template #to><span class="text-navy-internity font-bold">{{ meta.to }}</span></template>
          <template #total><span class="text-navy-internity font-bold">{{ meta.total }}</span></template>
        </i18n-t>
        <div class="flex gap-1">
          <Button 
            variant="outline" 
            size="sm" 
            :disabled="currentPage === 1 || isFetching"
            @click="handlePageChange(currentPage - 1)"
          >
            {{ t('notifications.previous') }}
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            :disabled="currentPage === meta.last_page || isFetching"
            @click="handlePageChange(currentPage + 1)"
          >
            {{ t('notifications.next') }}
          </Button>
        </div>
      </div>
    </div>
  </div>
</template>
