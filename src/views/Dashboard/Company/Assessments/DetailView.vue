<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDateTime } from '@/lib/date';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import AssessmentScoreEditor from '@/components/assessment/AssessmentScoreEditor.vue';
import { useCompanyAssessmentDetailQuery } from '@/hooks/Company/Assessments/assessment.queries';
import { ClipboardCheck, Loader2 } from 'lucide-vue-next';

const { t } = useI18n();
const route = useRoute();

const assessmentId = computed(() => Number(route.params.id));
const { data, isLoading } = useCompanyAssessmentDetailQuery(assessmentId);
const detail = computed(() => data.value?.data ?? null);
const companyComponents = computed(() => (detail.value?.assessment_template?.components ?? []).filter((component) => component.assessor === 'company'));
const stored =computed(() => Object.fromEntries((detail.value?.scores ?? []).map((item) => [item.component_id, item.score])));
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('assessment.company.detail.title')"
      :subtitle="t('assessment.company.detail.subtitle')"
      backUrl="/dashboard/company/assessments"
      :icon="ClipboardCheck"
    />

    <div v-if="isLoading" class="flex items-center justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <div v-else-if="detail" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <div class="flex flex-col pb-6 border-b border-slate-100">
        <span class="font-bold text-navy-internity">{{ detail.internship_placement?.student?.full_name || '-' }}</span>
        <span class="text-xs text-slate-500">{{ t('assessment.detail.nis', { value: detail.internship_placement?.student?.student_number || '-' }) }}</span>
        <span class="text-xs text-slate-500">{{ t('assessment.detail.template', { value: detail.assessment_template?.name || '-' }) }}</span>
        <span class="text-xs text-slate-500">{{ t('assessment.detail.submittedUpdated', { submitted: formatDateTime(detail.created_at), updated: formatDateTime(detail.updated_at) }) }}</span>
      </div>

      <AssessmentScoreEditor
        :components="companyComponents"
        :editable-sides="[]"
        :entered="{}"
        :stored="stored"
      />

      <div class="space-y-1">
        <span class="text-sm font-bold text-navy-internity">{{ t('assessment.detail.notes') }}</span>
        <p class="text-sm text-slate-600">{{ detail.company_notes || '-' }}</p>
      </div>
    </div>
  </div>
</template>
