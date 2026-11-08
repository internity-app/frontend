<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { intlLocale } from '@/lib/locale';
import { useAuthStore } from '@/stores/auth';
import { useAssessmentReportDetailQuery } from '@/hooks/School/Reports/Assessments/assessmentReport.queries';
import { useExportStudentSummaryMutation } from '@/hooks/School/Reports/Assessments/assessmentReport.mutations';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import AssessmentScoreEditor from '@/components/assessment/AssessmentScoreEditor.vue';
import { ClipboardList, Download, Loader2 } from '@lucide/vue';
import type { PlacementAssessment } from '@/types/School/Assessments/assessment';

const { t } = useI18n();
const route = useRoute();
const authStore = useAuthStore();

const canRead = computed(() => authStore.hasPermission('school-assessments:read'));

const placementId = computed(() => Number(route.params.id));
const { data, isLoading } = useAssessmentReportDetailQuery(placementId);
const item = computed(() => data.value?.data ?? null);
const { mutate: exportStudentSummary, isPending: isExporting } = useExportStudentSummaryMutation();

const formatScore = (value: number | null | undefined) =>
  value === null || value === undefined ? '-' : value.toLocaleString(intlLocale(), { maximumFractionDigits: 2 });

const storedScores = (scores: PlacementAssessment['scores']) =>
  Object.fromEntries(scores.map((score) => [score.component_id, score.score]));

const originalScores = (scores: PlacementAssessment['scores']) =>
  Object.fromEntries(scores.filter((score) => score.is_adjusted && score.original_score !== undefined).map((score) => [score.component_id, score.original_score]));
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolReports.reports.assessments.detailTitle')"
      :subtitle="t('schoolReports.reports.assessments.detailSubtitle')"
      back-url="/dashboard/school/reports/assessments"
      :icon="ClipboardList"
    >
      <template v-if="canRead && item?.student" #action>
        <Button variant="tealOutline" :disabled="isExporting" @click="exportStudentSummary(item.student.id)">
          <Loader2 v-if="isExporting" class="w-4 h-4 animate-spin" />
          <Download v-else class="w-4 h-4" />
          {{ t('schoolReports.reports.assessments.downloadSummary') }}
        </Button>
      </template>
    </SubpageHeader>

    <div v-if="isLoading" class="flex items-center justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <div v-else-if="item" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <div v-if="item.student" class="flex flex-col pb-6 border-b border-slate-100">
        <span class="font-bold text-navy-internity">{{ item.student.name || '-' }}</span>
        <span class="text-xs text-slate-500">{{ item.student.nis || '-' }} - {{ item.student.class || '-' }}</span>
      </div>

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

      <p v-if="item.assessments.length === 0" class="text-sm text-slate-500">{{ t('schoolReports.reports.assessments.detail.noAssessment') }}</p>

      <section v-for="assessment in item.assessments" :key="assessment.id" class="space-y-3">
        <h3 class="text-sm font-bold text-navy-internity">{{ assessment.assessment_template?.name || '-' }}</h3>
        <AssessmentScoreEditor
          :components="assessment.assessment_template?.components ?? []"
          :editable-sides="[]"
          :entered="{}"
          :stored="storedScores(assessment.scores)"
          :originals="originalScores(assessment.scores)"
        />
        <p v-if="assessment.school_notes" class="text-sm text-slate-600">{{ t('schoolReports.reports.assessments.detail.schoolNotes', { notes: assessment.school_notes }) }}</p>
        <p v-if="assessment.company_notes" class="text-sm text-slate-600">{{ t('schoolReports.reports.assessments.detail.companyNotes', { notes: assessment.company_notes }) }}</p>
      </section>
    </div>
  </div>
</template>
