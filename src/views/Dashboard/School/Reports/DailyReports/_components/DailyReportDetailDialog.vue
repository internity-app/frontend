<script setup lang="ts">
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { DAILY_REPORT_STATUS_LABELS } from '@/types/School/Reports/DailyReports/dailyReport';
import type { DailyReport } from '@/types/School/Reports/DailyReports/dailyReport';
import { getDailyReportStatusVariant, getDailyReportPlacementLabel, formatReportDate, formatReportDateTime, formatReportTime } from './dailyReportHelpers';
import { BookOpen } from 'lucide-vue-next';

defineProps<{
  open: boolean;
  report: DailyReport | null;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-2xl max-h-screen overflow-y-auto">
      <DialogHeader>
        <DialogTitle class="flex items-center gap-2">
          <BookOpen class="w-5 h-5 text-teal-600" />
          Detail Jurnal Harian
        </DialogTitle>
        <DialogDescription>
          {{ report ? formatReportDate(report.report_date) : '-' }}
        </DialogDescription>
      </DialogHeader>

      <div v-if="report" class="space-y-4 text-sm">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <p class="text-xs text-slate-500">Siswa</p>
            <p class="font-bold text-navy-internity">{{ report.student_name || '-' }}</p>
            <p class="text-xs text-slate-500">NIS {{ report.nis || '-' }}</p>
          </div>
          <div>
            <p class="text-xs text-slate-500">Kelas / Jurusan</p>
            <p class="font-semibold text-slate-700">{{ report.class_name || '-' }}</p>
            <p class="text-xs text-slate-500">{{ report.major_name || '-' }}</p>
          </div>
          <div>
            <p class="text-xs text-slate-500">Penempatan</p>
            <p class="font-semibold text-slate-700">{{ getDailyReportPlacementLabel(report) }}</p>
          </div>
          <div>
            <p class="text-xs text-slate-500">Guru Pembimbing</p>
            <p class="font-semibold text-slate-700">{{ report.school_supervisor_name || '-' }}</p>
          </div>
          <div>
            <p class="text-xs text-slate-500">Jam Kerja</p>
            <p class="font-semibold text-slate-700">{{ formatReportTime(report.start_time) }} - {{ formatReportTime(report.end_time) }}</p>
          </div>
          <div>
            <p class="text-xs text-slate-500">Status</p>
            <Badge :variant="getDailyReportStatusVariant(report.report_status)">
              {{ report.report_status ? DAILY_REPORT_STATUS_LABELS[report.report_status] : '-' }}
            </Badge>
          </div>
        </div>

        <div>
          <p class="text-xs text-slate-500">Uraian Kegiatan</p>
          <p class="whitespace-pre-line text-slate-700">{{ report.work_description || '-' }}</p>
        </div>
        <div>
          <p class="text-xs text-slate-500">Alat / Perangkat yang Digunakan</p>
          <p class="whitespace-pre-line text-slate-700">{{ report.tools || '-' }}</p>
        </div>
        <div>
          <p class="text-xs text-slate-500">Keterampilan yang Diperoleh</p>
          <p class="whitespace-pre-line text-slate-700">{{ report.skills || '-' }}</p>
        </div>
        <div>
          <p class="text-xs text-slate-500">Kendala</p>
          <p class="whitespace-pre-line text-slate-700">{{ report.obstacles || '-' }}</p>
        </div>
        <div>
          <p class="text-xs text-slate-500">Solusi</p>
          <p class="whitespace-pre-line text-slate-700">{{ report.solutions || '-' }}</p>
        </div>

        <div class="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2">
          <div class="flex items-center gap-2">
            <p class="text-xs font-bold text-slate-500">Verifikasi</p>
            <Badge :variant="report.verified_by ? 'success' : 'secondary'">
              {{ report.verified_by ? 'Terverifikasi' : 'Belum Diverifikasi' }}
            </Badge>
          </div>
          <template v-if="report.verified_by">
            <p class="text-slate-700">Diverifikasi oleh: <span class="font-semibold">{{ report.verifier?.full_name || '-' }}</span></p>
            <p class="text-slate-700">Waktu: {{ formatReportDateTime(report.verified_at) }}</p>
          </template>
          <div v-if="report.feedback">
            <p class="text-xs text-slate-500">Catatan Pembimbing</p>
            <p class="whitespace-pre-line text-slate-700">{{ report.feedback }}</p>
          </div>
        </div>
      </div>
    </DialogContent>
  </Dialog>
</template>
