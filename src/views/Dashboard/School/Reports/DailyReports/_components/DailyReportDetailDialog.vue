<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import type { DailyReport, DailyReportStatus } from '@/types/School/Reports/DailyReports/dailyReport';
import { formatClock, formatDateLong, formatDateTimeShort } from '@/lib/date';
import { getDailyReportStatusVariant, getDailyReportPlacementLabel } from './dailyReportHelpers';
import { BookOpen } from '@lucide/vue';

defineProps<{
  open: boolean;
  report: DailyReport | null;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const { t, te } = useI18n();

const statusLabel = (status: DailyReportStatus | null): string => {
  if (!status) return '-';
  const key = `schoolReports.dailyReports.statusLabels.${status}`;
  return te(key) ? t(key) : status;
};
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-2xl">
      <DialogHeader>
        <DialogTitle class="flex items-center gap-2">
          <BookOpen class="w-5 h-5 text-teal-600" />
          {{ t('schoolReports.dailyReports.detail.title') }}
        </DialogTitle>
        <DialogDescription>
          {{ report ? formatDateLong(report.report_date) : '-' }}
        </DialogDescription>
      </DialogHeader>

      <div v-if="report" class="space-y-4 text-sm">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <p class="text-xs text-slate-500">{{ t('schoolReports.shared.student') }}</p>
            <p class="font-bold text-navy-internity">{{ report.student_name || '-' }}</p>
            <p class="text-xs text-slate-500">{{ t('schoolReports.dailyReports.detail.nis', { nis: report.nis || '-' }) }}</p>
          </div>
          <div>
            <p class="text-xs text-slate-500">{{ t('ui.studentIdentity.class') }}</p>
            <p class="font-semibold text-slate-700">{{ report.class_name || '-' }}</p>
          </div>
          <div>
            <p class="text-xs text-slate-500">{{ t('ui.studentIdentity.major') }}</p>
            <p class="font-semibold text-slate-700">{{ report.major_name || '-' }}</p>
          </div>
          <div>
            <p class="text-xs text-slate-500">{{ t('schoolReports.shared.placement') }}</p>
            <p class="font-semibold text-slate-700">{{ getDailyReportPlacementLabel(report) }}</p>
          </div>
          <div>
            <p class="text-xs text-slate-500">{{ t('schoolReports.shared.supervisor') }}</p>
            <p class="font-semibold text-slate-700">{{ report.school_supervisor_name || '-' }}</p>
          </div>
          <div>
            <p class="text-xs text-slate-500">{{ t('schoolReports.dailyReports.detail.workHours') }}</p>
            <p class="font-semibold text-slate-700">{{ formatClock(report.start_time) }} - {{ formatClock(report.end_time) }}</p>
          </div>
          <div>
            <p class="text-xs text-slate-500">{{ t('schoolReports.shared.status') }}</p>
            <Badge :variant="getDailyReportStatusVariant(report.report_status)">
              {{ statusLabel(report.report_status) }}
            </Badge>
          </div>
        </div>

        <div>
          <p class="text-xs text-slate-500">{{ t('schoolReports.dailyReports.detail.activity') }}</p>
          <p class="whitespace-pre-line text-slate-700">{{ report.work_description || '-' }}</p>
        </div>
        <div>
          <p class="text-xs text-slate-500">{{ t('schoolReports.dailyReports.detail.tools') }}</p>
          <p class="whitespace-pre-line text-slate-700">{{ report.tools || '-' }}</p>
        </div>
        <div>
          <p class="text-xs text-slate-500">{{ t('schoolReports.dailyReports.detail.skills') }}</p>
          <p class="whitespace-pre-line text-slate-700">{{ report.skills || '-' }}</p>
        </div>
        <div>
          <p class="text-xs text-slate-500">{{ t('schoolReports.dailyReports.detail.obstacles') }}</p>
          <p class="whitespace-pre-line text-slate-700">{{ report.obstacles || '-' }}</p>
        </div>
        <div>
          <p class="text-xs text-slate-500">{{ t('schoolReports.dailyReports.detail.solutions') }}</p>
          <p class="whitespace-pre-line text-slate-700">{{ report.solutions || '-' }}</p>
        </div>

        <div class="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2">
          <div class="flex items-center gap-2">
            <p class="text-xs font-bold text-slate-500">{{ t('schoolReports.dailyReports.detail.verification') }}</p>
            <Badge :variant="report.verified_by ? 'success' : 'warning'">
              {{ report.verified_by ? t('schoolReports.dailyReports.verified') : t('schoolReports.dailyReports.detail.notVerified') }}
            </Badge>
          </div>
          <template v-if="report.verified_by">
            <p class="text-slate-700">{{ t('schoolReports.dailyReports.detail.verifiedBy') }} <span class="font-semibold">{{ report.verifier?.full_name || '-' }}</span></p>
            <p class="text-slate-700">{{ t('schoolReports.dailyReports.detail.time', { time: formatDateTimeShort(report.verified_at) }) }}</p>
          </template>
          <div v-if="report.feedback">
            <p class="text-xs text-slate-500">{{ t('schoolReports.dailyReports.detail.supervisorNote') }}</p>
            <p class="whitespace-pre-line text-slate-700">{{ report.feedback }}</p>
          </div>
        </div>
      </div>
    </DialogContent>
  </Dialog>
</template>
