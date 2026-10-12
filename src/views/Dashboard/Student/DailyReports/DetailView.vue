<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRoute } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useStudentDailyReportDetailQuery } from '@/hooks/Student/DailyReports/dailyReport.queries';
import VerifyDailyReportDialog from './_components/VerifyDailyReportDialog.vue';
import {
  getDailyReportStatusVariant,
  getDailyReportPlacementLabel,
  formatReportDate,
  formatReportDateTime,
  formatReportTime,
} from '@/views/Dashboard/School/Reports/DailyReports/_components/dailyReportHelpers';
import { BookOpen, Loader2, ShieldCheck } from 'lucide-vue-next';
import { DAILY_REPORT_STATUS_LABELS } from '@/types/Student/DailyReports/dailyReport';

const route = useRoute();
const authStore = useAuthStore();
const canVerify = computed(() => authStore.hasPermission('validate-daily-reports:approve'));

const reportId = computed(() => Number(route.params.id) || null);
const { data, isLoading } = useStudentDailyReportDetailQuery(reportId);
const report = computed(() => data.value?.data ?? null);

const showVerifyDialog = ref(false);

const textSections = computed(() => {
  if (!report.value) return [];
  return [
    { label: 'Uraian Kegiatan', value: report.value.work_description },
    { label: 'Alat / Perangkat yang Digunakan', value: report.value.tools },
    { label: 'Keterampilan yang Diperoleh', value: report.value.skills },
    { label: 'Kendala', value: report.value.obstacles },
    { label: 'Solusi', value: report.value.solutions },
  ];
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      title="Detail Jurnal Harian"
      :subtitle="report ? formatReportDate(report.report_date) : 'Memuat data jurnal...'"
      backUrl="/dashboard/student/daily-reports"
      :icon="BookOpen"
    >
      <template #action>
        <Button v-if="canVerify && report && report.report_status !== 'Draft'" variant="navy" @click="showVerifyDialog = true">
          <ShieldCheck class="w-4 h-4" />
          Verifikasi
        </Button>
      </template>
    </SubpageHeader>

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <div v-else-if="report" class="bg-white rounded-md border shadow-sm p-6 space-y-6 text-sm">
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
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

      <div v-for="section in textSections" :key="section.label">
        <p class="text-xs text-slate-500">{{ section.label }}</p>
        <p class="whitespace-pre-line text-slate-700">{{ section.value || '-' }}</p>
      </div>

      <div>
        <p class="text-xs text-slate-500 mb-2">Lampiran Foto</p>
        <div v-if="report.attachments.length" class="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
          <a
            v-for="attachment in report.attachments"
            :key="attachment.id"
            :href="attachment.file_path"
            target="_blank"
            rel="noopener noreferrer"
            class="block"
          >
            <img
              :src="attachment.file_path"
              :alt="attachment.file_name || 'Lampiran jurnal'"
              class="h-40 w-full rounded-lg border border-slate-200 bg-slate-100 object-cover"
            />
            <p v-if="attachment.file_name" class="mt-1 truncate text-xs text-slate-500">{{ attachment.file_name }}</p>
          </a>
        </div>
        <p v-else class="text-slate-400">Tidak ada lampiran</p>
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

    <VerifyDailyReportDialog v-if="canVerify" v-model:open="showVerifyDialog" :report="report" />
  </div>
</template>
