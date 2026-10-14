<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { intlLocale } from '@/lib/locale';
import { useAssessmentReportDetailQuery } from '@/hooks/School/Reports/Assessments/assessmentReport.queries';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ClipboardList } from 'lucide-vue-next';
import type { AssessmentReportItem, AssessmentDetail } from '@/types/School/Reports/Assessments/assessmentReport';

const props = defineProps<{
  open: boolean;
  row: AssessmentReportItem | null;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const placementId = computed(() => (props.open ? props.row?.id ?? null : null));
const { data: detail, isLoading } = useAssessmentReportDetailQuery(placementId);
const item = computed<AssessmentReportItem | null>(() => detail.value?.data ?? props.row);

const { t } = useI18n();

const sections = computed(() => [
  { key: 'school', title: t('schoolReports.reports.assessments.detail.schoolAssessment'), detail: item.value?.school_assessment },
  { key: 'company', title: t('schoolReports.reports.assessments.detail.companyAssessment'), detail: item.value?.company_assessment },
]);

const formatScore = (value: number | null | undefined) =>
  value === null || value === undefined ? '-' : value.toLocaleString(intlLocale(), { maximumFractionDigits: 2 });

const templateName = (detail: AssessmentDetail) =>
  detail.school_assessment_template?.name ?? detail.company_assessment_template?.name ?? null;
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-3xl">
      <DialogHeader>
        <DialogTitle class="flex items-center gap-2">
          <ClipboardList class="w-5 h-5 text-teal-600" />
          {{ t('schoolReports.reports.assessments.detailTitle') }}
        </DialogTitle>
        <DialogDescription v-if="item?.student">
          {{ item.student.name || '-' }} ({{ item.student.nis || '-' }}) - {{ item.student.class || '-' }}
        </DialogDescription>
      </DialogHeader>

      <div v-if="item" class="space-y-6 py-2">
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div class="flex flex-col">
            <span class="text-xs text-slate-500">{{ t('schoolReports.reports.assessments.schoolScore') }}</span>
            <span class="text-lg font-bold text-navy-internity">{{ formatScore(item.school_score) }}</span>
          </div>
          <div class="flex flex-col">
            <span class="text-xs text-slate-500">{{ t('schoolReports.reports.assessments.companyScore') }}</span>
            <span class="text-lg font-bold text-navy-internity">{{ formatScore(item.company_score) }}</span>
          </div>
          <div class="flex flex-col">
            <span class="text-xs text-slate-500">{{ t('schoolReports.reports.assessments.finalScore') }}</span>
            <div class="flex items-center gap-2">
              <span class="text-lg font-bold text-navy-internity">{{ formatScore(item.final_score) }}</span>
              <Badge v-if="item.predicate" variant="teal">{{ item.predicate }}</Badge>
            </div>
          </div>
        </div>

        <section
          v-for="section in sections"
          :key="section.key"
          class="space-y-2"
        >
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-bold text-navy-internity">{{ section.title }}</h3>
            <span v-if="section.detail && templateName(section.detail)" class="text-xs text-slate-500">
              {{ templateName(section.detail) }}
            </span>
          </div>

          <p v-if="!section.detail" class="text-sm text-slate-500">{{ t('schoolReports.reports.assessments.detail.noAssessment') }}</p>

          <template v-else>
            <Table v-if="section.detail.scores && section.detail.scores.length">
              <TableHeader>
                <TableRow>
                  <TableHead>{{ t('schoolReports.reports.assessments.detail.component') }}</TableHead>
                  <TableHead class="text-right">{{ t('schoolReports.reports.assessments.detail.weight') }}</TableHead>
                  <TableHead class="text-right">{{ t('schoolReports.reports.assessments.detail.score') }}</TableHead>
                  <TableHead>{{ t('schoolReports.reports.assessments.detail.notesHeader') }}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow v-for="score in section.detail.scores" :key="score.id">
                  <TableCell class="font-medium">{{ score.component_name || '-' }}</TableCell>
                  <TableCell class="text-right">{{ formatScore(score.weight) }}</TableCell>
                  <TableCell class="text-right">{{ formatScore(score.score) }}</TableCell>
                  <TableCell class="text-slate-600">{{ score.notes || '-' }}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
            <p v-else class="text-sm text-slate-500">
              {{ isLoading ? t('schoolReports.reports.assessments.detail.loadingComponents') : t('schoolReports.reports.assessments.detail.componentsUnavailable') }}
            </p>

            <p class="text-sm text-slate-700">
              {{ t('schoolReports.reports.assessments.detail.total') }} <span class="font-bold">{{ formatScore(section.detail.total_score) }}</span>
            </p>
            <p v-if="section.detail.notes" class="text-sm text-slate-600">{{ t('schoolReports.reports.assessments.detail.notes', { notes: section.detail.notes }) }}</p>
          </template>
        </section>
      </div>
    </DialogContent>
  </Dialog>
</template>
