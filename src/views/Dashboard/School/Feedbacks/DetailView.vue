<script setup lang="ts">
import { h, ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDateTime as formatDateTimeLocale } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';
import { useAuthStore } from '@/stores/auth';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import QuestionDistributionChart from '@/components/ui/question/QuestionDistributionChart.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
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
import { usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { useSchoolClassesQuery } from '@/hooks/School/Classes/schoolClass.queries';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ClipboardList, Edit, Eye, Loader2, Download, MessageSquareText } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { MajorFilters } from '@/types/School/Majors/major';
import type {
  FeedbackReportQuestion,
  FeedbackResponse,
  FeedbackResponseFilters,
  FeedbackExportFormat,
} from '@/types/School/Feedbacks/feedback';

const { t, te } = useI18n();
const route = useRoute();

const targetRoleLabel = (role: string) => (te(`schoolFeedback.feedbacks.targetRole.${role}`) ? t(`schoolFeedback.feedbacks.targetRole.${role}`) : role);
const questionTypeLabel = (type: string) => (te(`schoolFeedback.feedbacks.questionType.${type}`) ? t(`schoolFeedback.feedbacks.questionType.${type}`) : type);
const router = useRouter();
const authStore = useAuthStore();

const feedbackId = computed(() => Number(route.params.id));
/**
 * Backend memakai `feedbacks:create` untuk mengubah survei (UpdateFeedbackRequest::authorize).
 */
const canManage = computed(() => authStore.hasPermission('feedbacks:create'));
const canExport = computed(() => authStore.hasPermission('feedbacks:export'));

const { data: feedbackData, isLoading: isLoadingFeedback, isError: isFeedbackError } = useFeedbackDetailQuery(feedbackId);
const { data: reportData, isLoading: isLoadingReport, isError: isReportError } = useFeedbackReportQuery(feedbackId);
const feedback = computed(() => feedbackData.value?.data);
const report = computed(() => reportData.value?.data);
const essayItem = ref<FeedbackReportQuestion | null>(null);

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset: resetPagination } = usePagination();
const filters = ref<FeedbackResponseFilters>({
  search: '',
  class_id: undefined,
  major_id: undefined,
});

const baseFilters = computed(() => {
  const f: FeedbackResponseFilters = { school_feedback_id: feedbackId.value };
  if (filters.value.search) f.search = filters.value.search;
  if (filters.value.class_id) f.class_id = filters.value.class_id;
  if (filters.value.major_id) f.major_id = filters.value.major_id;
  return f;
});

const queryFilters = computed<FeedbackResponseFilters>(() => ({
  ...baseFilters.value,
  page: pageIndex.value,
  per_page: perPage.value,
}));

const { data: responsesData, isLoading: isLoadingResponses } = useFeedbackResponsesQuery(queryFilters);
const { data: filterOptions } = authStore.hasPermission('placements:read') ? usePlacementFilterOptionsQuery() : { data: ref(undefined) };

/**
 * Semua respons milik satu periode (periode survei), jadi tahun ajaran dan periode hanya ditampilkan, tidak bisa dipilih.
 */
const periodOptions = computed(() => {
  const periods = filterOptions.value?.data?.internship_periods ?? [];
  const current = feedback.value?.internship_period;
  if (periods.length || !current) return periods;
  return [{ id: current.id, academic_year_id: 0, name: current.name, start_date: '', end_date: '', is_active: false }];
});
const lockedAcademicYearId = computed(() => periodOptions.value.find((period) => period.id === feedback.value?.internship_period_id)?.academic_year_id || undefined);
const classSearch = ref('');
const classFilters = computed<Record<string, string | number>>(() => {
  const f: Record<string, string | number> = { per_page: 20 };
  if (classSearch.value) f.search = classSearch.value;
  return f;
});
const canReadClasses = computed(() => authStore.hasPermission('classes:read'));
const { data: classesData, isFetching: isFetchingClasses } = canReadClasses.value ? useSchoolClassesQuery(classFilters) : { data: ref(undefined), isFetching: ref(false) };
const classOptions = computed(() => (classesData.value?.data?.data ?? []).map((c) => ({ value: c.id, label: c.name })));
const majorSearch = ref('');
const majorFilters = computed<MajorFilters>(() => ({ per_page: 20, search: majorSearch.value || undefined }));
const { data: majorsData, isFetching: isFetchingMajors } = canReadClasses.value ? useSchoolMajorsListQuery(undefined, majorFilters) : { data: ref(undefined), isFetching: ref(false) };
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

const handleExport = (format: FeedbackExportFormat) => {
  exportResponses({ ...baseFilters.value, format });
};

const formatDateTime = (value: string | null) => formatDateTimeLocale(value) || '-';

const columns = computed<ColumnDef<FeedbackResponse>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolFeedback.common.number')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * perPage.value + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    id: 'responder',
    header: t('schoolFeedback.feedbacks.detail.columns.responder'),
    cell: ({ row }) => h('span', { class: 'font-bold text-navy-internity' }, row.original.responder?.full_name || '-'),
  },
  {
    id: 'student',
    header: t('schoolFeedback.feedbacks.detail.columns.student'),
    cell: ({ row }) => {
      const student = row.original.placement?.student;
      return h('div', { class: 'flex flex-col' }, [
        h('span', { class: 'text-sm' }, student?.full_name || '-'),
        h('span', { class: 'text-xs text-slate-500' }, student?.class?.name || ''),
      ]);
    },
  },
  {
    id: 'submitted_at',
    header: t('schoolFeedback.feedbacks.detail.columns.submitted'),
    cell: ({ row }) => h('span', { class: 'text-xs text-slate-600' }, formatDateTime(row.original.submitted_at)),
  },
  {
    id: 'actions',
    header: t('schoolFeedback.common.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      h(Button, {
        variant: 'outline',
        size: 'icon',
        title: t('schoolFeedback.feedbacks.detail.responseDetail'),
        onClick: () => router.push({ name: 'school.feedbacks.responses.detail', params: { id: feedbackId.value, responseId: row.original.id } }),
      }, () => h(Eye, { class: 'w-4 h-4' })),
    ]),
  },
]);
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolFeedback.feedbacks.detail.title')"
      :subtitle="t('schoolFeedback.feedbacks.detail.subtitle')"
      backUrl="/dashboard/school/feedbacks"
      :icon="ClipboardList"
    >
      <template #action>
        <div class="flex gap-2">
          <Button v-if="canExport" variant="gradientTeal" :disabled="isExporting" @click="handleExport('excel')">
            <Download class="w-4 h-4" />
            {{ t('schoolFeedback.feedbacks.detail.exportExcel') }}
          </Button>
          <Button v-if="canExport" variant="gradientTeal" :disabled="isExporting" @click="handleExport('pdf')">
            <Download class="w-4 h-4" />
            {{ t('schoolFeedback.feedbacks.detail.exportPdf') }}
          </Button>
          <Button v-if="canManage" variant="navy" @click="router.push({ name: 'school.feedbacks.edit', params: { id: feedbackId } })">
            <Edit class="w-4 h-4" />
            {{ t('schoolFeedback.common.edit') }}
          </Button>
        </div>
      </template>
    </SubpageHeader>

    <div v-if="isLoadingFeedback" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <div v-else-if="isFeedbackError" class="bg-white rounded-md border shadow-sm p-6 text-sm text-red-600">
      {{ t('schoolFeedback.feedbacks.detail.loadError') }}
    </div>

    <div v-else-if="feedback" class="bg-white rounded-md border shadow-sm p-6 space-y-4">
      <div class="flex items-center justify-between gap-4">
        <h3 class="text-lg font-bold text-navy-internity">{{ feedback.title }}</h3>
        <Badge :variant="feedback.is_active ? 'success' : 'secondary'">{{ feedback.is_active ? t('schoolFeedback.common.active') : t('schoolFeedback.common.inactive') }}</Badge>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4 border-t">
        <div>
          <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('schoolFeedback.feedbacks.detail.periodLabel') }}</p>
          <p class="text-sm">{{ feedback.internship_period?.name || '-' }}</p>
        </div>
        <div>
          <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('schoolFeedback.feedbacks.detail.targetLabel') }}</p>
          <Badge variant="outline">{{ targetRoleLabel(feedback.target_role) }}</Badge>
        </div>
        <div>
          <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('schoolFeedback.feedbacks.detail.questionCount') }}</p>
          <p class="text-sm">{{ feedback.questions.length }}</p>
        </div>
        <div>
          <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('schoolFeedback.feedbacks.detail.totalResponses') }}</p>
          <p class="text-sm">{{ report?.total_responses ?? '-' }}</p>
        </div>
      </div>
    </div>

    <div class="space-y-3">
      <h3 class="text-lg font-bold text-slate-800">{{ t('schoolFeedback.feedbacks.detail.reportTitle') }}</h3>

      <div v-if="isLoadingReport" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
        <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
      </div>

      <div v-else-if="isReportError" class="bg-white rounded-md border shadow-sm p-6 text-sm text-red-600">
        {{ t('schoolFeedback.feedbacks.detail.reportError') }}
      </div>

      <div v-else-if="!report || report.report.length === 0" class="bg-white rounded-md border shadow-sm p-6 text-sm text-slate-500">
        {{ t('schoolFeedback.feedbacks.detail.noQuestions') }}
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
          <p class="text-xs text-slate-500">{{ t('schoolFeedback.feedbacks.detail.answersCount', { count: item.total_responses }) }}</p>

          <template v-if="item.type === 'Scale'">
            <p class="text-sm">{{ t('schoolFeedback.feedbacks.detail.average') }} <span class="font-bold text-teal-700">{{ item.summary.average ?? 0 }}</span> / 5</p>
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
    </div>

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

    <div class="space-y-3">
      <h3 class="text-lg font-bold text-slate-800">{{ t('schoolFeedback.feedbacks.detail.responsesTitle') }}</h3>

      <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
        <AcademicPeriodFilter
          :academic-years="filterOptions?.data?.academic_years || []"
          :periods="periodOptions"
          :academic-year-id="lockedAcademicYearId"
          :period-id="feedback?.internship_period_id"
          disabled
        />

        <div class="flex flex-col sm:flex-row gap-4 flex-wrap">
          <div class="flex-1 min-w-64">
            <Input
              v-model="filters.search"
              :placeholder="t('schoolFeedback.feedbacks.detail.searchPlaceholder')"
              class="w-full"
              @update:model-value="resetPage"
            />
          </div>

          <div v-if="canReadClasses" class="w-full sm:w-56">
            <AsyncSelect
              v-model:search="majorSearch"
              :model-value="filters.major_id ?? null"
              :options="majorOptions"
              :loading="isFetchingMajors"
              :placeholder="t('schoolFeedback.feedbacks.detail.majorPlaceholder')"
              clearable
              @update:model-value="(v) => { filters.major_id = v === null ? undefined : Number(v); resetPage(); }"
            />
          </div>

          <div v-if="canReadClasses" class="w-full sm:w-56">
            <AsyncSelect
              v-model:search="classSearch"
              :model-value="filters.class_id ?? null"
              :options="classOptions"
              :loading="isFetchingClasses"
              :placeholder="t('schoolFeedback.feedbacks.detail.classPlaceholder')"
              clearable
              @update:model-value="(v) => { filters.class_id = v === null ? undefined : Number(v); resetPage(); }"
            />
          </div>
        </div>
      </FilterContainer>

      <BaseTable
        :columns="columns"
        :data="responsesData?.data?.data || []"
        :is-loading="isLoadingResponses"
        :page-index="pageIndex"
        :page-count="responsesData?.data?.meta?.last_page || 1"
        :total-data="responsesData?.data?.meta?.total"
        :per-page="perPage"
        :can-previous-page="pageIndex > 1"
        :can-next-page="pageIndex < (responsesData?.data?.meta?.last_page || 1)"
        @update:page-index="handlePageChange"
        @update:per-page="handlePerPageChange"
      />
    </div>
  </div>
</template>
