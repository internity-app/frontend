<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDateTime as formatDateTimeLocale } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';
import QuestionDistribution from '@/components/shared/question/QuestionDistribution.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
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
const respondents = computed<QuestionnaireRespondent[]>(() => respondentsData.value?.data?.data ?? []);

const hasActiveFilters = computed(() => search.value.trim() !== '' || status.value !== 'all');

const handleResetFilters = () => {
  search.value = '';
  status.value = 'all';
  resetPage();
};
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
          <Badge :variant="questionnaire.is_active ? 'success' : 'outline'">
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

            <i18n-t v-if="item.type === 'Scale'" keypath="companyAssessment.questionnaires.detail.average" tag="p" class="text-sm text-slate-700">
              <template #value>
                <span class="font-bold text-teal-internity">{{ item.summary.average ?? 0 }}</span>
              </template>
            </i18n-t>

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
          <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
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

        <div class="relative overflow-hidden bg-white">
          <Table :loading="isLoadingRespondents">
            <TableHeader>
              <TableRow>
                <TableHead class="text-center">{{ t('companyAssessment.questionnaires.index.columns.number') }}</TableHead>
                <TableHead>{{ t('companyAssessment.questionnaires.detail.columns.student') }}</TableHead>
                <TableHead>{{ t('companyAssessment.questionnaires.detail.columns.class') }}</TableHead>
                <TableHead>{{ t('companyAssessment.questionnaires.detail.columns.status') }}</TableHead>
                <TableHead>{{ t('companyAssessment.questionnaires.detail.columns.submitted') }}</TableHead>
                <TableHead>{{ t('companyAssessment.questionnaires.index.columns.actions') }}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <template v-if="respondents.length">
                <TableRow v-for="(row, idx) in respondents" :key="row.internship_placement_id">
                  <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                  <TableCell>
                    <div class="flex flex-col">
                      <span class="font-bold text-navy-internity">{{ row.student.name || '-' }}</span>
                      <span class="text-xs text-slate-500">{{ row.student.student_number || '-' }}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span class="text-sm text-slate-700">{{ row.student.class_name || '-' }}</span>
                  </TableCell>
                  <TableCell>
                    <Badge :variant="row.status === 'answered' ? 'success' : 'outline'">
                      {{ t(`companyAssessment.questionnaires.detail.status.${row.status}`) }}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <span class="text-sm text-slate-600">{{ formatDateTime(row.submitted_at) }}</span>
                  </TableCell>
                  <TableCell>
                    <Button
                      v-if="row.response_id"
                      variant="outline"
                      size="icon"
                      :title="t('companyAssessment.questionnaires.detail.viewAnswers')"
                      @click="router.push({ name: 'company.questionnaires.responses.detail', params: { id: questionnaireId, responseId: row.response_id } })"
                    >
                      <Eye class="w-4 h-4 text-slate-600" />
                    </Button>
                  </TableCell>
                </TableRow>
              </template>
              <TableEmpty v-else-if="!isLoadingRespondents" />
            </TableBody>
          </Table>

          <TablePagination
            flush
            :page-index="pageIndex"
            :page-count="respondentsData?.data?.meta?.last_page || 1"
            :total-data="respondentsData?.data?.meta?.total"
            :per-page="perPage"
            :is-loading="isLoadingRespondents"
            :can-previous-page="pageIndex > 1"
            :can-next-page="pageIndex < (respondentsData?.data?.meta?.last_page || 1)"
            @update:page-index="handlePageChange"
            @update:per-page="handlePerPageChange"
          />
        </div>
      </DetailSection>
    </template>
  </DetailPage>
</template>
