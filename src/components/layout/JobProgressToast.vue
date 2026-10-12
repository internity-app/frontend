<script setup lang="ts">
import { useJobStatusPolling } from '@/hooks/System/BackgroundJobs/job.queries';
import { FileUp, FileDown, CheckCircle, XCircle, Loader2, X, Download } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { JobTrackingService } from '@/services/System/BackgroundJobs/job.service';
import { saveDownloadedFile } from '@/lib/download';
import { toast } from '@/lib/toast';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';

const { jobStore } = useJobStatusPolling();

const getProgressWidth = (percent: number) => `${Math.min(100, Math.max(0, percent))}%`;

const handleDownload = async (id: number) => {
  try {
    saveDownloadedFile(await JobTrackingService.downloadExport(id));
  } catch (error) {
    toast.error((error as AxiosError<ApiErrorResponse>).response?.data?.message as string);
  }
};
</script>

<template>
  <div v-if="jobStore.activeJobs.length > 0" class="fixed bottom-4 right-4 z-50 flex flex-col gap-3 w-80 max-w-full px-4 sm:px-0">
    <div 
      v-for="job in jobStore.activeJobs" 
      :key="`${job.type}-${job.id}`"
      class="bg-white rounded-lg shadow-xl border border-slate-200 overflow-hidden relative animate-in slide-in-from-bottom-5"
    >
      <div class="p-4">
        <div class="flex justify-between items-start mb-2">
          <div class="flex items-center gap-2">
            <FileDown v-if="job.type === 'export'" class="w-4 h-4 text-navy-internity" />
            <FileUp v-else class="w-4 h-4 text-navy-internity" />
            <h4 class="text-sm font-bold text-slate-800 line-clamp-1" :title="job.title">{{ job.title }}</h4>
          </div>
          <button @click="jobStore.removeJob(job.id, job.type)" class="text-slate-400 hover:text-slate-600 transition-colors shrink-0">
            <X class="w-4 h-4" />
          </button>
        </div>

        <div v-if="job.status === 'processing'">
          <div class="flex justify-between text-xs text-slate-500 mb-1">
            <span class="flex items-center gap-1"><Loader2 class="w-3 h-3 animate-spin" /> Sedang memproses...</span>
            <span>{{ job.progress }}%</span>
          </div>
          <div class="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
            <div class="bg-teal-internity h-1.5 rounded-full transition-all duration-500" :style="{ width: getProgressWidth(job.progress) }"></div>
          </div>
        </div>

        <div v-else-if="job.status === 'completed'" class="flex items-center justify-between mt-3">
          <div class="flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
            <CheckCircle class="w-4 h-4" />
            Selesai
          </div>
          <Button 
            v-if="job.type === 'export' && (job.details as { download_stream_url?: string })?.download_stream_url" 
            size="sm" 
            variant="outline"
            class="h-7 text-xs border-emerald-200 hover:bg-emerald-50 text-emerald-700"
            @click="handleDownload(job.id)"
          >
            <Download class="w-3 h-3 mr-1" /> Unduh
          </Button>
          <span v-else-if="job.type === 'import'" class="text-xs text-slate-500">
            {{ (job.details as { success_count?: number })?.success_count || 0 }} Berhasil
          </span>
        </div>

        <div v-else-if="job.status === 'failed'" class="mt-2 text-xs font-semibold text-red-600 flex items-center gap-1.5">
          <XCircle class="w-4 h-4" />
          Gagal diproses
        </div>
      </div>
    </div>
  </div>
</template>
