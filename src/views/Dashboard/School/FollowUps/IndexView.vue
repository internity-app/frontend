<script setup lang="ts">
import { h, ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useDebounce } from '@vueuse/core';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useFollowUpsQuery, useFollowUpFilterOptionsQuery } from '@/hooks/School/FollowUps/followUp.queries';
import { useDeleteFollowUpMutation } from '@/hooks/School/FollowUps/followUp.mutations';
import { MessageSquareText, Plus, Edit, Trash2 } from 'lucide-vue-next';
import { confirmDialog } from '@/lib/confirm';
import { FOLLOW_UP_CATEGORY_BADGE } from './_components/followUpHelpers';
import type { ColumnDef } from '@tanstack/vue-table';
import type { FollowUp, FollowUpFilters } from '@/types/School/FollowUps/followUp';
import { FOLLOW_UP_STATUS_LABELS, FOLLOW_UP_CATEGORY_LABELS, type FollowUpCategory } from '@/types/School/FollowUps/followUp';

const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('follow-ups:create'));
const canUpdate = computed(() => authStore.hasPermission('follow-ups:update'));
const canDelete = computed(() => authStore.hasPermission('follow-ups:delete'));

/**
 * FollowUpController::index membuang meta paginator, jadi tabel tanpa pagination
 * dan meminta 100 data sekaligus.
 */
const FOLLOW_UP_LIMIT = 100;

const filters = ref<FollowUpFilters>({
  search: '',
  category: undefined,
  status: undefined,
  internship_period_id: undefined
});

const academicYearId = ref<number | undefined>(undefined);

const debouncedSearch = useDebounce(computed(() => filters.value.search ?? ''), 400);

const queryFilters = computed(() => {
  const f: FollowUpFilters = { per_page: FOLLOW_UP_LIMIT };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filters.value.category) f.category = filters.value.category;
  if (filters.value.status) f.status = filters.value.status;
  if (filters.value.internship_period_id) f.internship_period_id = filters.value.internship_period_id;
  return f;
});

const { data, isLoading } = useFollowUpsQuery(queryFilters);
const { data: filterOptions } = useFollowUpFilterOptionsQuery();
const { mutate: deleteFollowUp, isPending: isDeleting } = useDeleteFollowUpMutation();

const rows = computed(() => data.value?.data ?? []);

const hasActiveFilters = computed(() => {
  return (
    (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
    filters.value.category !== undefined ||
    filters.value.status !== undefined ||
    filters.value.internship_period_id !== undefined
  );
});

const handleResetFilters = () => {
  filters.value = { search: '', category: undefined, status: undefined, internship_period_id: undefined };
  academicYearId.value = undefined;
};

const handleEdit = (id: number) => {
  router.push({ name: 'school.follow-ups.edit', params: { id } });
};

const handleDelete = async (id: number) => {
  const confirmed = await confirmDialog({
    title: 'Hapus Tindak Lanjut',
    message: 'Apakah Anda yakin ingin menghapus data tindak lanjut/monitoring ini?'
  });
  if (confirmed) {
    deleteFollowUp(id);
  }
};

const columns: ColumnDef<FollowUp>[] = [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, 'No'),
    cell: ({ row }) => h('div', { class: 'text-center' }, row.index + 1),
  },
  {
    id: 'placement',
    header: 'Siswa / Penempatan',
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.student_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.company_name || '-')
    ])
  },
  {
    accessorKey: 'category',
    header: 'Kategori',
    cell: ({ row }) => {
      const badge = FOLLOW_UP_CATEGORY_BADGE[row.original.category];
      return h(Badge, { variant: badge?.variant ?? 'outline', class: 'gap-1.5 px-2.5 py-1' }, () => [
        badge ? h(badge.icon, { class: 'w-3.5 h-3.5' }) : null,
        FOLLOW_UP_CATEGORY_LABELS[row.original.category] ?? row.original.category,
      ]);
    }
  },
  {
    accessorKey: 'content',
    header: 'Isi / Catatan',
    cell: ({ row }) => h('span', { class: 'text-sm line-clamp-2' }, row.original.content)
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => h(
      Badge,
      { variant: row.original.status === 'Completed' ? 'success' : 'warning' },
      () => FOLLOW_UP_STATUS_LABELS[row.original.status] ?? row.original.status
    )
  },
  {
    id: 'actions',
    header: 'Aksi',
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: 'Edit',
          onClick: () => handleEdit(row.original.id)
        }, () => h(Edit, { class: 'w-4 h-4 text-teal-600' })),
        canDelete.value && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: 'Hapus',
          disabled: isDeleting.value,
          onClick: () => handleDelete(row.original.id)
        }, () => h(Trash2, { class: 'w-4 h-4' }))
      ]);
    }
  }
];
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      title="Tindak Lanjut & Monitoring"
      subtitle="Kelola laporan, kendala, atau monitoring terhadap siswa PKL."
      :icon="MessageSquareText"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'school.follow-ups.create' })">
          <Plus class="w-4 h-4 " /> Tambah Catatan
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <AcademicPeriodFilter
        :academic-years="filterOptions?.data?.academic_years || []"
        :periods="filterOptions?.data?.internship_periods || []"
        v-model:academic-year-id="academicYearId"
        v-model:period-id="filters.internship_period_id"
      />

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Input
          v-model="filters.search"
          placeholder="Cari nama siswa atau perusahaan..."
          class="w-full"
        />

        <Select
          :model-value="filters.category ?? 'all'"
          @update:model-value="(v) => { filters.category = v === 'all' ? undefined : String(v); }"
        >
          <SelectTrigger class="w-full"><SelectValue placeholder="Kategori" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Kategori</SelectItem>
            <SelectItem v-for="cat in filterOptions?.data?.categories || []" :key="cat.value" :value="cat.value">
              {{ FOLLOW_UP_CATEGORY_LABELS[cat.value as FollowUpCategory] ?? cat.label }}
            </SelectItem>
          </SelectContent>
        </Select>

        <Select
          :model-value="filters.status ?? 'all'"
          @update:model-value="(v) => { filters.status = v === 'all' ? undefined : String(v); }"
        >
          <SelectTrigger class="w-full"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Status</SelectItem>
            <SelectItem v-for="st in filterOptions?.data?.statuses || []" :key="st.value" :value="st.value">
              {{ st.value in FOLLOW_UP_STATUS_LABELS ? FOLLOW_UP_STATUS_LABELS[st.value as keyof typeof FOLLOW_UP_STATUS_LABELS] : st.label }}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
    </FilterContainer>

    <BaseTable
      :columns="columns"
      :data="rows"
      :is-loading="isLoading"
    />
  </div>
</template>
