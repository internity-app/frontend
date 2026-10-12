<script setup lang="ts">
import { h, ref, computed, watch, watchEffect } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription
} from '@/components/ui/dialog';
import {
  FormControl, FormField, FormItem, FormLabel, FormMessage
} from '@/components/ui/form';
import { useAppFeedbacksQuery, useAppFeedbackDetailQuery } from '@/hooks/Platform/AppFeedbacks/appFeedback.queries';
import { useUpdateAppFeedbackStatusMutation } from '@/hooks/Platform/AppFeedbacks/appFeedback.mutations';
import { MessageSquare, Eye, MessageSquarePlus, Save, Loader2 } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { AppFeedback, AppFeedbackStatus } from '@/types/Platform/AppFeedbacks/appFeedback';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';

const router = useRouter();
const authStore = useAuthStore();

const canUpdate = computed(() => authStore.hasPermission('platform-app-feedbacks:update'));

const pageIndex = ref(1);
const filters = ref<{ page: number; per_page: number; search?: string; status?: string; category?: string; client_type?: string }>({
  page: 1,
  per_page: 10,
  search: '',
  status: 'all',
  category: 'all',
  client_type: 'all',
});

const queryFilters = computed(() => {
  const f: Record<string, string | number> = { page: filters.value.page, per_page: filters.value.per_page };
  if (filters.value.search) f.search = filters.value.search;
  if (filters.value.status && filters.value.status !== 'all') f.status = filters.value.status;
  if (filters.value.category && filters.value.category !== 'all') f.category = filters.value.category;
  if (filters.value.client_type && filters.value.client_type !== 'all') f.client_type = filters.value.client_type;
  return f;
});

const { data, isLoading } = useAppFeedbacksQuery(queryFilters);
const { mutate: updateStatus, isPending } = useUpdateAppFeedbackStatusMutation();

const hasActiveFilters = computed(() => {
  return (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
    (filters.value.status !== undefined && filters.value.status !== 'all') ||
    (filters.value.category !== undefined && filters.value.category !== 'all') ||
    (filters.value.client_type !== undefined && filters.value.client_type !== 'all');
});

// Kembali ke halaman 1 saat filter berubah agar tidak tertinggal di halaman yang sudah tidak ada
watch(() => [filters.value.search, filters.value.status, filters.value.category, filters.value.client_type], () => {
  filters.value.page = 1;
  pageIndex.value = 1;
});

const handleResetFilters = () => {
  filters.value = { page: 1, per_page: 10, search: '', status: 'all', category: 'all', client_type: 'all' };
  pageIndex.value = 1;
};

const getStatusLabel = (status: string): string => {
  switch (status) {
    case 'pending': return 'Menunggu';
    case 'in_investigation': return 'Dalam Investigasi';
    case 'resolved': return 'Selesai';
    case 'rejected': return 'Ditolak';
    default: return status;
  }
};

const getStatusVariant = (status: string): BadgeVariants['variant'] => {
  switch (status) {
    case 'pending': return 'warning';
    case 'in_investigation': return 'teal';
    case 'resolved': return 'success';
    case 'rejected': return 'destructive';
    default: return 'outline';
  }
};

const getCategoryLabel = (category: string) => {
  switch (category) {
    case 'bug': return 'Bug';
    case 'suggestion': return 'Saran';
    case 'other': return 'Lainnya';
    default: return category;
  }
};

// Modal State
const isResponseModalOpen = ref(false);
const selectedFeedback = ref<AppFeedback | null>(null);

const formSchema = toTypedSchema(z.object({
  status: z.enum(['pending', 'in_investigation', 'resolved', 'rejected'], { required_error: 'Status wajib dipilih' }),
  admin_notes: z.string().optional(),
}));

const form = useForm({
  validationSchema: formSchema,
  initialValues: {
    status: undefined,
    admin_notes: '',
  },
});

const openResponseModal = (feedback: AppFeedback) => {
  selectedFeedback.value = feedback;
  selectedId.value = feedback.id;
  isPrefilled.value = false;
  isResponseModalOpen.value = true;
};

// Form tanggapan diisi dari GET detail by id, bukan dari baris tabel
const selectedId = ref<number | null>(null);
const isPrefilled = ref(false);
const { data: detailData, isFetching: isFetchingDetail } = useAppFeedbackDetailQuery(selectedId);
const isLoadingDetail = computed(() => selectedId.value !== null && !isPrefilled.value);
watchEffect(() => {
  const item = detailData.value?.data;
  if (isPrefilled.value || isFetchingDetail.value || !item || item.id !== selectedId.value) return;
  form.resetForm({ values: { status: item.status as AppFeedbackStatus, admin_notes: item.admin_notes || '' } });
  isPrefilled.value = true;
});

const onModalSubmit = form.handleSubmit((values) => {
  if (!selectedFeedback.value) return;
  updateStatus({
    id: selectedFeedback.value.id.toString(),
    payload: {
      status: values.status as AppFeedbackStatus,
      admin_notes: values.admin_notes,
    }
  }, {
    onSuccess: () => {
      isResponseModalOpen.value = false;
      selectedFeedback.value = null;
    }
  });
});

const columns: ColumnDef<AppFeedback>[] = [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, 'No'),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * filters.value.per_page + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    accessorKey: 'user.full_name',
    header: 'Pengguna',
    cell: ({ row }) => h('span', row.original.user?.full_name || 'Anonim'),
  },
  {
    accessorKey: 'category',
    header: 'Kategori',
    cell: ({ row }) => h('span', getCategoryLabel(row.original.category)),
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => h(Badge, { variant: getStatusVariant(row.original.status) }, () => getStatusLabel(row.original.status)),
  },
  {
    accessorKey: 'created_at',
    header: 'Tanggal Dibuat',
    cell: ({ row }) => h('span', new Date(row.original.created_at).toLocaleDateString()),
  },
  {
    id: 'actions',
    header: 'Aksi',
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: 'Tanggapi',
          onClick: () => openResponseModal(row.original)
        }, () => h(MessageSquarePlus, { class: 'w-4 h-4' })),
        h(Button, {
          variant: 'outline',
          size: 'icon',
          title: 'Lihat Detail',
          onClick: () => router.push({ name: 'platform.app-feedbacks.detail', params: { id: row.original.id } })
        }, () => h(Eye, { class: 'w-4 h-4' }))
      ]);
    }
  }
];

const handlePageChange = (newPage: number) => {
  filters.value.page = newPage;
  pageIndex.value = newPage;
};

const handlePerPageChange = (newPerPage: number) => {
  filters.value.per_page = newPerPage;
  filters.value.page = 1;
  pageIndex.value = 1;
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader title="Umpan Balik Aplikasi" subtitle="Kelola dan tanggapi laporan bug serta saran dari pengguna."
      :icon="MessageSquare" />

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4">
        <div class="flex-1">
          <Input v-model="filters.search" placeholder="Cari umpan balik..." class="w-full" />
        </div>
        <div class="w-full sm:w-48">
          <Select v-model="filters.category">
            <SelectTrigger>
              <SelectValue placeholder="Semua Kategori" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Kategori</SelectItem>
              <SelectItem value="bug">Bug</SelectItem>
              <SelectItem value="suggestion">Saran</SelectItem>
              <SelectItem value="other">Lainnya</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div class="w-full sm:w-48">
          <Select v-model="filters.status">
            <SelectTrigger>
              <SelectValue placeholder="Semua Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="in_investigation">Dalam Investigasi</SelectItem>
              <SelectItem value="resolved">Selesai</SelectItem>
              <SelectItem value="rejected">Ditolak</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div class="w-full sm:w-48">
          <Select v-model="filters.client_type">
            <SelectTrigger>
              <SelectValue placeholder="Semua Klien" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Klien</SelectItem>
              <SelectItem value="web">Web</SelectItem>
              <SelectItem value="mobile">Mobile</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </FilterContainer>

    <BaseTable :columns="columns" :data="data?.data?.data || []" :is-loading="isLoading" :page-index="pageIndex"
      :page-count="data?.data?.meta?.last_page || 1" :total-data="data?.data?.meta?.total" :per-page="filters.per_page"
      :can-previous-page="pageIndex > 1" :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
      @update:page-index="handlePageChange" @update:per-page="handlePerPageChange" />

    <!-- Response Modal -->
    <Dialog :open="isResponseModalOpen" @update:open="isResponseModalOpen = $event">
      <DialogContent class="w-full overflow-x-hidden wrap-break-words">
        <DialogHeader>
          <DialogTitle>Tanggapan Admin</DialogTitle>
          <DialogDescription>
            Ubah status dan tambahkan catatan internal untuk umpan balik ini.
          </DialogDescription>
        </DialogHeader>

        <div v-if="isLoadingDetail" class="flex justify-center py-8"><Loader2 class="w-6 h-6 animate-spin text-teal-600" /></div>
        <form v-else @submit.prevent="onModalSubmit" class="space-y-4 py-4">
          <FormField name="status">
            <FormItem class="space-y-2">
              <FormLabel>Status</FormLabel>
              <Select :model-value="form.values.status"
                @update:model-value="form.setFieldValue('status', $event as AppFeedbackStatus)">
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih Status" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="in_investigation">Dalam Investigasi</SelectItem>
                  <SelectItem value="resolved">Selesai</SelectItem>
                  <SelectItem value="rejected">Ditolak</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField name="admin_notes">
            <FormItem class="space-y-2">
              <FormLabel>Catatan Admin</FormLabel>
              <FormControl>
                <textarea :value="form.values.admin_notes"
                  @input="(e) => form.setFieldValue('admin_notes', (e.target as HTMLTextAreaElement).value)"
                  class="flex min-h-20 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  placeholder="Tambahkan catatan internal atau tanggapan..." rows="4"></textarea>
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <div class="flex justify-end pt-4">
            <Button type="submit" :disabled="isPending">
              <Save class="w-4 h-4" />
              Simpan Perubahan
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  </div>
</template>

