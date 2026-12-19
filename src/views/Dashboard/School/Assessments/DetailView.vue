<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Award, Building2, CalendarRange, ClipboardCheck, Edit, ListChecks, NotebookPen } from '@lucide/vue';
import AssessmentScoreEditor from '@/components/shared/assessment/AssessmentScoreEditor.vue';
import InfoNote from '@/components/shared/InfoNote.vue';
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
import { useAssessmentDetailQuery } from '@/hooks/School/Assessments/assessment.queries';
import { useAuthStore } from '@/lib/stores/auth';
import { formatDateTime } from '@/lib/date';
import { formatScore, getInitials, getScoreVariant } from '@/lib/display';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const assessmentId = computed(() => Number(route.params.id));
const { data, isLoading } = useAssessmentDetailQuery(assessmentId);
const detail = computed(() => data.value?.data ?? null);
const student = computed(() => detail.value?.internship_placement?.student ?? null);
const canCorrect = computed(() => authStore.hasPermission('school-assessments:update') && !detail.value?.is_locked);

const stored = computed(() => Object.fromEntries((detail.value?.scores ?? []).map((score) => [score.component_id, score.score])));
const originals = computed(() => Object.fromEntries(
  (detail.value?.scores ?? [])
    .filter((score) => score.is_adjusted && score.original_score !== undefined)
    .map((score) => [score.component_id, score.original_score]),
));
</script>

<template>
  <DetailPage>
    <DetailTopBar
      :title="t('assessment.school.detail.title')"
      :subtitle="t('assessment.school.detail.subtitle')"
      back-url="/dashboard/school/assessments"
      :icon="ClipboardCheck"
    >
      <template v-if="canCorrect" #actions>
        <Button variant="navy" @click="router.push({ name: 'school.assessments.edit', params: { id: assessmentId } })">
          <Edit class="w-4 h-4" />
          {{ t('assessment.school.index.correct') }}
        </Button>
      </template>
    </DetailTopBar>

    <DetailLoading v-if="isLoading" />

    <template v-else-if="detail">
      <DetailHero
        :title="student?.full_name || '-'"
        :subtitle="t('assessment.detail.nis', { value: student?.student_number || '-' })"
        :initials="getInitials(student?.full_name)"
      >
        <template #badges>
          <Badge :variant="getScoreVariant(detail.total_score)">
            {{ t('assessment.school.detail.totalScore') }}: {{ formatScore(detail.total_score) }}
          </Badge>
        </template>
        <template #meta>
          <DetailMetaItem :label="t('assessment.school.detail.template')" :value="detail.assessment_template?.name" :icon="ListChecks" />
          <DetailMetaItem :label="t('assessment.school.detail.company')" :value="detail.internship_placement?.company?.name" :icon="Building2" />
          <DetailMetaItem :label="t('assessment.school.detail.submittedAt')" :value="formatDateTime(detail.created_at)" :icon="CalendarRange" />
          <DetailMetaItem :label="t('assessment.school.detail.updatedAt')" :value="formatDateTime(detail.updated_at)" :icon="CalendarRange" />
        </template>
      </DetailHero>

      <InfoNote v-if="detail.is_locked" variant="warning">
        {{ t('assessment.notice.locked') }}
      </InfoNote>

      <DetailSection
        :title="t('assessment.school.detail.scoresTitle')"
        :description="t('assessment.school.detail.scoresDescription')"
        :icon="Award"
      >
        <AssessmentScoreEditor
          :components="detail.assessment_template?.components ?? []"
          :editable-sides="[]"
          :entered="{}"
          :stored="stored"
          :originals="originals"
          :summary="{ school: detail.school_score, company: detail.company_score, total: detail.total_score }"
        />
      </DetailSection>

      <DetailSection :title="t('assessment.detail.notes')" :icon="NotebookPen">
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <DetailCallout variant="info" :title="t('assessment.school.detail.schoolNotes')">
            {{ detail.school_notes || '-' }}
          </DetailCallout>
          <DetailCallout :title="t('assessment.school.detail.companyNotes')">
            {{ detail.company_notes || '-' }}
          </DetailCallout>
        </div>
      </DetailSection>
    </template>

    <DetailEmptyState
      v-else
      :icon="ClipboardCheck"
      :title="t('assessment.school.edit.notFoundTitle')"
      :description="t('assessment.school.edit.notFoundDescription')"
    />
  </DetailPage>
</template>
