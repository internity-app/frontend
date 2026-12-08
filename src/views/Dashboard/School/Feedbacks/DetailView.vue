<script setup lang="ts">
import { ref, shallowRef, computed, toRef, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDateTime as formatDateTimeLocale } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';
import { useTabQuery } from '@/composables/Common/useTabQuery';
import { useAuthStore } from '@/lib/stores/auth';
import PageTabs from '@/components/shared/PageTabs.vue';
import {
  DetailCallout,
  DetailHero,
  DetailLoading,
  DetailMetaItem,
  DetailPage,
  DetailSection,
  DetailTopBar,
} from '@/components/ui/detail';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import QuestionDistributionChart from '@/components/shared/question/QuestionDistributionChart.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import {
  useFeedbackDetailQuery,
  useFeedbackReportQuery,
  useFeedbackResponsesQuery,
} from '@/hooks/School/Feedbacks/feedback.queries';
import { useExportFeedbackResponsesMutation } from '@/hooks/School/Feedbacks/feedback.mutations';
import { useSchoolClassesQuery } from '@/hooks/School/Classes/schoolClass.queries';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { CalendarRange, ChartColumn, ClipboardList, Edit, Eye, Download, ListChecks, MessageSquareText, Users } from '@lucide/vue';
import type { ReportExportFormat } from '@/types/api';
import type { MajorFilters } from '@/types/School/Majors/major';
import type {
  FeedbackReportQuestion,
  FeedbackResponse,
  FeedbackResponseFilters,
} from '@/types/School/Feedbacks/feedback';

const { t, te } = useI18n();
const route = useRoute();

const targetRoleLabel = (role: string) => (te(`schoolFeedback.feedbacks.targetRole.${role}`) ? t(`schoolFeedback.feedbacks.targetRole.${role}`) : role);
const questionTypeLabel = (type: string) => (te(`schoolFeedback.feedbacks.questionType.${type}`) ? t(`schoolFeedback.feedbacks.questionType.${type}`) : type);
const router = useRouter();
const authStore = useAuthStore();

const feedbackId = computed(() => Number(route.params.id));
const canManage = computed(() => authStore.hasPermission('feedbacks:create'));
const canExport = computed(() => authStore.hasPermission('feedbacks:export'));

type FeedbackDetailTab = 'report' | 'responses';
const activeTab = useTabQuery<FeedbackDetailTab>(() => ['report', 'responses']);
const isReportTab = computed(() => activeTab.value === 'report');
const isResponsesTab = computed(() => activeTab.value === 'responses');
const tabs = computed(() => [
  { key: 'report' as const, label: t('schoolFeedback.feedbacks.detail.reportTitle'), icon: ChartColumn },
  { key: 'responses' as const, label: t('schoolFeedback.feedbacks.detail.responsesTitle'), icon: MessageSquareText },
]);

const { data: feedbackData, isLoading: isLoadingFeedback, isError: isFeedbackError } = useFeedbackDetailQuery(feedbackId);
const { data: reportData, isLoading: isLoadingReport, isError: isReportError } = useFeedbackReportQuery(feedbackId, isReportTab);
const feedback = computed(() => feedbackData.value?.data);
const report = computed(() => reportData.value?.data);
const essayItem = ref<FeedbackReportQuestion | null>(null);

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset: resetPagination } = usePagination();
const filters = ref<FeedbackResponseFilters>({
  search: '',
  class_id: undefined,
  major_id: undefined,
});

const debouncedSearch = useDebounce(toRef(() => filters.value.search ?? ''), 400);
watch(debouncedSearch, resetPage);

const baseFilters = computed(() => {
  const f: FeedbackResponseFilters = { school_feedback_id: feedbackId.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filters.value.class_id) f.class_id = filters.value.class_id;
  if (filters.value.major_id) f.major_id = filters.value.major_id;
  return f;
});

const queryFilters = computed<FeedbackResponseFilters>(() => ({
  ...baseFilters.value,
  page: pageIndex.value,
  per_page: perPage.value,
}));

const { data: responsesData, isLoading: isLoadingResponses } = useFeedbackResponsesQuery(queryFilters, isResponsesTab);
const responses = computed<FeedbackResponse[]>(() => responsesData.value?.data?.data ?? []);
const totalResponsesCount = computed(() => report.value?.total_responses ?? feedback.value?.responses_count ?? responsesData.value?.data?.meta?.total);
const classDropdownOpened = shallowRef(false);
const majorDropdownOpened = shallowRef(false);
const classSearch = ref('');
const classFilters = computed<Record<string, string | number>>(() => {
  const f: Record<string, string | number> = { per_page: 20 };
  if (classSearch.value) f.search = classSearch.value;
  return f;
});
const canReadClasses = computed(() => authStore.hasPermission('classes:read'));
const shouldLoadClasses = computed(() => canReadClasses.value && isResponsesTab.value && classDropdownOpened.value);
const { data: classesData, isFetching: isFetchingClasses } = useSchoolClassesQuery(classFilters, shouldLoadClasses);
const classOptions = computed(() => (classesData.value?.data?.data ?? []).map((c) => ({ value: c.id, label: c.name })));
const majorSearch = ref('');
const majorFilters = computed<MajorFilters>(() => ({ per_page: 20, search: majorSearch.value || undefined }));
const shouldLoadMajors = computed(() => canReadClasses.value && isResponsesTab.value && majorDropdownOpened.value);
const { data: majorsData, isFetching: isFetchingMajors } = useSchoolMajorsListQuery(shouldLoadMajors, majorFilters);
const majorOptions = computed(() => (majorsData.value?.data?.data ?? []).map((m) => ({ value: m.id, label: `${m.code} - ${m.name}` })));
const { mutate: exportResponses, isPending: isExporting } = useExportFeedbackResponsesMutation();

const hasActiveFilters = computed(() => (
  (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
  filters.value.class_id !== undefined ||
  filters.value.major_id !== undefined
));

const handleResetFilters = () => {
  filters.value = { search: '', class_id: undefined, major_id: undefined };
  resetPagination();
};

const handleExport = (format: ReportExportFormat) => {
  exportResponses({ ...baseFilters.value, format });
};

const formatDateTime = (value: string | null) => formatDateTimeLocale(value) || '-';
</script>

<template>
  <DetailPage>
    <DetailTopBar
      :title="t('schoolFeedback.feedbacks.detail.title')"
      :subtitle="t('schoolFeedback.feedbacks.detail.subtitle')"
      back-url="/dashboard/school/feedbacks"
      :icon="ClipboardList"
    >
      <template v-if="canExport || canManage" #actions>
        <Button v-if="canManage" variant="navy" @click="router.push({ name: 'school.feedbacks.edit', params: { id: feedbackId } })">
          <Edit class="w-4 h-4" />
          {{ t('schoolFeedback.common.edit') }}
        </Button>
        <Button v-if="canExport" variant="gradientTeal" :disabled="isExporting" @click="handleExport('xlsx')">
          <Download class="w-4 h-4" />
          {{ t('schoolFeedback.feedbacks.detail.exportExcel') }}
        </Button>
        <Button v-if="canExport" variant="gradientTeal" :disabled="isExporting" @click="handleExport('pdf')">
          <Download class="w-4 h-4" />
          {{ t('schoolFeedback.feedbacks.detail.exportPdf') }}
        </Button>
      </template>
    </DetailTopBar>

    <DetailLoading v-if="isLoadingFeedback" :sections="1" />

    <DetailCallout v-else-if="isFeedbackError" variant="danger">
      {{ t('schoolFeedback.feedbacks.detail.loadError') }}
    </DetailCallout>

    <DetailHero v-else-if="feedback" :title="feedback.title" :icon="ClipboardList">
      <template #badges>
        <Badge :variant="feedback.is_active ? 'success' : 'outline'">{{ feedback.is_active ? t('schoolFeedback.common.active') : t('schoolFeedback.common.inactive') }}</Badge>
        <Badge variant="tealSoft">{{ targetRoleLabel(feedback.target_role) }}</Badge>
      </template>
      <template #meta>
        <DetailMetaItem :label="t('schoolFeedback.feedbacks.detail.periodLabel')" :value="feedback.internship_period?.name" :icon="CalendarRange" />
        <DetailMetaItem :label="t('schoolFeedback.feedbacks.detail.targetLabel')" :value="targetRoleLabel(feedback.target_role)" :icon="Users" />
        <DetailMetaItem :label="t('schoolFeedback.feedbacks.detail.questionCount')" :value="feedback.questions.length" :icon="ListChecks" />
        <DetailMetaItem :label="t('schoolFeedback.feedbacks.detail.totalResponses')" :value="totalResponsesCount" :icon="MessageSquareText" />
      </template>
    </DetailHero>

    <div class="rounded-2xl bg-white p-5 shadow-card">
      <PageTabs v-model="activeTab" :tabs="tabs" variant="pill" />
    </div>

    <DetailSection
      v-if="isReportTab"
      :title="t('schoolFeedback.feedbacks.detail.reportTitle')"
      :description="t('schoolFeedback.feedbacks.detail.reportDescription')"
      :icon="ChartColumn"
    >
      <div v-if="isLoadingReport" class="animate-pulse space-y-4" role="status" :aria-label="t('common.state.loading')">
        <div v-for="index in 2" :key="index" class="space-y-3 rounded-md border border-slate-100 p-4">
          <div class="h-4 w-2/3 rounded-full bg-slate-100"></div>
          <div class="h-3 w-1/4 rounded-full bg-slate-100"></div>
          <div class="h-16 rounded-md bg-slate-100"></div>
        </div>
      </div>

      <DetailCallout v-else-if="isReportError" variant="danger">
        {{ t('schoolFeedback.feedbacks.detail.reportError') }}
      </DetailCallout>

      <p v-else-if="!report || report.report.length === 0" class="text-sm text-slate-500">
        {{ t('schoolFeedback.feedbacks.detail.noQuestions') }}
      </p>

      <div v-else class="space-y-4">
        <div
          v-for="(item, idx) in report.report"
          :key="item.question_id"
          class="space-y-3 rounded-md border border-slate-200 p-4"
        >
          <div class="flex items-start justify-between gap-3">
            <p class="min-w-0 break-words text-sm font-bold text-navy-internity">{{ idx + 1 }}. {{ item.question_text }}</p>
            <Badge variant="outline" class="shrink-0">{{ questionTypeLabel(item.type) }}</Badge>
          </div>
          <p class="text-xs text-slate-500">{{ t('schoolFeedback.feedbacks.detail.answersCount', { count: item.total_responses }) }}</p>

          <template v-if="item.type === 'Scale'">
            <p class="text-sm">{{ t('schoolFeedback.feedbacks.detail.average') }} <span class="font-bold text-teal-internity">{{ item.summary.average ?? 0 }}</span> / 5</p>
          </template>

          <QuestionDistributionChart
            v-if="item.type !== 'Essay'"
            :type="item.type"
            :distribution="item.summary.distribution"
            :total="item.total_responses"
            :options="feedback?.questions.find((q) => q.id === item.question_id)?.options"
          />

          <Button v-else variant="outline" size="sm" :disabled="!(item.summary.answers ?? []).length" @click="essayItem = item">
            <MessageSquareText class="w-4 h-4" />
            {{ t('schoolFeedback.feedbacks.detail.viewAnswers') }}
          </Button>
        </div>
      </div>
    </DetailSection>

    <Dialog :open="!!essayItem" @update:open="(open) => { if (!open) essayItem = null }">
      <DialogContent class="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{{ essayItem?.question_text }}</DialogTitle>
          <DialogDescription>{{ t('schoolFeedback.feedbacks.detail.answersCount', { count: essayItem?.total_responses ?? 0 }) }}</DialogDescription>
        </DialogHeader>
        <ul class="max-h-96 space-y-2 overflow-y-auto">
          <li
            v-for="(answer, answerIdx) in essayItem?.summary.answers ?? []"
            :key="answerIdx"
            class="text-sm text-slate-700 rounded-md bg-slate-50 border border-slate-200 px-3 py-2"
          >
            {{ answer }}
          </li>
        </ul>
      </DialogContent>
    </Dialog>

    <DetailSection
      v-if="isResponsesTab"
      :title="t('schoolFeedback.feedbacks.detail.responsesTitle')"
      :description="t('schoolFeedback.feedbacks.detail.responsesDescription')"
      :icon="MessageSquareText"
      :padded="false"
    >
      <div>
        <div class="border-b border-slate-100 p-5 md:p-6">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Input
            v-model="filters.search"
            :placeholder="t('schoolFeedback.feedbacks.detail.searchPlaceholder')"
          />

          <AsyncSelect
            v-if="canReadClasses"
            v-model:search="majorSearch"
            :model-value="filters.major_id ?? null"
            :options="majorOptions"
            :loading="isFetchingMajors"
            :placeholder="t('schoolFeedback.feedbacks.detail.majorPlaceholder')"
            clearable
            @open="majorDropdownOpened = true"
            @update:model-value="(v) => { filters.major_id = v === null ? undefined : Number(v); resetPage(); }"
          />

          <AsyncSelect
            v-if="canReadClasses"
            v-model:search="classSearch"
            :model-value="filters.class_id ?? null"
            :options="classOptions"
            :loading="isFetchingClasses"
            :placeholder="t('schoolFeedback.feedbacks.detail.classPlaceholder')"
            clearable
            @open="classDropdownOpened = true"
            @update:model-value="(v) => { filters.class_id = v === null ? undefined : Number(v); resetPage(); }"
          />
        </FilterContainer>
        </div>

        <div class="relative overflow-hidden bg-white">
          <Table :loading="isLoadingResponses">
            <TableHeader>
              <TableRow>
                <TableHead class="text-center">{{ t('schoolFeedback.common.number') }}</TableHead>
                <TableHead>{{ t('schoolFeedback.feedbacks.detail.columns.responder') }}</TableHead>
                <TableHead>{{ t('schoolFeedback.feedbacks.detail.columns.student') }}</TableHead>
                <TableHead>{{ t('schoolFeedback.feedbacks.detail.columns.submitted') }}</TableHead>
                <TableHead>{{ t('schoolFeedback.common.actions') }}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <template v-if="responses.length">
                <TableRow v-for="(row, idx) in responses" :key="row.id">
                  <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                  <TableCell>
                    <span class="font-bold text-navy-internity">{{ row.responder?.full_name || '-' }}</span>
                  </TableCell>
                  <TableCell>
                    <div class="flex flex-col">
                      <span class="text-sm">{{ row.placement?.student?.full_name || '-' }}</span>
                      <span class="text-xs text-slate-500">{{ row.placement?.student?.class?.name || '' }}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span class="text-xs text-slate-600">{{ formatDateTime(row.submitted_at) }}</span>
                  </TableCell>
                  <TableCell>
                    <div class="flex gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        :title="t('schoolFeedback.feedbacks.detail.responseDetail')"
                        @click="router.push({ name: 'school.feedbacks.responses.detail', params: { id: feedbackId, responseId: row.id } })"
                      >
                        <Eye class="w-4 h-4 text-slate-600" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              </template>
              <TableEmpty v-else-if="!isLoadingResponses" />
            </TableBody>
          </Table>

          <TablePagination
            flush
            :page-index="pageIndex"
            :page-count="responsesData?.data?.meta?.last_page || 1"
            :total-data="responsesData?.data?.meta?.total"
            :per-page="perPage"
            :is-loading="isLoadingResponses"
            :can-previous-page="pageIndex > 1"
            :can-next-page="pageIndex < (responsesData?.data?.meta?.last_page || 1)"
            @update:page-index="handlePageChange"
            @update:per-page="handlePerPageChange"
          />
        </div>
      </div>
    </DetailSection>
  </DetailPage>
</template>
