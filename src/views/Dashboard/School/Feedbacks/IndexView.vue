<script setup lang="ts">
import { h, ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { confirmDialog } from '@/lib/confirm';
import { useFeedbacksQuery } from '@/hooks/School/Feedbacks/feedback.queries';
import { useDeleteFeedbackMutation } from '@/hooks/School/Feedbacks/feedback.mutations';
import { ClipboardList, Plus, Edit, Eye, Trash2, PenLine } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import {
  FEEDBACK_TARGET_ROLE_OPTIONS,
  FEEDBACK_TARGET_ROLE_LABELS,
} from '@/types/School/Feedbacks/feedback';
import type { Feedback, FeedbackFilters, FeedbackTargetRole } from '@/types/School/Feedbacks/feedback';

const router = useRouter();
const authStore = useAuthStore();

// Catatan: backend (FeedbackController::destroy, StoreFeedbackRequest & UpdateFeedbackRequest)
// memakai permission `feedbacks:create` untuk membuat, mengubah, DAN menghapus survei
// (tidak ada `feedbacks:update` / `feedbacks:delete`). Tombol di-gate sesuai backend.
const canManage = computed(() => authStore.hasPermission('feedbacks:create'));
const canRead = computed(() => authStore.hasPermission('feedbacks:read'));

const pageIndex = ref(1);

const filters = ref<FeedbackFilters>({
  page: 1,
  per_page: 10,
  search: '',
  target_role: undefined,
  is_active: undefined,
});

const queryFilters = computed(() => {
  const f: FeedbackFilters = { page: filters.value.page || 1, per_page: filters.value.per_page || 10 };
  if (filters.value.search) f.search = filters.value.search;
  if (filters.value.target_role) f.target_role = filters.value.target_role;
  if (filters.value.is_active !== undefined) f.is_active = filters.value.is_active;
  return f;
});

const { data, isLoading } = useFeedbacksQuery(queryFilters);
const { mutate: deleteFeedback, isPending: isDeleting } = useDeleteFeedbackMutation();

const hasActiveFilters = computed(() => {
  return (
    (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
    filters.value.target_role !== undefined ||
    filters.value.is_active !== undefined
  );
});

const handleResetFilters = () => {
  filters.value = { page: 1, per_page: 10, search: '', target_role: undefined, is_active: undefined };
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

const handleDelete = async (feedback: Feedback) => {
  const confirmed = await confirmDialog({
    title: 'Hapus Survei',
    message: `Hapus survei "${feedback.title}"? Survei yang sudah memiliki respon tidak dapat dihapus.`,
  });
  if (confirmed) deleteFeedback(feedback.id);
};

const columns: ColumnDef<Feedback>[] = [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, 'No'),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * (filters.value.per_page || 10) + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    accessorKey: 'title',
    header: 'Judul Survei',
    cell: ({ row }) => h('span', { class: 'font-bold text-navy-internity' }, row.original.title),
  },
  {
    accessorKey: 'target_role',
    header: 'Target Responden',
    cell: ({ row }) => h(Badge, { variant: 'outline' }, () => FEEDBACK_TARGET_ROLE_LABELS[row.original.target_role] ?? row.original.target_role),
  },
  {
    id: 'questions',
    header: 'Pertanyaan',
    cell: ({ row }) => h('span', { class: 'text-sm' }, `${row.original.questions?.length ?? 0} pertanyaan`),
  },
  {
    accessorKey: 'is_active',
    header: 'Status',
    cell: ({ row }) => h(Badge, { variant: row.original.is_active ? 'success' : 'secondary' }, () => (row.original.is_active ? 'Aktif' : 'Nonaktif')),
  },
  {
    id: 'created_at',
    header: 'Dibuat',
    cell: ({ row }) => h('span', { class: 'text-xs text-slate-600' }, row.original.created_at
      ? new Date(row.original.created_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
      : '-'),
  },
  {
    id: 'actions',
    header: 'Aksi',
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        canRead.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: 'Detail & Respon',
          onClick: () => router.push({ name: 'school.feedbacks.detail', params: { id: row.original.id } }),
        }, () => h(Eye, { class: 'w-4 h-4' })),
        canManage.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: 'Edit',
          onClick: () => router.push({ name: 'school.feedbacks.edit', params: { id: row.original.id } }),
        }, () => h(Edit, { class: 'w-4 h-4 text-teal-600' })),
        canManage.value && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: 'Hapus',
          disabled: isDeleting.value,
          onClick: () => handleDelete(row.original),
        }, () => h(Trash2, { class: 'w-4 h-4' })),
      ]);
    },
  },
];
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      title="Survei & Feedback"
      subtitle="Kelola survei evaluasi PKL dan pantau respon yang masuk."
      :icon="ClipboardList"
    >
      <template #action>
        <div class="flex gap-2">
          <Button v-if="canRead" variant="outline" @click="router.push({ name: 'school.feedbacks.fill' })">
            <PenLine class="w-4 h-4 " /> Isi Survei
          </Button>
          <Button v-if="canManage" variant="navy" @click="router.push({ name: 'school.feedbacks.create' })">
            <Plus class="w-4 h-4 " /> Buat Survei
          </Button>
        </div>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4 flex-wrap">
        <div class="flex-1 min-w-64">
          <Input
            v-model="filters.search"
            placeholder="Cari judul survei..."
            class="w-full"
            @update:model-value="resetPage"
          />
        </div>

        <div class="w-full sm:w-56">
          <Select
            :model-value="filters.target_role ?? 'all'"
            @update:model-value="(v) => { filters.target_role = v === 'all' ? undefined : (String(v) as FeedbackTargetRole); resetPage(); }"
          >
            <SelectTrigger class="w-full">
              <SelectValue placeholder="Target Responden" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Target</SelectItem>
              <SelectItem v-for="role in FEEDBACK_TARGET_ROLE_OPTIONS" :key="role" :value="role">
                {{ FEEDBACK_TARGET_ROLE_LABELS[role] }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="w-full sm:w-48">
          <Select
            :model-value="filters.is_active === undefined ? 'all' : String(filters.is_active)"
            @update:model-value="(v) => { filters.is_active = v === 'all' ? undefined : (Number(v) === 1 ? 1 : 0); resetPage(); }"
          >
            <SelectTrigger class="w-full">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Status</SelectItem>
              <SelectItem value="1">Aktif</SelectItem>
              <SelectItem value="0">Nonaktif</SelectItem>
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
  </div>
</template>
