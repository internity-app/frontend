<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Award, Building2, CalendarRange, ClipboardCheck, ListChecks, NotebookPen } from '@lucide/vue';
import AssessmentScoreEditor from '@/components/shared/assessment/AssessmentScoreEditor.vue';
import { Badge } from '@/components/ui/badge';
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
import { useCompanyAssessmentDetailQuery } from '@/hooks/Company/Assessments/assessment.queries';
import { formatDateTime } from '@/lib/date';
import { formatScore, getInitials, getScoreVariant } from '@/lib/display';

const { t } = useI18n();
const route = useRoute();

const assessmentId = computed(() => Number(route.params.id));
const { data, isLoading } = useCompanyAssessmentDetailQuery(assessmentId);
const detail = computed(() => data.value?.data ?? null);
const companyComponents = computed(() => (detail.value?.assessment_template?.components ?? []).filter((component) => component.assessor === 'company'));
const stored = computed(() => Object.fromEntries((detail.value?.scores ?? []).map((item) => [item.component_id, item.score])));
const student = computed(() => detail.value?.internship_placement?.student ?? null);
const companyScoreText = computed(() => formatScore(detail.value?.company_score));
</script>

<template>
  <DetailPage>
    <DetailTopBar
      :title="t('assessment.company.detail.title')"
      :subtitle="t('assessment.company.detail.subtitle')"
      back-url="/dashboard/company/assessments"
      :icon="ClipboardCheck"
    />

    <DetailLoading v-if="isLoading" />

    <template v-else-if="detail">
      <DetailHero
        :title="student?.full_name || '-'"
        :subtitle="t('assessment.detail.nis', { value: student?.student_number || '-' })"
        :initials="getInitials(student?.full_name)"
      >
        <template #badges>
          <Badge :variant="getScoreVariant(detail.company_score)">
            {{ t('assessment.company.detail.companyScore') }}: {{ companyScoreText }}
          </Badge>
        </template>
        <template #meta>
          <DetailMetaItem :label="t('assessment.company.detail.template')" :value="detail.assessment_template?.name" :icon="ListChecks" />
          <DetailMetaItem :label="t('assessment.company.detail.company')" :value="detail.internship_placement?.company?.name" :icon="Building2" />
          <DetailMetaItem :label="t('assessment.company.detail.submittedAt')" :value="formatDateTime(detail.created_at)" :icon="CalendarRange" />
          <DetailMetaItem :label="t('assessment.company.detail.updatedAt')" :value="formatDateTime(detail.updated_at)" :icon="CalendarRange" />
        </template>
      </DetailHero>

      <DetailSection
        :title="t('assessment.company.detail.scoresTitle')"
        :description="t('assessment.company.detail.scoresDescription')"
        :icon="Award"
      >
        <AssessmentScoreEditor
          :components="companyComponents"
          :editable-sides="[]"
          :entered="{}"
          :stored="stored"
          :summary="{ school: detail.school_score, company: detail.company_score, total: detail.company_score }"
        />
      </DetailSection>

      <DetailSection
        :title="t('assessment.detail.notes')"
        :description="t('assessment.company.detail.notesDescription')"
        :icon="NotebookPen"
      >
        <DetailCallout v-if="detail.company_notes">{{ detail.company_notes }}</DetailCallout>
        <p v-else class="text-sm text-slate-400">-</p>
      </DetailSection>
    </template>

    <DetailEmptyState
      v-else
      :icon="ClipboardCheck"
      :title="t('assessment.company.detail.notFoundTitle')"
      :description="t('assessment.company.detail.notFoundDescription')"
    />
  </DetailPage>
</template>
