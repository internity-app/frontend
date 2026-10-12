<script setup lang="ts">
import { h, ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { confirmDialog } from '@/lib/confirm';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useBranchesQuery, useCompanyOptionsQuery } from '@/hooks/Company/Branches/branch.queries';
import { useCalendarOverridesQuery } from '@/hooks/Company/CalendarOverrides/calendarOverride.queries';
import { useDeleteCalendarOverrideMutation } from '@/hooks/Company/CalendarOverrides/calendarOverride.mutations';
import { CalendarOff, Plus, Edit, Trash2 } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { BranchFilters } from '@/types/Company/Branches/branch';
import {
  OVERRIDE_TYPE_OPTIONS,
  type CalendarOverride,
  type CalendarOverrideFilters,
  type OverrideType,
} from '@/types/Company/CalendarOverrides/calendarOverride';

const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('schedules-override:create'));
const canUpdate = computed(() => authStore.hasPermission('schedules-override:update'));
const canDelete = computed(() => authStore.hasPermission('schedules-override:delete'));

// Akun perusahaan otomatis dibatasi ke perusahaannya sendiri, jadi filter perusahaan hanya untuk akun lain
const showCompanyFilter = computed(() => !authStore.isCompanyUser);
const canListCompanies = computed(() => showCompanyFilter.value && authStore.hasPermission('companies:read'));
const { data: companiesData } = useCompanyOptionsQuery(canListCompanies);
const companyOptions = computed(() => companiesData.value?.data?.data ?? []);

const pageIndex = ref(1);
const perPage = ref(10);
const companyId = ref<number | undefined>(undefined);
const branchId = ref<number | undefined>(undefined);
const overrideType = ref<OverrideType | undefined>(undefined);

const branchFilters = computed<BranchFilters>(() => {
  const f: BranchFilters = { per_page: 100 };
  if (companyId.value) f.company_id = companyId.value;
  return f;
});
// GET company/branches butuh company-branches:read; tanpa izin itu filter cabang tidak dimuat (bukan 403)
const canReadBranches = computed(() => authStore.hasPermission('company-branches:read'));
const { data: branchesData } = useBranchesQuery(branchFilters, canReadBranches);
const branchOptions = computed(() => branchesData.value?.data?.data ?? []);

const queryFilters = computed<CalendarOverrideFilters>(() => {
  const f: CalendarOverrideFilters = { page: pageIndex.value, per_page: perPage.value };
  if (companyId.value) f.company_id = companyId.value;
  if (branchId.value) f.company_branch_id = branchId.value;
  if (overrideType.value) f.override_type = overrideType.value;
  return f;
});

const { data, isLoading } = useCalendarOverridesQuery(queryFilters);
const { mutate: deleteOverride, isPending: isDeleting } = useDeleteCalendarOverrideMutation();

const hasActiveFilters = computed(
  () => companyId.value !== undefined || branchId.value !== undefined || overrideType.value !== undefined
);

const handleResetFilters = () => {
  companyId.value = undefined;
  branchId.value = undefined;
  overrideType.value = undefined;
  pageIndex.value = 1;
};

const handleCompanyChange = (value: unknown) => {
  companyId.value = value === 'all' ? undefined : Number(value);
  branchId.value = undefined;
  pageIndex.value = 1;
};

const handleBranchChange = (value: unknown) => {
  branchId.value = value === 'all' ? undefined : Number(value);
  pageIndex.value = 1;
};

const handleTypeChange = (value: unknown) => {
  overrideType.value = value === 'all' ? undefined : (String(value) as OverrideType);
  pageIndex.value = 1;
};

const handlePerPageChange = (value: number) => {
  perPage.value = value;
  pageIndex.value = 1;
};

const handleDelete = async (item: CalendarOverride) => {
  const confirmed = await confirmDialog({
    title: 'Hapus Pengecualian Kalender',
    message: `Hapus pengecualian kalender cabang ${item.branch_name ?? ''} untuk periode ${formatRange(item)}?`
  });
  if (confirmed) deleteOverride(item.id);
};

const MS_PER_DAY = 86400000;

const parseDate = (value: string) => {
  const [year, month, day] = value.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
};

const formatDate = (value: string) =>
  new Date(parseDate(value)).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

const dayCount = (item: CalendarOverride) => Math.round((parseDate(item.end_date) - parseDate(item.start_date)) / MS_PER_DAY) + 1;

function formatRange(item: CalendarOverride) {
  return item.start_date === item.end_date
    ? formatDate(item.start_date)
    : `${formatDate(item.start_date)} - ${formatDate(item.end_date)}`;
}

const columns: ColumnDef<CalendarOverride>[] = [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, 'No'),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  {
    id: 'branch',
    header: 'Cabang',
    cell: ({ row }) => h('span', { class: 'font-bold text-navy-internity' }, row.original.branch_name || '-')
  },
  {
    id: 'range',
    header: 'Rentang Tanggal',
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'text-sm text-slate-700' }, formatRange(row.original)),
      h('span', { class: 'text-xs text-slate-500' }, `${dayCount(row.original)} hari`)
    ])
  },
  {
    id: 'type',
    header: 'Tipe',
    cell: ({ row }) => {
      const isHoliday = row.original.override_type === 'Holiday';
      const option = OVERRIDE_TYPE_OPTIONS.find(o => o.value === row.original.override_type);
      return h(Badge, { variant: isHoliday ? 'destructive' : 'success' }, () => option?.label ?? row.original.override_type);
    }
  },
  {
    id: 'notes',
    header: 'Catatan',
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-600 line-clamp-2' }, row.original.notes || '-')
  },
  {
    id: 'actions',
    header: 'Aksi',
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      canUpdate.value && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: 'Edit',
        onClick: () => router.push({ name: 'company.calendar-overrides.edit', params: { id: row.original.id } })
      }, () => h(Edit, { class: 'w-4 h-4' })),
      canDelete.value && h(Button, {
        variant: 'destructive',
        size: 'icon',
        title: 'Hapus',
        disabled: isDeleting.value,
        onClick: () => handleDelete(row.original)
      }, () => h(Trash2, { class: 'w-4 h-4' }))
    ])
  }
];
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      title="Libur & Pengecualian Cabang"
      subtitle="Atur hari libur khusus dan hari kerja pengganti untuk setiap cabang perusahaan."
      :icon="CalendarOff"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'company.calendar-overrides.create' })">
          <Plus class="w-4 h-4 " /> Tambah Pengecualian
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4">
        <div v-if="showCompanyFilter && companyOptions.length > 0" class="w-full sm:w-64">
          <Select :model-value="companyId ? String(companyId) : 'all'" @update:model-value="handleCompanyChange">
            <SelectTrigger class="w-full"><SelectValue placeholder="Perusahaan" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Perusahaan</SelectItem>
              <SelectItem v-for="company in companyOptions" :key="company.id" :value="String(company.id)">
                {{ company.name }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="w-full">
          <Select :model-value="branchId ? String(branchId) : 'all'" @update:model-value="handleBranchChange">
            <SelectTrigger class="w-full"><SelectValue placeholder="Cabang" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Cabang</SelectItem>
              <SelectItem v-for="branch in branchOptions" :key="branch.id" :value="String(branch.id)">
                {{ branch.name }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="w-full">
          <Select :model-value="overrideType ?? 'all'" @update:model-value="handleTypeChange">
            <SelectTrigger class="w-full"><SelectValue placeholder="Tipe" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Tipe</SelectItem>
              <SelectItem v-for="opt in OVERRIDE_TYPE_OPTIONS" :key="opt.value" :value="opt.value">
                {{ opt.label }}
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
      :per-page="perPage"
      :can-previous-page="pageIndex > 1"
      :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
      @update:page-index="(val: number) => pageIndex = val"
      @update:per-page="handlePerPageChange"
    />
  </div>
</template>
