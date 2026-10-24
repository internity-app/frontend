<script setup lang="ts">
import { h, ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDateTime as formatDateTimeLocale } from '@/lib/date';
import { intlLocale } from '@/lib/locale';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  useQuestionnaireDetailQuery,
  useQuestionnaireReportQuery,
  useQuestionnaireRespondentsQuery,
} from '@/hooks/Company/Questionnaires/questionnaire.queries';
import { ClipboardList, Eye, Loader2 } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type {
  QuestionnaireReportQuestion,
  QuestionnaireRespondent,
  QuestionnaireRespondentFilters,
  QuestionnaireRespondentStatus,
} from '@/types/Company/Questionnaires/questionnaire';

const { t, te } = useI18n();
const route = useRoute();
const router = useRouter();

const questionnaireId = computed(() => Number(route.params.id));

const questionTypeLabel = (type: string) => (te(`companyAssessment.questionnaires.detail.questionType.${type}`) ? t(`companyAssessment.questionnaires.detail.questionType.${type}`) : type);
const formatDateTime = (value: string | null | undefined) => formatDateTimeLocale(value) || '-';

const { data: questionnaireData, isLoading: isLoadingQuestionnaire, isError: isQuestionnaireError } = useQuestionnaireDetailQuery(questionnaireId);
const { data: reportData, isLoading: isLoadingReport, isError: isReportError } = useQuestionnaireReportQuery(questionnaireId);
const questionnaire = computed(() => questionnaireData.value?.data);
const report = computed(() => reportData.value?.data);

const pageIndex = ref(1);
const perPage = ref(10);
const search = ref('');
const debouncedSearch = useDebounce(search, 400);
watch(debouncedSearch, () => { pageIndex.value = 1; });
const status = ref<'all' | QuestionnaireRespondentStatus>('all');

const queryFilters = computed<QuestionnaireRespondentFilters>(() => {
  const f: QuestionnaireRespondentFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (status.value !== 'all') f.status = status.value;
  return f;
});

const { data: respondentsData, isLoading: isLoadingRespondents } = useQuestionnaireRespondentsQuery(questionnaireId, queryFilters);

const hasActiveFilters = computed(() => search.value.trim() !== '' || status.value !== 'all');

const handleResetFilters = () => {
  search.value = '';
  status.value = 'all';
  pageIndex.value = 1;
};

const handlePerPageChange = (value: number) => {
  perPage.value = value;
  pageIndex.value = 1;
};

const columns = computed<ColumnDef<QuestionnaireRespondent>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('companyAssessment.questionnaires.index.columns.number')),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  {
    id: 'student',
    header: t('companyAssessment.questionnaires.detail.columns.student'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.student.name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.student.student_number || '-'),
    ]),
  },
  {
    id: 'class',
    header: t('companyAssessment.questionnaires.detail.columns.class'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700' }, row.original.student.class_name || '-'),
  },
  {
    id: 'status',
    header: t('companyAssessment.questionnaires.detail.columns.status'),
    cell: ({ row }) => h(Badge, { variant: row.original.status === 'answered' ? 'success' : 'secondary' }, () => t(`companyAssessment.questionnaires.detail.status.${row.original.status}`)),
  },
  {
    id: 'submitted_at',
    header: t('companyAssessment.questionnaires.detail.columns.submitted'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-600' }, formatDateTime(row.original.submitted_at)),
  },
  {
    id: 'actions',
    header: t('companyAssessment.questionnaires.index.columns.actions'),
    cell: ({ row }) => row.original.response_id
      ? h(Button, {
        variant: 'outline',
        size: 'icon',
        title: t('companyAssessment.questionnaires.detail.viewAnswers'),
        onClick: () => router.push({ name: 'company.questionnaires.responses.detail', params: { id: questionnaireId.value, responseId: row.original.response_id } }),
      }, () => h(Eye, { class: 'w-4 h-4 text-teal-600' }))
      : null,
  },
]);

const distributionEntries = (question: QuestionnaireReportQuestion) =>
  Object.entries(question.summary.distribution ?? {}).sort(([a], [b]) => a.localeCompare(b, intlLocale(), { numeric: true }));

const distributionPercent = (question: QuestionnaireReportQuestion, count: number) =>
  question.total_responses > 0 ? Math.round((count / question.total_responses) * 100) : 0;
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('companyAssessment.questionnaires.detail.title')"
      :subtitle="t('companyAssessment.questionnaires.detail.subtitle')"
      backUrl="/dashboard/company/questionnaires"
      :icon="ClipboardList"
    />

    <div v-if="isLoadingQuestionnaire" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <div v-else-if="isQuestionnaireError" class="bg-white rounded-md border shadow-sm p-6 text-sm text-red-600">
      {{ t('companyAssessment.questionnaires.detail.loadError') }}
    </div>

    <div v-else-if="questionnaire" class="bg-white rounded-md border shadow-sm p-6 space-y-4">
      <div class="flex items-center justify-between gap-4">
        <h3 class="text-lg font-bold text-navy-internity">{{ questionnaire.title }}</h3>
        <Badge :variant="questionnaire.is_active ? 'success' : 'secondary'">
          {{ questionnaire.is_active ? t('companyAssessment.questionnaires.index.active') : t('companyAssessment.questionnaires.index.inactive') }}
        </Badge>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t">
        <div>
          <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('companyAssessment.questionnaires.detail.company') }}</p>
          <p class="text-sm">{{ questionnaire.company?.name || '-' }}</p>
        </div>
        <div>
          <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('companyAssessment.questionnaires.detail.questionCount') }}</p>
          <p class="text-sm">{{ questionnaire.questions.length }}</p>
        </div>
        <div>
          <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('companyAssessment.questionnaires.detail.totalResponses') }}</p>
          <p class="text-sm">{{ report?.total_responses ?? '-' }}</p>
        </div>
      </div>
    </div>

    <div class="space-y-3">
      <h3 class="text-lg font-bold text-slate-800">{{ t('companyAssessment.questionnaires.detail.reportTitle') }}</h3>

      <div v-if="isLoadingReport" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
        <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
      </div>

      <div v-else-if="isReportError" class="bg-white rounded-md border shadow-sm p-6 text-sm text-red-600">
        {{ t('companyAssessment.questionnaires.detail.reportError') }}
      </div>

      <div v-else-if="!report || report.report.length === 0" class="bg-white rounded-md border shadow-sm p-6 text-sm text-slate-500">
        {{ t('companyAssessment.questionnaires.detail.noQuestions') }}
      </div>

      <div v-else class="space-y-4">
        <div
          v-for="(item, idx) in report.report"
          :key="item.question_id"
          class="bg-white rounded-md border shadow-sm p-5 space-y-3"
        >
          <div class="flex items-start justify-between gap-3">
            <p class="text-sm font-bold text-navy-internity">{{ idx + 1 }}. {{ item.question_text }}</p>
            <Badge variant="outline">{{ questionTypeLabel(item.type) }}</Badge>
          </div>
          <p class="text-xs text-slate-500">{{ t('companyAssessment.questionnaires.detail.answersCount', { count: item.total_responses }) }}</p>

          <p v-if="item.type === 'Scale'" class="text-sm">
            {{ t('companyAssessment.questionnaires.detail.average') }} <span class="font-bold text-teal-700">{{ item.summary.average ?? 0 }}</span> / 5
          </p>

          <div v-if="item.type !== 'Essay'" class="space-y-2">
            <div v-for="[label, count] in distributionEntries(item)" :key="label" class="space-y-1">
              <div class="flex justify-between text-xs text-slate-600">
                <span>{{ label }}</span>
                <span>{{ count }} ({{ distributionPercent(item, count) }}%)</span>
              </div>
              <div class="w-full rounded-full bg-slate-100 h-2">
                <div class="rounded-full bg-teal-internity h-2" :style="{ width: `${distributionPercent(item, count)}%` }"></div>
              </div>
            </div>
          </div>

          <p v-else class="text-xs text-slate-500">{{ t('companyAssessment.questionnaires.detail.essayHint') }}</p>
        </div>
      </div>
    </div>

    <div class="space-y-3">
      <h3 class="text-lg font-bold text-slate-800">{{ t('companyAssessment.questionnaires.detail.respondentsTitle') }}</h3>

      <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
        <div class="flex flex-col sm:flex-row gap-4">
          <Input v-model="search" :placeholder="t('companyAssessment.questionnaires.detail.searchPlaceholder')" class="flex-1" @update:model-value="pageIndex = 1" />
          <div class="w-full sm:w-64">
            <Select
              :model-value="status"
              @update:model-value="(v) => { status = String(v) as 'all' | QuestionnaireRespondentStatus; pageIndex = 1; }"
            >
              <SelectTrigger class="w-full"><SelectValue :placeholder="t('companyAssessment.questionnaires.index.statusPlaceholder')" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{{ t('companyAssessment.questionnaires.index.allStatuses') }}</SelectItem>
                <SelectItem value="answered">{{ t('companyAssessment.questionnaires.detail.status.answered') }}</SelectItem>
                <SelectItem value="unanswered">{{ t('companyAssessment.questionnaires.detail.status.unanswered') }}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </FilterContainer>

      <BaseTable
        :columns="columns"
        :data="respondentsData?.data?.data || []"
        :is-loading="isLoadingRespondents"
        :page-index="pageIndex"
        :page-count="respondentsData?.data?.meta?.last_page || 1"
        :total-data="respondentsData?.data?.meta?.total"
        :per-page="perPage"
        :can-previous-page="pageIndex > 1"
        :can-next-page="pageIndex < (respondentsData?.data?.meta?.last_page || 1)"
        @update:page-index="(val: number) => pageIndex = val"
        @update:per-page="handlePerPageChange"
      />
    </div>
  </div>
</template>
