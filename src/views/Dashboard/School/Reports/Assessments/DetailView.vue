<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatScore, getInitials } from '@/lib/display';
import { useAuthStore } from '@/lib/stores/auth';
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
import AssessmentScoreEditor from '@/components/shared/assessment/AssessmentScoreEditor.vue';
import { Award, BookOpen, Building2, ClipboardList, Download, GraduationCap, IdCard, Loader2, NotebookPen, School, Users } from '@lucide/vue';
import type { PlacementAssessment } from '@/types/School/Assessments/assessment';

const { t } = useI18n();
const route = useRoute();
const authStore = useAuthStore();

const canRead = computed(() => authStore.hasPermission('school-assessments:read'));

const placementId = computed(() => Number(route.params.id));
const { data, isLoading } = useAssessmentReportDetailQuery(placementId);
const item = computed(() => data.value?.data ?? null);
const { mutate: exportStudentSummary, isPending: isExporting } = useExportStudentSummaryMutation();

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

      <template v-for="assessment in item.assessments" :key="assessment.id">
        <DetailSection
          :title="assessment.assessment_template?.name || '-'"
          :description="t('schoolReports.reports.assessments.detail.templateDescription')"
          :icon="Award"
        >
          <AssessmentScoreEditor
            :components="assessment.assessment_template?.components ?? []"
            :editable-sides="[]"
            :entered="{}"
            :stored="storedScores(assessment.scores)"
            :originals="originalScores(assessment.scores)"
            :summary="{ school: assessment.school_score, company: assessment.company_score, total: assessment.total_score }"
          />
        </DetailSection>

        <DetailSection
          v-if="assessment.school_notes || assessment.company_notes"
          :title="t('assessment.detail.notes')"
          :icon="NotebookPen"
        >
          <div
            class="grid grid-cols-1 gap-4"
            :class="assessment.school_notes && assessment.company_notes ? 'md:grid-cols-2' : ''"
          >
            <DetailCallout v-if="assessment.school_notes" variant="info" :title="t('assessment.school.detail.schoolNotes')">
              {{ assessment.school_notes }}
            </DetailCallout>
            <DetailCallout v-if="assessment.company_notes" :title="t('assessment.school.detail.companyNotes')">
              {{ assessment.company_notes }}
            </DetailCallout>
          </div>
        </DetailSection>
      </template>
    </template>

    <DetailEmptyState
      v-else
      :icon="ClipboardList"
      :title="t('schoolReports.reports.assessments.detail.notFoundTitle')"
      :description="t('schoolReports.reports.assessments.detail.notFoundDescription')"
    />
  </DetailPage>
</template>
