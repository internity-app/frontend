<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDateTime as formatDateTimeValue } from '@/lib/date';
import { useAuthStore } from '@/stores/auth';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { useCompanyAssessmentDetailQuery } from '@/hooks/Company/Assessments/assessment.queries';
import { ClipboardCheck, Edit, Loader2 } from 'lucide-vue-next';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const assessmentId = computed(() => Number(route.params.id));
const canCreate = computed(() => authStore.hasPermission('industry-assessments:create'));

const { data, isLoading } = useCompanyAssessmentDetailQuery(assessmentId);
const detail = computed(() => data.value?.data ?? null);

const formatDateTime = (value: string | null) => {
  if (!value) return '-';
  return formatDateTimeValue(value);
};

const getScoreVariant = (score: number | null): BadgeVariants['variant'] => {
  if (score === null) return 'outline';
  if (score >= 85) return 'success';
  if (score >= 70) return 'teal';
  if (score >= 55) return 'warning';
  return 'destructive';
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('companyAssessment.assessments.detail.title')"
      :subtitle="t('companyAssessment.assessments.detail.subtitle')"
      backUrl="/dashboard/company/assessments"
      :icon="ClipboardCheck"
    />

    <div v-if="isLoading" class="flex items-center justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <div v-else-if="detail" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-6 border-b border-slate-100">
        <div class="flex flex-col">
          <span class="font-bold text-navy-internity">{{ detail.internship_placement?.student?.full_name || '-' }}</span>
          <span class="text-xs text-slate-500">{{ t('companyAssessment.assessments.detail.nis', { value: detail.internship_placement?.student?.student_number || '-' }) }}</span>
          <span class="text-xs text-slate-500">{{ t('companyAssessment.assessments.detail.template', { value: detail.company_assessment_template?.name || '-' }) }}</span>
          <span class="text-xs text-slate-500">{{ t('companyAssessment.assessments.detail.submittedUpdated', { submitted: formatDateTime(detail.created_at), updated: formatDateTime(detail.updated_at) }) }}</span>
        </div>
        <div class="flex items-center gap-3">
          <span class="text-sm text-slate-500">{{ t('companyAssessment.assessments.detail.totalScore') }}</span>
          <Badge :variant="getScoreVariant(detail.total_score)">
            {{ detail.total_score === null ? '-' : detail.total_score.toFixed(2) }}
          </Badge>
          <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'company.assessments.edit', params: { id: detail.id } })">
            <Edit class="w-4 h-4" /> {{ t('companyAssessment.assessments.detail.editAssessment') }}
          </Button>
        </div>
      </div>

      <div class="space-y-3">
        <div
          v-for="score in detail.scores || []"
          :key="score.id"
          class="grid grid-cols-1 md:grid-cols-12 gap-4 p-4 rounded-lg border border-slate-200 bg-slate-50"
        >
          <div class="md:col-span-5 flex flex-col">
            <span class="font-bold text-navy-internity">{{ score.component_name || '-' }}</span>
            <span class="text-xs text-slate-500">{{ t('companyAssessment.assessments.detail.weight', { weight: score.weight ?? '-' }) }}</span>
          </div>
          <div class="md:col-span-2 flex items-center">
            <Badge :variant="getScoreVariant(score.score)">{{ score.score }}</Badge>
          </div>
        </div>
      </div>

      <div class="space-y-1">
        <span class="text-sm font-bold text-navy-internity">{{ t('companyAssessment.assessments.detail.notes') }}</span>
        <p class="text-sm text-slate-600">{{ detail.notes || '-' }}</p>
      </div>
    </div>
  </div>
</template>
