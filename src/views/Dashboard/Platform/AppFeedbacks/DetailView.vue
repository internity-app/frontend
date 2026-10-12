<script setup lang="ts">
import { useRoute } from 'vue-router';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { useAppFeedbackDetailQuery } from '@/hooks/Platform/AppFeedbacks/appFeedback.queries';
import { MessageSquare } from 'lucide-vue-next';

const route = useRoute();
const id = route.params.id as string;

const { data: feedbackData, isLoading } = useAppFeedbackDetailQuery(id);

const getStatusLabel = (status: string): string => {
  switch (status) {
    case 'pending': return 'Menunggu';
    case 'in_investigation': return 'Dalam Investigasi';
    case 'resolved': return 'Selesai';
    case 'rejected': return 'Ditolak';
    default: return status;
  }
};

const getStatusVariant = (s: string): BadgeVariants['variant'] => {
  switch (s) {
    case 'pending': return 'warning';
    case 'in_investigation': return 'teal';
    case 'resolved': return 'success';
    case 'rejected': return 'destructive';
    default: return 'outline';
  }
};
</script>

<template>
  <div class="space-y-6">
    <SubpageHeader
      title="Detail Umpan Balik"
      subtitle="Lihat informasi lengkap tentang laporan pengguna."
      back-url="/dashboard/platform/app-feedbacks"
      :icon="MessageSquare"
    />

    <div v-if="isLoading" class="flex justify-center p-8">
      <span class="text-muted-foreground">Memuat detail...</span>
    </div>

    <div v-else-if="feedbackData?.data" class="space-y-6">
      <div class="bg-card border rounded-lg p-6 space-y-6">
        <div class="flex items-center justify-between">
          <h3 class="text-lg font-medium">Informasi Laporan</h3>
          <Badge :variant="getStatusVariant(feedbackData.data.status)">{{ getStatusLabel(feedbackData.data.status) }}</Badge>
        </div>
        
        <div class="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span class="text-muted-foreground block mb-1">Pengguna</span>
            <span class="font-medium">{{ feedbackData.data.user?.full_name || 'Anonim' }}</span>
          </div>
          <div>
            <span class="text-muted-foreground block mb-1">Kategori</span>
            <span class="font-medium">{{ feedbackData.data.category }}</span>
          </div>
          <div>
            <span class="text-muted-foreground block mb-1">Tipe Klien</span>
            <span class="font-medium">{{ feedbackData.data.client_type }}</span>
          </div>
          <div>
            <span class="text-muted-foreground block mb-1">Tanggal Dibuat</span>
            <span class="font-medium">{{ new Date(feedbackData.data.created_at).toLocaleString() }}</span>
          </div>
        </div>

        <div>
          <span class="text-muted-foreground block mb-2 text-sm">Judul</span>
          <div class="p-4 bg-muted/50 rounded-md border text-sm">{{ feedbackData.data.title }}</div>
        </div>

        <div>
          <span class="text-muted-foreground block mb-2 text-sm">Pesan</span>
          <div class="p-4 bg-muted/50 rounded-md border text-sm whitespace-pre-wrap">{{ feedbackData.data.description }}</div>
        </div>

        <div v-if="feedbackData.data.screenshot">
          <span class="text-muted-foreground block mb-2 text-sm">Lampiran Gambar</span>
          <a :href="feedbackData.data.screenshot.url" target="_blank" rel="noopener" class="inline-block">
            <img
              :src="feedbackData.data.screenshot.url"
              :alt="feedbackData.data.screenshot.original_name"
              class="max-h-80 rounded-md border object-contain"
            />
          </a>
          <p class="text-xs text-muted-foreground mt-1">{{ feedbackData.data.screenshot.original_name }}</p>
        </div>
        
        <div v-if="feedbackData.data.admin_notes">
          <span class="text-muted-foreground block mb-2 text-sm">Catatan Admin</span>
          <div class="p-4 bg-muted/50 rounded-md border text-sm whitespace-pre-wrap">{{ feedbackData.data.admin_notes }}</div>
        </div>

        <div v-if="feedbackData.data.device_info">
          <span class="text-muted-foreground block mb-2 text-sm">Informasi Perangkat</span>
          <pre class="p-4 bg-muted/50 rounded-md border text-xs overflow-x-auto">{{ JSON.stringify(feedbackData.data.device_info, null, 2) }}</pre>
        </div>
      </div>
    </div>
  </div>
</template>

