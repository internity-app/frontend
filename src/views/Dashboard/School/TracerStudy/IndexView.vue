<script setup lang="ts">
import { h, ref, computed } from 'vue';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTracerStudiesQuery, useTracerStudySummaryQuery } from '@/hooks/School/TracerStudy/tracerStudy.queries';
import { useExportTracerStudyMutation } from '@/hooks/School/TracerStudy/tracerStudy.mutations';
import { usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import { useAuthStore } from '@/stores/auth';
import ArchiveDownloadDialog from './_components/ArchiveDownloadDialog.vue';
import TracerSummaryPanel from './_components/TracerSummaryPanel.vue';
import { GraduationCap, Download, Archive, Loader2 } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import { CAREER_STATUS_OPTIONS, CAREER_STATUS_LABELS } from '@/types/School/TracerStudy/tracerStudy';
import type {
  AlumniCareerStatus,
  TracerStudy,
  TracerStudyFilters,
  TracerStudySummaryFilters,
} from '@/types/School/TracerStudy/tracerStudy';

type TabKey = 'data' | 'summary';

const authStore = useAuthStore();

const canExport = computed(() => authStore.hasPermission('tracer-study:export'));
// Mengikuti ExportAlumniArchiveZipRequest::authorize
const canDownloadArchive = computed(() =>
  authStore.hasPermission('alumni-archive:read') ||
  authStore.hasPermission('alumni-archive:approve') ||
  authStore.hasPermission('certificates:read') ||
  authStore.isSuperAdmin
);

const activeTab = ref<TabKey>('data');
const pageIndex = ref(1);
const showArchiveDialog = ref(false);

const filters = ref<TracerStudyFilters>({
  page: 1,
  per_page: 10,
  search: '',
  academic_year_id: undefined,
  major_id: undefined,
  career_status: undefined,
  is_major_aligned: undefined,
});

const queryFilters = computed(() => {
  const f: TracerStudyFilters = { page: filters.value.page || 1, per_page: filters.value.per_page || 10 };
  if (filters.value.search) f.search = filters.value.search;
  if (filters.value.academic_year_id) f.academic_year_id = filters.value.academic_year_id;
  if (filters.value.major_id) f.major_id = filters.value.major_id;
  if (filters.value.career_status) f.career_status = filters.value.career_status;
  if (filters.value.is_major_aligned) f.is_major_aligned = filters.value.is_major_aligned;
  return f;
});

const exportFilters = computed(() => {
  const { page: _page, per_page: _perPage, ...rest } = queryFilters.value;
  return rest;
});

const summaryFilters = computed<TracerStudySummaryFilters>(() => {
  const f: TracerStudySummaryFilters = {};
  if (filters.value.academic_year_id) f.academic_year_id = filters.value.academic_year_id;
  return f;
});

const { data, isLoading } = useTracerStudiesQuery(queryFilters);
const { data: summaryData, isLoading: isSummaryLoading } = useTracerStudySummaryQuery(summaryFilters);
const { data: filterOptions } = usePlacementFilterOptionsQuery();
const { data: majorsData } = useSchoolMajorsListQuery();
const { mutate: exportTracer, isPending: isExporting } = useExportTracerStudyMutation();

const majorOptions = computed(() => majorsData.value?.data?.data || []);

const hasActiveFilters = computed(() =>
  (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
  filters.value.academic_year_id !== undefined ||
  filters.value.major_id !== undefined ||
  filters.value.career_status !== undefined ||
  filters.value.is_major_aligned !== undefined
);

const handleResetFilters = () => {
  filters.value = {
    page: 1,
    per_page: 10,
    search: '',
    academic_year_id: undefined,
    major_id: undefined,
    career_status: undefined,
    is_major_aligned: undefined,
  };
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

const handleExport = () => {
  exportTracer(exportFilters.value);
};

const getCareerVariant = (status: AlumniCareerStatus | null): BadgeVariants['variant'] => {
  switch (status) {
    case 'Employed': return 'success';
    case 'HigherEducation': return 'teal';
    case 'Entrepreneur': return 'navy';
    case 'Other':
    default: return 'secondary';
  }
};

const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';

const columns: ColumnDef<TracerStudy>[] = [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, 'No'),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * (filters.value.per_page || 10) + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    id: 'student',
    header: 'Alumni',
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.student?.full_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.student?.student_number || '-')
    ])
  },
  {
    id: 'class',
    header: 'Kelas / Jurusan',
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'text-sm text-slate-700' }, row.original.student?.class_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.student?.major_name || '-')
    ])
  },
  {
    id: 'academic_year',
    header: 'Tahun Ajaran',
    cell: ({ row }) => h('span', { class: 'text-xs text-slate-600' }, row.original.academic_year_name || '-')
  },
  {
    accessorKey: 'career_status',
    header: 'Status Karier',
    cell: ({ row }) => h(Badge, {
      variant: getCareerVariant(row.original.career_status)
    }, () => row.original.career_status ? CAREER_STATUS_LABELS[row.original.career_status] : '-')
  },
  {
    id: 'institution',
    header: 'Instansi / Posisi',
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'text-sm text-slate-700' }, row.original.institution_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.position_or_major || '-')
    ])
  },
  {
    accessorKey: 'is_major_aligned',
    header: 'Kesesuaian Jurusan',
    cell: ({ row }) => h(Badge, {
      variant: row.original.is_major_aligned ? 'success' : 'outline'
    }, () => row.original.is_major_aligned ? 'Sesuai' : 'Tidak Sesuai')
  },
  {
    id: 'waiting',
    header: 'Masa Tunggu',
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700' },
      row.original.waiting_period_months !== null ? `${row.original.waiting_period_months} bulan` : '-')
  },
  {
    id: 'submitted_at',
    header: 'Diisi Pada',
    cell: ({ row }) => h('span', { class: 'text-xs text-slate-600' }, formatDate(row.original.submitted_at))
  },
];
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      title="Tracer Study Alumni"
      subtitle="Pantau keterserapan alumni (bekerja, kuliah, wirausaha) dan unduh arsip dokumen PKL."
      :icon="GraduationCap"
    >
      <template #action>
        <div class="flex gap-2">
          <Button v-if="canDownloadArchive" variant="outline" @click="showArchiveDialog = true">
            <Archive class="w-4 h-4 " /> Unduh Arsip
          </Button>
          <Button v-if="canExport" variant="navy" :disabled="isExporting" @click="handleExport">
            <Loader2 v-if="isExporting" class="w-4 h-4 mr-2 animate-spin" />
            <Download v-else class="w-4 h-4 " />
            Ekspor
          </Button>
        </div>
      </template>
    </PageHeader>

    <div class="flex gap-2">
      <Button :variant="activeTab === 'data' ? 'navy' : 'outline'" @click="activeTab = 'data'">Data Alumni</Button>
      <Button :variant="activeTab === 'summary' ? 'navy' : 'outline'" @click="activeTab = 'summary'">Ringkasan</Button>
    </div>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
        <!-- Backend tracer hanya memfilter tahun ajaran (tanpa periode PKL), jadi memakai Select biasa -->
        <Select
          :model-value="filters.academic_year_id ? String(filters.academic_year_id) : 'all'"
          @update:model-value="(v) => { filters.academic_year_id = v === 'all' ? undefined : Number(v); resetPage(); }"
        >
          <SelectTrigger class="w-full"><SelectValue placeholder="Tahun Ajaran" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Tahun Ajaran</SelectItem>
            <SelectItem v-for="ay in filterOptions?.data?.academic_years || []" :key="ay.id" :value="String(ay.id)">
              {{ ay.name }}{{ ay.is_active ? ' (Aktif)' : '' }}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div v-if="activeTab === 'data'" class="flex flex-col sm:flex-row gap-4 flex-wrap">
        <div class="flex-1 min-w-64">
          <Input
            v-model="filters.search"
            placeholder="Cari nama, NIS, instansi, atau posisi..."
            class="w-full"
            @update:model-value="resetPage"
          />
        </div>

        <div class="w-full sm:w-56">
          <Select
            :model-value="filters.major_id ? String(filters.major_id) : 'all'"
            @update:model-value="(v) => { filters.major_id = v === 'all' ? undefined : Number(v); resetPage(); }"
          >
            <SelectTrigger class="w-full"><SelectValue placeholder="Jurusan" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Jurusan</SelectItem>
              <SelectItem v-for="m in majorOptions" :key="m.id" :value="String(m.id)">{{ m.name }}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="w-full sm:w-56">
          <Select
            :model-value="filters.career_status ?? 'all'"
            @update:model-value="(v) => { filters.career_status = v === 'all' ? undefined : (v as AlumniCareerStatus); resetPage(); }"
          >
            <SelectTrigger class="w-full"><SelectValue placeholder="Status Karier" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Status Karier</SelectItem>
              <SelectItem v-for="st in CAREER_STATUS_OPTIONS" :key="st" :value="st">{{ CAREER_STATUS_LABELS[st] }}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="w-full sm:w-56">
          <Select
            :model-value="filters.is_major_aligned ?? 'all'"
            @update:model-value="(v) => { filters.is_major_aligned = v === 'all' ? undefined : (v === 'true' ? 'true' : 'false'); resetPage(); }"
          >
            <SelectTrigger class="w-full"><SelectValue placeholder="Kesesuaian Jurusan" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Kesesuaian</SelectItem>
              <SelectItem value="true">Sesuai Jurusan</SelectItem>
              <SelectItem value="false">Tidak Sesuai Jurusan</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </FilterContainer>

    <BaseTable
      v-if="activeTab === 'data'"
      :columns="columns"
      :data="data?.data?.data || []"
      :is-loading="isLoading"
      :page-index="pageIndex"
      :page-count="data?.data?.meta?.last_page || 1"
      :total-data="data?.data?.meta?.total"
      :per-page="filters.per_page || 10"
      :can-previous-page="pageIndex > 1"
      :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
      @update:page-index="handlePageChange"
      @update:per-page="handlePerPageChange"
    />

    <TracerSummaryPanel
      v-else
      :summary="summaryData?.data"
      :is-loading="isSummaryLoading"
    />

    <ArchiveDownloadDialog
      v-model:open="showArchiveDialog"
      :filter-options="filterOptions?.data"
      :majors="majorOptions"
    />
  </div>
</template>
