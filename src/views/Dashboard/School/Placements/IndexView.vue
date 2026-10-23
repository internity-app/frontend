<script setup lang="ts">
import { formatDate } from '@/lib/date';
import { h, ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { usePlacementsQuery, usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { useDeletePlacementMutation, useExportPlacementDocumentationsMutation } from '@/hooks/School/Placements/placement.mutations';
import ImportPlacementModal from './_components/ImportPlacementModal.vue';
import ExportPlacementDialog from './_components/ExportPlacementDialog.vue';
import { MapPin, Plus, Edit, Trash2, Download, GraduationCap, FileDown } from 'lucide-vue-next';
import { confirmDialog } from '@/lib/confirm';
import { useAuthStore } from '@/stores/auth';
import type { ColumnDef } from '@tanstack/vue-table';
import { PLACEMENT_STATUS_OPTIONS } from '@/types/School/Placements/placement';
import type { Placement, PlacementFilters, PlacementStatus } from '@/types/School/Placements/placement';

const router = useRouter();
const { t, te } = useI18n();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('placements:create'));
const canUpdate = computed(() => authStore.hasPermission('placements:update'));
const canDelete = computed(() => authStore.hasPermission('placements:delete'));
const canFinalize = computed(() =>
  authStore.hasPermission('alumni-archive:update') ||
  authStore.hasPermission('alumni-archive:approve') ||
  authStore.hasPermission('placements:update')
);
const canExport = computed(() => authStore.hasPermission('placements:export'));

const pageIndex = ref(1);
const showImportModal = ref(false);
const showExportDialog = ref(false);

const filters = ref<PlacementFilters>({
  page: 1,
  per_page: 10,
  search: '',
  status: undefined,
  company_id: undefined,
  internship_period_id: undefined,
  school_supervisor_id: undefined
});
const academicYearId = ref<number | undefined>(undefined);

const debouncedSearch = useDebounce(computed(() => filters.value.search ?? ''), 400);

watch(debouncedSearch, () => {
  filters.value.page = 1;
  pageIndex.value = 1;
});

const queryFilters = computed(() => {
  const f: PlacementFilters = { page: filters.value.page || 1, per_page: filters.value.per_page || 10 };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filters.value.status) f.status = filters.value.status;
  if (filters.value.company_id) f.company_id = filters.value.company_id;
  if (filters.value.internship_period_id) f.internship_period_id = filters.value.internship_period_id;
  if (filters.value.school_supervisor_id) f.school_supervisor_id = filters.value.school_supervisor_id;
  return f;
});

const { data, isLoading } = usePlacementsQuery(queryFilters);
const { data: filterOptions } = usePlacementFilterOptionsQuery();
const { mutate: deletePlacement, isPending: isDeleting } = useDeletePlacementMutation();
const { mutate: exportDocumentations, isPending: isExportingDocs } = useExportPlacementDocumentationsMutation();

const hasActiveFilters = computed(() => {
  return (
    (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
    filters.value.status !== undefined ||
    filters.value.company_id !== undefined ||
    filters.value.internship_period_id !== undefined ||
    filters.value.school_supervisor_id !== undefined ||
    academicYearId.value !== undefined
  );
});

const handleResetFilters = () => {
  filters.value = { page: 1, per_page: 10, search: '', status: undefined, company_id: undefined, internship_period_id: undefined, school_supervisor_id: undefined };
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

const handleEdit = (id: number) => {
  router.push({ name: 'school.placements.edit', params: { id } });
};

const handleDelete = async (id: number) => {
  const confirmed = await confirmDialog({
    title: t('schoolPlacement.placements.index.deleteConfirm.title'),
    message: t('schoolPlacement.placements.index.deleteConfirm.message')
  });
  if (confirmed) {
    deletePlacement(id);
  }
};

const getStatusVariant = (status: PlacementStatus): BadgeVariants['variant'] => {
  switch (status) {
    case 'Active': return 'success';
    case 'Pending': return 'warning';
    case 'Completed': return 'teal';
    case 'Cancelled': return 'destructive';
    case 'Dropped': return 'outline';
    case 'Draft':
    default: return 'secondary';
  }
};

const getStatusLabel = (status: PlacementStatus) => {
  const key = `companyOps.allocations.status.${status}`;
  return te(key) ? t(key) : status;
};

const getPlacementLocation = (placement: Placement) => {
  switch (placement.placement_type) {
    case 'Industry':
      return {
        title: placement.company?.name || '-',
        subtitle: placement.company_branch?.name
          ? t('schoolPlacement.placements.location.branch', { name: placement.company_branch.name })
          : t('schoolPlacement.placements.location.industry')
      };
    case 'Entrepreneurship':
      return {
        title: t('schoolPlacement.placements.location.entrepreneurshipTitle'),
        subtitle: t('schoolPlacement.placements.location.entrepreneurshipSubtitle')
      };
    case 'School':
      return {
        title: placement.school_name || t('schoolPlacement.placements.location.schoolTitle'),
        subtitle: t('schoolPlacement.placements.location.schoolSubtitle')
      };
    default:
      return { title: placement.company?.name || '-', subtitle: '' };
  }
};

const getDurationDays = (start: string | null, end: string | null) => {
  if (!start || !end) return null;
  const diff = Math.round((new Date(end).getTime() - new Date(start).getTime()) / 86400000) + 1;
  return diff > 0 ? diff : null;
};

const columns = computed<ColumnDef<Placement>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolPlacement.placements.columns.no')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * (filters.value.per_page || 10) + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    id: 'student',
    header: t('schoolPlacement.placements.columns.student'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.student?.full_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.student?.student_number || '-')
    ])
  },
  {
    id: 'placement',
    header: t('schoolPlacement.placements.columns.placement'),
    cell: ({ row }) => {
      const location = getPlacementLocation(row.original);
      return h('div', { class: 'flex flex-col' }, [
        h('span', { class: 'text-sm font-semibold text-navy-internity' }, location.title),
        h('span', { class: 'text-xs text-slate-500' }, location.subtitle)
      ]);
    }
  },
  {
    id: 'period',
    header: t('schoolPlacement.placements.columns.period'),
    cell: ({ row }) => h('span', { class: 'text-xs text-slate-600' }, row.original.internship_period?.name || '-')
  },
  {
    id: 'duration',
    header: t('schoolPlacement.placements.columns.duration'),
    cell: ({ row }) => {
      const days = getDurationDays(row.original.start_date, row.original.end_date);
      return h('div', { class: 'flex flex-col' }, [
        h('span', { class: 'text-sm text-slate-700' }, `${formatDate(row.original.start_date)} - ${formatDate(row.original.end_date)}`),
        days ? h('span', { class: 'text-xs text-slate-500' }, t('schoolPlacement.placements.days', { count: days })) : null
      ]);
    }
  },
  {
    accessorKey: 'status',
    header: t('schoolPlacement.placements.columns.status'),
    cell: ({ row }) => h(Badge, {
      variant: getStatusVariant(row.original.status),
      class: row.original.status === 'Dropped' ? 'border-red-300 text-red-600' : undefined
    }, () => getStatusLabel(row.original.status))
  },
  {
    id: 'actions',
    header: t('schoolPlacement.placements.columns.actions'),
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        canExport.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('schoolPlacement.placements.index.downloadDocs'),
          disabled: isExportingDocs.value,
          onClick: () => exportDocumentations({ internship_placement_id: row.original.id })
        }, () => h(Download, { class: 'w-4 h-4 text-slate-600' })),
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('schoolPlacement.placements.index.edit'),
          onClick: () => handleEdit(row.original.id)
        }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })),
        canDelete.value && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: t('schoolPlacement.placements.index.delete'),
          disabled: isDeleting.value,
          onClick: () => handleDelete(row.original.id)
        }, () => h(Trash2, { class: 'w-4 h-4' }))
      ]);
    }
  }
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolPlacement.placements.index.title')"
      :subtitle="t('schoolPlacement.placements.index.subtitle')"
      :icon="MapPin"
    >
      <template #action>
        <div class="flex gap-2">
          <Button v-if="canFinalize" variant="outline" @click="router.push({ name: 'school.placements.finalize' })">
            <GraduationCap class="w-4 h-4 " /> {{ t('schoolPlacement.placements.index.finalize') }}
          </Button>
          <Button v-if="canExport" variant="outline" @click="showExportDialog = true">
            <FileDown class="w-4 h-4 " /> {{ t('schoolPlacement.placements.index.export') }}
          </Button>
          <Button v-if="canCreate" variant="outline" @click="showImportModal = true">
            <Download class="w-4 h-4 " /> {{ t('schoolPlacement.placements.index.import') }}
          </Button>
          <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'school.placements.create' })">
            <Plus class="w-4 h-4 " /> {{ t('schoolPlacement.placements.index.addManual') }}
          </Button>
        </div>
      </template>
    </PageHeader>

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
            :placeholder="t('schoolPlacement.placements.index.searchPlaceholder')"
            class="w-full"
          />
        </div>

        <div class="w-full sm:w-48">
          <Select
            :model-value="filters.status ?? 'all'"
            @update:model-value="(v) => { filters.status = v === 'all' ? undefined : String(v); resetPage(); }"
          >
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolPlacement.placements.index.statusPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPlacement.placements.index.allStatuses') }}</SelectItem>
              <SelectItem v-for="st in PLACEMENT_STATUS_OPTIONS" :key="st" :value="st">
                {{ getStatusLabel(st) }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="w-full sm:w-56">
          <Select
            :model-value="filters.company_id ? String(filters.company_id) : 'all'"
            @update:model-value="(v) => { filters.company_id = v === 'all' ? undefined : Number(v); resetPage(); }"
          >
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolPlacement.placements.index.companyPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPlacement.placements.index.allCompanies') }}</SelectItem>
              <SelectItem v-for="cmp in filterOptions?.data?.companies || []" :key="cmp.id" :value="String(cmp.id)">
                {{ cmp.name }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="w-full sm:w-56">
          <Select
            :model-value="filters.school_supervisor_id ? String(filters.school_supervisor_id) : 'all'"
            @update:model-value="(v) => { filters.school_supervisor_id = v === 'all' ? undefined : Number(v); resetPage(); }"
          >
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolPlacement.placements.index.supervisorPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPlacement.placements.index.allSupervisors') }}</SelectItem>
              <SelectItem v-for="sv in filterOptions?.data?.supervisors || []" :key="sv.id" :value="String(sv.id)">
                {{ sv.name }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </FilterContainer>

    <BaseTable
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

    <ExportPlacementDialog
      v-if="canExport"
      v-model:open="showExportDialog"
      :company-id="filters.company_id"
      :search="filters.search"
      :academic-year-id="academicYearId"
    />

    <ImportPlacementModal
      v-model:open="showImportModal"
      @imported="handleResetFilters" 
    />
  </div>
</template>
