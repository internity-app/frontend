<script setup lang="ts">
import { h, ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  useFeedbackDetailQuery,
  useFeedbackReportQuery,
  useFeedbackResponsesQuery,
} from '@/hooks/School/Feedbacks/feedback.queries';
import { useExportFeedbackResponsesMutation } from '@/hooks/School/Feedbacks/feedback.mutations';
import { usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { useSchoolClassesQuery } from '@/hooks/School/Classes/schoolClass.queries';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import { ClipboardList, Edit, Eye, Loader2, FileSpreadsheet, FileText } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import {
  FEEDBACK_TARGET_ROLE_LABELS,
  FEEDBACK_QUESTION_TYPE_LABELS,
} from '@/types/School/Feedbacks/feedback';
import type {
  FeedbackResponse,
  FeedbackResponseFilters,
  FeedbackExportFormat,
  FeedbackReportQuestion,
} from '@/types/School/Feedbacks/feedback';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const feedbackId = computed(() => Number(route.params.id));
// Catatan: backend memakai `feedbacks:create` untuk mengubah survei (UpdateFeedbackRequest::authorize)
const canManage = computed(() => authStore.hasPermission('feedbacks:create'));
const canExport = computed(() => authStore.hasPermission('feedbacks:export'));

const { data: feedbackData, isLoading: isLoadingFeedback, isError: isFeedbackError } = useFeedbackDetailQuery(feedbackId);
const { data: reportData, isLoading: isLoadingReport, isError: isReportError } = useFeedbackReportQuery(feedbackId);
const feedback = computed(() => feedbackData.value?.data);
const report = computed(() => reportData.value?.data);

// ---------- Filter respon ----------
const pageIndex = ref(1);
const filters = ref<FeedbackResponseFilters>({
  page: 1,
  per_page: 10,
  search: '',
  class_id: undefined,
  major_id: undefined,
  internship_period_id: undefined,
});
// Tahun ajaran hanya mempersempit pilihan periode (backend memfilter lewat internship_period_id),
// jadi tidak dihitung sebagai filter aktif.
const academicYearId = ref<number | undefined>(undefined);

const baseFilters = computed(() => {
  const f: FeedbackResponseFilters = { school_feedback_id: feedbackId.value };
  if (filters.value.search) f.search = filters.value.search;
  if (filters.value.class_id) f.class_id = filters.value.class_id;
  if (filters.value.major_id) f.major_id = filters.value.major_id;
  if (filters.value.internship_period_id) f.internship_period_id = filters.value.internship_period_id;
  return f;
});

const queryFilters = computed<FeedbackResponseFilters>(() => ({
  ...baseFilters.value,
  page: filters.value.page || 1,
  per_page: filters.value.per_page || 10,
}));

const { data: responsesData, isLoading: isLoadingResponses } = useFeedbackResponsesQuery(queryFilters);
// Opsi filter hanya dimuat bila izinnya ada: placements:read untuk periode, classes:read untuk jurusan dan kelas
// (Pembimbing Sekolah tidak punya classes:read sehingga sebelumnya memicu toast 403)
const canReadPlacements = computed(() => authStore.hasPermission('placements:read'));
const canReadClasses = computed(() => authStore.hasPermission('classes:read'));

const { data: filterOptions } = usePlacementFilterOptionsQuery(canReadPlacements);
const classFilters = ref<Record<string, string | number>>({ per_page: 100 });
const { data: classesData } = useSchoolClassesQuery(classFilters, canReadClasses);
const { data: majorsData } = useSchoolMajorsListQuery(canReadClasses);
const { mutate: exportResponses, isPending: isExporting } = useExportFeedbackResponsesMutation();

const hasActiveFilters = computed(() => (
  (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
  filters.value.class_id !== undefined ||
  filters.value.major_id !== undefined ||
  filters.value.internship_period_id !== undefined
));

const handleResetFilters = () => {
  filters.value = { page: 1, per_page: 10, search: '', class_id: undefined, major_id: undefined, internship_period_id: undefined };
  academicYearId.value = undefined;
  pageIndex.value = 1;
};

const resetPage = () => {
  filters.value.page = 1;
  pageIndex.value = 1;
};

const handlePageChange = (newPage: number) => {
  filters.value.page = newPage;
  pageIndex.value = newPage;
};

const handlePerPageChange = (newPerPage: number) => {
  filters.value.per_page = newPerPage;
  filters.value.page = 1;
  pageIndex.value = 1;
};

const handleExport = (format: FeedbackExportFormat) => {
  exportResponses({ ...baseFilters.value, format });
};

// ---------- Tabel respon ----------
const formatDateTime = (value: string | null) =>
  value
    ? new Date(value).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '-';

const columns: ColumnDef<FeedbackResponse>[] = [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, 'No'),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * (filters.value.per_page || 10) + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    id: 'responder',
    header: 'Responden',
    cell: ({ row }) => h('span', { class: 'font-bold text-navy-internity' }, row.original.responder?.full_name || '-'),
  },
  {
    id: 'student',
    header: 'Siswa Terkait',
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
    header: 'Dikirim',
    cell: ({ row }) => h('span', { class: 'text-xs text-slate-600' }, formatDateTime(row.original.submitted_at)),
  },
  {
    id: 'actions',
    header: 'Aksi',
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      h(Button, {
        variant: 'outline',
        size: 'icon',
        title: 'Detail Respon',
        onClick: () => router.push({ name: 'school.feedbacks.responses.detail', params: { id: feedbackId.value, responseId: row.original.id } }),
      }, () => h(Eye, { class: 'w-4 h-4' })),
    ]),
  },
];

// ---------- Rekap ----------
const distributionEntries = (question: FeedbackReportQuestion) =>
  Object.entries(question.summary.distribution ?? {}).sort(([a], [b]) => a.localeCompare(b, 'id', { numeric: true }));

const distributionPercent = (question: FeedbackReportQuestion, count: number) =>
  question.total_responses > 0 ? Math.round((count / question.total_responses) * 100) : 0;
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      title="Detail Survei"
      subtitle="Rekap jawaban dan daftar respon survei."
      backUrl="/dashboard/school/feedbacks"
      :icon="ClipboardList"
    >
      <template #action>
        <div class="flex gap-2">
          <Button v-if="canExport" variant="outline" :disabled="isExporting" @click="handleExport('excel')">
            <FileSpreadsheet class="w-4 h-4" />
            Ekspor Excel
          </Button>
          <Button v-if="canExport" variant="outline" :disabled="isExporting" @click="handleExport('pdf')">
            <FileText class="w-4 h-4" />
            Ekspor PDF
          </Button>
          <Button v-if="canManage" variant="navy" @click="router.push({ name: 'school.feedbacks.edit', params: { id: feedbackId } })">
            <Edit class="w-4 h-4" />
            Edit
          </Button>
        </div>
      </template>
    </SubpageHeader>

    <div v-if="isLoadingFeedback" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <div v-else-if="isFeedbackError" class="bg-white rounded-md border shadow-sm p-6 text-sm text-red-600">
      Detail survei gagal dimuat. Muat ulang halaman untuk mencoba lagi.
    </div>

    <div v-else-if="feedback" class="bg-white rounded-md border shadow-sm p-6 space-y-4">
      <div class="flex items-center justify-between gap-4">
        <h3 class="text-lg font-bold text-navy-internity">{{ feedback.title }}</h3>
        <Badge :variant="feedback.is_active ? 'success' : 'secondary'">{{ feedback.is_active ? 'Aktif' : 'Nonaktif' }}</Badge>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t">
        <div>
          <p class="text-xs font-semibold text-slate-500 uppercase">Target Responden</p>
          <Badge variant="outline">{{ FEEDBACK_TARGET_ROLE_LABELS[feedback.target_role] ?? feedback.target_role }}</Badge>
        </div>
        <div>
          <p class="text-xs font-semibold text-slate-500 uppercase">Jumlah Pertanyaan</p>
          <p class="text-sm">{{ feedback.questions.length }}</p>
        </div>
        <div>
          <p class="text-xs font-semibold text-slate-500 uppercase">Total Respon</p>
          <p class="text-sm">{{ report?.total_responses ?? '-' }}</p>
        </div>
      </div>
    </div>

    <div class="space-y-3">
      <h3 class="text-lg font-bold text-slate-800">Rekap Jawaban</h3>

      <div v-if="isLoadingReport" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
        <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
      </div>

      <div v-else-if="isReportError" class="bg-white rounded-md border shadow-sm p-6 text-sm text-red-600">
        Rekap jawaban gagal dimuat. Muat ulang halaman untuk mencoba lagi.
      </div>

      <div v-else-if="!report || report.report.length === 0" class="bg-white rounded-md border shadow-sm p-6 text-sm text-slate-500">
        Survei ini belum memiliki pertanyaan.
      </div>

      <div v-else class="space-y-4">
        <div
          v-for="(item, idx) in report.report"
          :key="item.question_id"
          class="bg-white rounded-md border shadow-sm p-5 space-y-3"
        >
          <div class="flex items-start justify-between gap-3">
            <p class="text-sm font-bold text-navy-internity">{{ idx + 1 }}. {{ item.question_text }}</p>
            <Badge variant="outline">{{ FEEDBACK_QUESTION_TYPE_LABELS[item.type] ?? item.type }}</Badge>
          </div>
          <p class="text-xs text-slate-500">{{ item.total_responses }} jawaban</p>

          <template v-if="item.type === 'Scale'">
            <p class="text-sm">Rata-rata: <span class="font-bold text-teal-700">{{ item.summary.average ?? 0 }}</span> / 5</p>
          </template>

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

          <ul v-else class="space-y-2">
            <li
              v-for="(answer, answerIdx) in item.summary.answers ?? []"
              :key="answerIdx"
              class="text-sm text-slate-700 rounded-md bg-slate-50 border border-slate-200 px-3 py-2"
            >
              {{ answer }}
            </li>
          </ul>
        </div>
      </div>
    </div>

    <div class="space-y-3">
      <h3 class="text-lg font-bold text-slate-800">Daftar Respon</h3>

      <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
        <AcademicPeriodFilter
          :academic-years="filterOptions?.data?.academic_years || []"
          :periods="filterOptions?.data?.internship_periods || []"
          v-model:academic-year-id="academicYearId"
          v-model:period-id="filters.internship_period_id"
          @update:period-id="resetPage"
        />

        <div class="flex flex-col sm:flex-row gap-4 flex-wrap">
          <div class="flex-1 min-w-64">
            <Input
              v-model="filters.search"
              placeholder="Cari nama responden atau siswa..."
              class="w-full"
              @update:model-value="resetPage"
            />
          </div>

          <div class="w-full sm:w-56">
            <Select
              :model-value="filters.major_id ? String(filters.major_id) : 'all'"
              @update:model-value="(v) => { filters.major_id = v === 'all' ? undefined : Number(v); resetPage(); }"
            >
              <SelectTrigger class="w-full">
                <SelectValue placeholder="Jurusan" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Jurusan</SelectItem>
                <SelectItem v-for="m in majorsData?.data?.data || []" :key="m.id" :value="String(m.id)">
                  {{ m.code }} - {{ m.name }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div class="w-full sm:w-56">
            <Select
              :model-value="filters.class_id ? String(filters.class_id) : 'all'"
              @update:model-value="(v) => { filters.class_id = v === 'all' ? undefined : Number(v); resetPage(); }"
            >
              <SelectTrigger class="w-full">
                <SelectValue placeholder="Kelas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Kelas</SelectItem>
                <SelectItem v-for="c in classesData?.data?.data || []" :key="c.id" :value="String(c.id)">
                  {{ c.name }}
                </SelectItem>
              </SelectContent>
            </Select>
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
        :per-page="filters.per_page || 10"
        :can-previous-page="pageIndex > 1"
        :can-next-page="pageIndex < (responsesData?.data?.meta?.last_page || 1)"
        @update:page-index="handlePageChange"
        @update:per-page="handlePerPageChange"
      />
    </div>
  </div>
</template>
