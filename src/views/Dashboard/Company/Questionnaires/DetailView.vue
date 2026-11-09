<script setup lang="ts">
import { h, ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDateTime as formatDateTimeLocale } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';
import QuestionDistribution from '@/components/ui/question/QuestionDistribution.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
import {
  useQuestionnaireDetailQuery,
  useQuestionnaireReportQuery,
  useQuestionnaireRespondentsQuery,
} from '@/hooks/Company/Questionnaires/questionnaire.queries';
import { Building2, CalendarRange, ChartBar, ClipboardList, Eye, ListChecks, MessageSquareText, Users } from '@lucide/vue';
import type { ColumnDef } from '@tanstack/vue-table';
import type {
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

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const search = ref('');
const debouncedSearch = useDebounce(search, 400);
watch(debouncedSearch, resetPage);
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
  resetPage();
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
</script>

<template>
  <DetailPage>
    <DetailTopBar
      :title="t('companyAssessment.questionnaires.detail.title')"
      :subtitle="t('companyAssessment.questionnaires.detail.subtitle')"
      back-url="/dashboard/company/questionnaires"
      :icon="ClipboardList"
    />

    <DetailLoading v-if="isLoadingQuestionnaire" :sections="3" />

    <DetailEmptyState
      v-else-if="isQuestionnaireError || !questionnaire"
      :icon="ClipboardList"
      :title="t('companyAssessment.questionnaires.detail.loadError')"
    />

    <template v-else>
      <DetailHero :title="questionnaire.title" :icon="ClipboardList">
        <template #badges>
          <Badge :variant="questionnaire.is_active ? 'success' : 'secondary'">
            {{ questionnaire.is_active ? t('companyAssessment.questionnaires.index.active') : t('companyAssessment.questionnaires.index.inactive') }}
          </Badge>
        </template>
        <template #meta>
          <DetailMetaItem :label="t('companyAssessment.questionnaires.detail.company')" :value="questionnaire.company?.name" :icon="Building2" />
          <DetailMetaItem :label="t('companyAssessment.questionnaires.detail.questionCount')" :value="questionnaire.questions.length" :icon="ListChecks" />
          <DetailMetaItem :label="t('companyAssessment.questionnaires.detail.totalResponses')" :value="report?.total_responses" :icon="MessageSquareText" />
          <DetailMetaItem :label="t('companyAssessment.questionnaires.index.columns.created')" :value="formatDateTime(questionnaire.created_at)" :icon="CalendarRange" />
        </template>
      </DetailHero>

      <DetailSection
        :title="t('companyAssessment.questionnaires.detail.reportTitle')"
        :description="t('companyAssessment.questionnaires.detail.reportDescription')"
        :icon="ChartBar"
      >
        <div v-if="isLoadingReport" class="animate-pulse space-y-4" role="status" :aria-label="t('common.state.loading')">
          <div v-for="index in 2" :key="index" class="space-y-3 rounded-md border border-slate-100 p-4">
            <div class="h-4 w-2/3 rounded-full bg-slate-100"></div>
            <div class="h-3 w-1/4 rounded-full bg-slate-100"></div>
            <div class="h-2 w-full rounded-full bg-slate-100"></div>
          </div>
        </div>

        <DetailCallout v-else-if="isReportError" variant="danger">
          {{ t('companyAssessment.questionnaires.detail.reportError') }}
        </DetailCallout>

        <p v-else-if="!report || report.report.length === 0" class="py-6 text-center text-sm text-slate-500">
          {{ t('companyAssessment.questionnaires.detail.noQuestions') }}
        </p>

        <div v-else class="space-y-4">
          <div
            v-for="(item, idx) in report.report"
            :key="item.question_id"
            class="space-y-3 rounded-md border border-slate-100 p-4"
          >
            <div class="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <p class="min-w-0 break-words text-sm font-bold text-navy-internity">{{ idx + 1 }}. {{ item.question_text }}</p>
              <Badge variant="outline" class="shrink-0 self-start">{{ questionTypeLabel(item.type) }}</Badge>
            </div>
            <p class="text-xs text-slate-500">{{ t('companyAssessment.questionnaires.detail.answersCount', { count: item.total_responses }) }}</p>

            <p v-if="item.type === 'Scale'" class="text-sm text-slate-700">
              {{ t('companyAssessment.questionnaires.detail.average') }} <span class="font-bold text-teal-internity">{{ item.summary.average ?? 0 }}</span> / 5
            </p>

            <QuestionDistribution v-if="item.type !== 'Essay'" :distribution="item.summary.distribution" :total="item.total_responses" />

            <p v-else class="text-xs text-slate-500">{{ t('companyAssessment.questionnaires.detail.essayHint') }}</p>
          </div>
        </div>
      </DetailSection>

      <DetailSection
        :title="t('companyAssessment.questionnaires.detail.respondentsTitle')"
        :description="t('companyAssessment.questionnaires.detail.respondentsDescription')"
        :icon="Users"
        :padded="false"
      >
        <div class="border-b border-slate-100 p-5 md:p-6">
          <FilterContainer class="border-0 p-0 shadow-none" :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
            <Input v-model="search" :placeholder="t('companyAssessment.questionnaires.detail.searchPlaceholder')" @update:model-value="resetPage" />
            <Select
              :model-value="status"
              @update:model-value="(v) => { status = String(v) as 'all' | QuestionnaireRespondentStatus; resetPage(); }"
            >
              <SelectTrigger><SelectValue :placeholder="t('companyAssessment.questionnaires.index.statusPlaceholder')" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{{ t('companyAssessment.questionnaires.index.allStatuses') }}</SelectItem>
                <SelectItem value="answered">{{ t('companyAssessment.questionnaires.detail.status.answered') }}</SelectItem>
                <SelectItem value="unanswered">{{ t('companyAssessment.questionnaires.detail.status.unanswered') }}</SelectItem>
              </SelectContent>
            </Select>
          </FilterContainer>
        </div>

        <BaseTable
          :columns="columns"
          :data="respondentsData?.data?.data || []"
          :is-loading="isLoadingRespondents"
          flush
          :page-index="pageIndex"
          :page-count="respondentsData?.data?.meta?.last_page || 1"
          :total-data="respondentsData?.data?.meta?.total"
          :per-page="perPage"
          :can-previous-page="pageIndex > 1"
          :can-next-page="pageIndex < (respondentsData?.data?.meta?.last_page || 1)"
          @update:page-index="handlePageChange"
          @update:per-page="handlePerPageChange"
        />
      </DetailSection>
    </template>
  </DetailPage>
</template>
