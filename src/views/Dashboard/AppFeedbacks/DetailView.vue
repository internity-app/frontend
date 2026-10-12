<script setup lang="ts">
import { useRoute } from 'vue-router';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { useUserAppFeedbackDetailQuery } from '@/hooks/AppFeedbacks/appFeedback.queries';
import { MessageSquare } from 'lucide-vue-next';

const route = useRoute();
const id = route.params.id as string;

const { data: feedbackData, isLoading } = useUserAppFeedbackDetailQuery(id);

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
  <div class="space-y-6 w-full">
    <SubpageHeader
      title="Detail Umpan Balik"
      subtitle="Lihat rincian laporan dan tanggapan dari administrator."
      backUrl="/dashboard/app-feedbacks"
      :icon="MessageSquare"
    />

    <div v-if="isLoading" class="flex justify-center p-12">
      <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-internity"></div>
    </div>

    <div v-else-if="feedbackData?.data" class="grid grid-cols-1 md:grid-cols-3 gap-6">
      <!-- Main Content -->
      <div class="md:col-span-2 space-y-6">
        <div class="bg-white rounded-md border shadow-sm p-6">
          <div class="flex items-start justify-between gap-4 mb-6">
            <div>
              <h2 class="text-xl font-bold text-navy-internity">{{ feedbackData.data.title }}</h2>
              <p class="text-sm text-slate-500 mt-1">
                Dikirim pada {{ new Date(feedbackData.data.created_at).toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) }}
              </p>
            </div>
            <Badge :variant="getStatusVariant(feedbackData.data.status)" class="uppercase tracking-wider">
              {{ getStatusLabel(feedbackData.data.status) }}
            </Badge>
          </div>

          <div class="space-y-4">
            <div>
              <h3 class="text-sm font-semibold text-slate-700 mb-2">Deskripsi:</h3>
              <div class="p-4 bg-slate-50 rounded-md text-slate-700 whitespace-pre-wrap text-sm leading-relaxed border border-slate-100">
                {{ feedbackData.data.description }}
              </div>
            </div>

            <div v-if="feedbackData.data.screenshot">
              <h3 class="text-sm font-semibold text-slate-700 mb-2">Lampiran Gambar:</h3>
              <a :href="feedbackData.data.screenshot.url" target="_blank" rel="noopener" class="inline-block">
                <img
                  :src="feedbackData.data.screenshot.url"
                  :alt="feedbackData.data.screenshot.original_name"
                  class="max-h-80 rounded-md border border-slate-200 object-contain"
                />
              </a>
              <p class="text-xs text-slate-500 mt-1">{{ feedbackData.data.screenshot.original_name }}</p>
            </div>
          </div>
        </div>

        <div v-if="feedbackData.data.admin_notes" class="bg-teal-50/50 rounded-md border border-teal-100 shadow-sm p-6">
          <h3 class="text-sm font-semibold text-teal-800 mb-3 flex items-center gap-2">
            <MessageSquare class="w-4 h-4" />
            Tanggapan Administrator
          </h3>
          <div class="p-4 bg-white rounded-md text-teal-900 whitespace-pre-wrap text-sm leading-relaxed border border-teal-100 shadow-sm">
            {{ feedbackData.data.admin_notes }}
          </div>
        </div>
      </div>

      <!-- Sidebar -->
      <div class="space-y-6">
        <div class="bg-white rounded-md border shadow-sm p-6">
          <h3 class="font-semibold text-navy-internity mb-4">Informasi Tambahan</h3>
          <dl class="space-y-4">
            <div>
              <dt class="text-xs text-slate-500 mb-1 uppercase tracking-wider">Kategori</dt>
              <dd class="text-sm font-medium capitalize">{{ feedbackData.data.category }}</dd>
            </div>
            <div>
              <dt class="text-xs text-slate-500 mb-1 uppercase tracking-wider">Platform</dt>
              <dd class="text-sm font-medium capitalize">{{ feedbackData.data.client_type }}</dd>
            </div>
            <div>
              <dt class="text-xs text-slate-500 mb-1 uppercase tracking-wider">Terakhir Diperbarui</dt>
              <dd class="text-sm font-medium">
                {{ new Date(feedbackData.data.updated_at).toLocaleDateString('id-ID') }}
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  </div>
</template>
