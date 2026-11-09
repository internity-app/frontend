<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { intlLocale } from '@/lib/locale';
import { getInitials } from '@/lib/display';
import { useAuthStore } from '@/stores/auth';
import { useAssessmentReportDetailQuery } from '@/hooks/School/Reports/Assessments/assessmentReport.queries';
import { useExportStudentSummaryMutation } from '@/hooks/School/Reports/Assessments/assessmentReport.mutations';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DetailCallout,
  DetailEmptyState,
  DetailHero,
  DetailLoading,
  DetailMetaItem,
  DetailPage,
  DetailSection,
  DetailTopBar,
} from '@/components/ui/detail';
import AssessmentScoreEditor from '@/components/assessment/AssessmentScoreEditor.vue';
import { Award, BookOpen, Building2, ClipboardList, Download, GraduationCap, IdCard, Loader2, School, Users } from '@lucide/vue';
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
  <DetailPage>
    <DetailTopBar
      :title="t('schoolReports.reports.assessments.detailTitle')"
      :subtitle="t('schoolReports.reports.assessments.detailSubtitle')"
      back-url="/dashboard/school/reports/assessments"
      :icon="ClipboardList"
    >
      <template v-if="canRead && item?.student" #actions>
        <Button variant="gradientTeal" :disabled="isExporting" @click="exportStudentSummary(item.student.id)">
          <Loader2 v-if="isExporting" class="w-4 h-4 animate-spin" />
          <Download v-else class="w-4 h-4" />
          {{ t('schoolReports.reports.assessments.downloadSummary') }}
        </Button>
      </template>
    </DetailTopBar>

    <DetailLoading v-if="isLoading" />

    <template v-else-if="item">
      <DetailHero
        :title="item.student?.name || '-'"
        :initials="getInitials(item.student?.name)"
      >
        <template #meta>
          <DetailMetaItem :label="t('ui.studentIdentity.nis')" :value="item.student?.nis" :icon="IdCard" />
          <DetailMetaItem :label="t('ui.studentIdentity.class')" :value="item.student?.class" :icon="Users" />
          <DetailMetaItem :label="t('ui.studentIdentity.major')" :value="item.student?.major" :icon="BookOpen" />
          <DetailMetaItem :label="t('schoolReports.reports.assessments.schoolScore')" :value="formatScore(item.school_score)" :icon="School" />
          <DetailMetaItem :label="t('schoolReports.reports.assessments.companyScore')" :value="formatScore(item.company_score)" :icon="Building2" />
          <DetailMetaItem :label="t('schoolReports.reports.assessments.finalScore')" :value="formatScore(item.final_score)" :icon="GraduationCap" />
          <DetailMetaItem :label="t('schoolReports.reports.assessments.predicate')" :icon="Award">
            <Badge v-if="item.predicate" variant="teal">{{ item.predicate }}</Badge>
            <span v-else class="font-normal text-slate-400">-</span>
          </DetailMetaItem>
        </template>
      </DetailHero>

      <DetailEmptyState
        v-if="item.assessments.length === 0"
        :icon="ClipboardList"
        :title="t('schoolReports.reports.assessments.detail.noAssessment')"
      />

      <DetailSection
        v-for="assessment in item.assessments"
        :key="assessment.id"
        :title="assessment.assessment_template?.name || '-'"
        :description="t('schoolReports.reports.assessments.detail.templateDescription')"
        :icon="ClipboardList"
      >
        <div class="space-y-4">
          <AssessmentScoreEditor
            :components="assessment.assessment_template?.components ?? []"
            :editable-sides="[]"
            :entered="{}"
            :stored="storedScores(assessment.scores)"
            :originals="originalScores(assessment.scores)"
          />
          <DetailCallout v-if="assessment.school_notes" variant="info">
            {{ t('schoolReports.reports.assessments.detail.schoolNotes', { notes: assessment.school_notes }) }}
          </DetailCallout>
          <DetailCallout v-if="assessment.company_notes">
            {{ t('schoolReports.reports.assessments.detail.companyNotes', { notes: assessment.company_notes }) }}
          </DetailCallout>
        </div>
      </DetailSection>
    </template>

    <DetailEmptyState
      v-else
      :icon="ClipboardList"
      :title="t('schoolReports.reports.assessments.detail.notFoundTitle')"
      :description="t('schoolReports.reports.assessments.detail.notFoundDescription')"
    />
  </DetailPage>
</template>
