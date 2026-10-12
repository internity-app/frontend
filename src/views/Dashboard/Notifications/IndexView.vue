<script setup lang="ts">
import { confirmDialog } from '@/lib/confirm';
import { ref, computed } from 'vue';
import { useNotificationsQuery } from '@/hooks/Notifications/notification.queries';
import { useBatchReadMutation, useBatchDeleteMutation, useDeleteNotificationMutation, useMarkAsReadMutation } from '@/hooks/Notifications/notification.mutations';
import { Bell, Trash2, CheckCheck, Loader2 } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import PageHeader from '@/components/ui/PageHeader.vue';

const activeTab = ref<'all' | 'unread'>('all');
const currentPage = ref(1);
const perPage = ref(10);

const filters = computed(() => ({
  page: currentPage.value,
  per_page: perPage.value,
  is_read: activeTab.value === 'unread' ? false : undefined,
}));

const { data: notificationsData, isLoading, isFetching } = useNotificationsQuery(filters);
const notifications = computed(() => notificationsData.value?.data?.data || []);
const meta = computed(() => notificationsData.value?.data?.meta);

const selectedIds = ref<number[]>([]);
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

const handleDelete = async (id: number) => {
  if (await confirmDialog({ title: 'Konfirmasi', message: 'Apakah Anda yakin ingin menghapus notifikasi ini?' })) {
    deleteNotification(id);
  }
};

const handleBatchRead = () => {
  if (selectedIds.value.length === 0) return;
  batchRead({ notification_ids: selectedIds.value });
  selectedIds.value = [];
};

const handleBatchDelete = async () => {
  if (selectedIds.value.length === 0) return;
  if (await confirmDialog({ title: 'Konfirmasi', message: `Apakah Anda yakin ingin menghapus ${selectedIds.value.length} notifikasi yang dipilih?` })) {
    batchDelete({ notification_ids: selectedIds.value });
    selectedIds.value = [];
  }
};

const handlePageChange = (newPage: number) => {
  currentPage.value = newPage;
  selectedIds.value = [];
};

const formatDate = (dateStr: string | null) => {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
};
</script>

<template>
  <div class="space-y-6 animate-in fade-in duration-200">
    <PageHeader
      title="Manajemen Notifikasi"
      subtitle="Kelola semua notifikasi sistem Anda. Tandai sebagai telah dibaca atau hapus notifikasi yang tidak diperlukan."
      :icon="Bell"
    />

    <div class="rounded-lg border border-slate-200 bg-white overflow-hidden shadow-sm">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between p-4 border-b border-slate-200 bg-slate-50 gap-4">
        <div class="flex items-center space-x-1 bg-white p-1 rounded-md border border-slate-200 self-start">
          <button
            @click="activeTab = 'all'; currentPage = 1; selectedIds = []"
            :class="[
              'px-4 py-1.5 text-sm font-semibold rounded-sm transition-colors cursor-pointer',
              activeTab === 'all' ? 'bg-slate-100 text-navy-internity shadow-sm' : 'text-slate-500 hover:text-navy-internity hover:bg-slate-50'
            ]"
          >
            Semua
          </button>
          <button
            @click="activeTab = 'unread'; currentPage = 1; selectedIds = []"
            :class="[
              'px-4 py-1.5 text-sm font-semibold rounded-sm transition-colors cursor-pointer',
              activeTab === 'unread' ? 'bg-slate-100 text-navy-internity shadow-sm' : 'text-slate-500 hover:text-navy-internity hover:bg-slate-50'
            ]"
          >
            Belum Dibaca
          </button>
        </div>

        <div class="flex items-center gap-2" v-if="selectedIds.length > 0">
          <span class="text-sm font-semibold text-slate-500">{{ selectedIds.length }} dipilih</span>
          <Button variant="outline" size="sm" @click="handleBatchRead" :disabled="isBatchReading" class="gap-1.5 border-teal-internity text-teal-internity hover:bg-teal-50">
            <CheckCheck :size="14" />
            Tandai Dibaca
          </Button>
          <Button variant="destructive" size="sm" @click="handleBatchDelete" :disabled="isBatchDeleting" class="gap-1.5">
            <Trash2 :size="14" />
            Hapus
          </Button>
        </div>
      </div>

      <div class="p-0">
        <div v-if="isLoading" class="flex flex-col items-center justify-center py-12 text-slate-500">
          <Loader2 :size="32" class="animate-spin mb-4 text-teal-internity" />
          <p class="text-sm font-medium">Memuat notifikasi...</p>
        </div>
        
        <div v-else-if="notifications.length === 0" class="flex flex-col items-center justify-center py-16 text-slate-400">
          <Bell :size="48" class="mb-4 text-slate-200" />
          <h3 class="text-lg font-bold text-slate-500 mb-1">Tidak Ada Notifikasi</h3>
          <p class="text-sm text-center">Belum ada notifikasi di kategori ini.</p>
        </div>

        <div v-else class="divide-y divide-slate-100 relative">
          <div v-if="isFetching" class="absolute inset-0 bg-white/50 z-10 flex items-center justify-center backdrop-blur-sm">
            <Loader2 :size="24" class="animate-spin text-teal-internity" />
          </div>

          <div class="flex items-center p-4 bg-slate-50/50">
            <input 
              type="checkbox"
              :checked="isAllSelected" 
              @change="(e) => toggleSelectAll((e.target as HTMLInputElement).checked)" 
              id="select-all"
              class="mr-4 w-4 h-4 rounded border-slate-300 text-teal-internity focus:ring-teal-internity cursor-pointer"
            />
            <label for="select-all" class="text-sm font-semibold text-slate-600 cursor-pointer">Pilih Semua di Halaman Ini</label>
          </div>

          <div 
            v-for="notif in notifications" 
            :key="notif.id"
            :class="[
              'p-4 flex gap-4 transition-colors hover:bg-slate-50 group',
              notif.is_read ? 'bg-white' : 'bg-slate-50/80 border-l-4 border-l-teal-internity'
            ]"
          >
            <div class="pt-1 shrink-0">
              <input 
                type="checkbox"
                :checked="selectedIds.includes(Number(notif.id))" 
                @change="() => toggleSelection(Number(notif.id))" 
                class="w-4 h-4 rounded border-slate-300 text-teal-internity focus:ring-teal-internity cursor-pointer mt-1"
              />
            </div>
            
            <div class="flex-1 min-w-0">
              <div class="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-1 mb-1.5">
                <h4 :class="['text-sm sm:text-base font-bold line-clamp-1', notif.is_read ? 'text-slate-700' : 'text-navy-internity']">
                  {{ notif.title }}
                </h4>
                <Badge variant="outline" class="whitespace-nowrap self-start text-slate-500">
                  {{ formatDate(notif.created_at) }}
                </Badge>
              </div>
              <p :class="['text-sm leading-relaxed mb-3', notif.is_read ? 'text-slate-500' : 'text-slate-600 font-medium']">
                {{ notif.content }}
              </p>
              
              <div class="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button 
                  v-if="!notif.is_read" 
                  variant="ghost" 
                  size="sm" 
                  @click="handleMarkAsRead(Number(notif.id))"
                  class="h-7 text-xs font-semibold text-teal-internity hover:bg-teal-50 px-2"
                >
                  Tandai Dibaca
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  @click="handleDelete(Number(notif.id))"
                  class="h-7 text-xs font-semibold text-red-500 hover:bg-red-50 hover:text-red-600 px-2"
                >
                  Hapus
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <!-- Pagination -->
      <div v-if="meta && meta.last_page > 1" class="p-4 border-t border-slate-200 flex items-center justify-between bg-slate-50">
        <span class="text-sm font-medium text-slate-500">
          Menampilkan <span class="text-navy-internity font-bold">{{ meta.from }}</span> - <span class="text-navy-internity font-bold">{{ meta.to }}</span> dari <span class="text-navy-internity font-bold">{{ meta.total }}</span>
        </span>
        <div class="flex gap-1">
          <Button 
            variant="outline" 
            size="sm" 
            :disabled="currentPage === 1 || isFetching"
            @click="handlePageChange(currentPage - 1)"
          >
            Sebelumnya
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            :disabled="currentPage === meta.last_page || isFetching"
            @click="handlePageChange(currentPage + 1)"
          >
            Selanjutnya
          </Button>
        </div>
      </div>
    </div>
  </div>
</template>
