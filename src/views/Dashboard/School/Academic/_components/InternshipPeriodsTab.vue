<script setup lang="ts">
import { confirmDialog } from '@/lib/confirm';
import { h, ref, computed, toRef, watch, watchEffect } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useAuthStore } from '@/stores/auth';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '@/components/ui/dialog';
import { Plus, Trash, Edit, Loader2 } from 'lucide-vue-next';
import { useInternshipPeriodsQuery, useAcademicYearsListQuery, useInternshipPeriodDetailQuery } from '@/hooks/School/Academic/academic.queries';
import {
  useCreateInternshipPeriodMutation,
  useUpdateInternshipPeriodMutation,
  useDeleteInternshipPeriodMutation
} from '@/hooks/School/Academic/academic.mutations';
import type { ColumnDef } from '@tanstack/vue-table';
import type { InternshipPeriod, CreateInternshipPeriodPayload } from '@/types/School/Academic/academic';

const authStore = useAuthStore();
const pageIndex = ref(1);

const canCreate = computed(() => authStore.hasPermission('academic-years:create'));
const canUpdate = computed(() => authStore.hasPermission('academic-years:update'));
const canDelete = computed(() => authStore.hasPermission('academic-years:delete'));
const filters = ref<{ page: number; search: string; academic_year_id: string }>({ page: 1, search: '', academic_year_id: 'all' });
// Sesuai :per-page tabel; tanpa ini backend memakai default 15 sehingga penomoran baris salah
const PER_PAGE = 10;
const debouncedSearch = useDebounce(toRef(() => filters.value.search), 400);
watch([debouncedSearch, () => filters.value.academic_year_id], () => {
  filters.value.page = 1;
  pageIndex.value = 1;
});
// InternshipPeriodController::index menerima search & academic_year_id
const queryFilters = computed(() => {
  const f: Record<string, string | number> = { page: filters.value.page, per_page: PER_PAGE };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filters.value.academic_year_id !== 'all') f.academic_year_id = Number(filters.value.academic_year_id);
  return f;
});

const hasActiveFilters = computed(() => !!filters.value.search || filters.value.academic_year_id !== 'all');
const handleResetFilters = () => {
  filters.value = { page: 1, search: '', academic_year_id: 'all' };
  pageIndex.value = 1;
};

const { data, isLoading } = useInternshipPeriodsQuery(queryFilters);
const { data: academicYearsData } = useAcademicYearsListQuery();
const { mutate: createPeriod, isPending: isCreating } = useCreateInternshipPeriodMutation();
const { mutate: updatePeriod, isPending: isUpdating } = useUpdateInternshipPeriodMutation();
const { mutate: deletePeriod } = useDeleteInternshipPeriodMutation();

const academicYears = computed(() => academicYearsData.value?.data?.data || []);

// Modal state
const isModalOpen = ref(false);
const editingId = ref<number | null>(null);

const schema = toTypedSchema(
  z.object({
    academic_year_id: z.string().min(1, 'Tahun ajaran wajib dipilih'),
    name: z.string().trim().min(1, 'Nama periode wajib diisi').max(100, 'Nama periode maksimal 100 karakter'),
    start_date: z.string().min(1, 'Tanggal mulai wajib diisi'),
    end_date: z.string().min(1, 'Tanggal selesai wajib diisi'),
    is_active: z.boolean().optional(),
  }).refine(
    (v) => !v.start_date || !v.end_date || v.end_date >= v.start_date,
    { message: 'Tanggal selesai harus sama dengan atau setelah tanggal mulai', path: ['end_date'] }
  )
);

const emptyValues = { academic_year_id: '', name: '', start_date: '', end_date: '', is_active: false };

const { handleSubmit: submitForm, errors, resetForm, values, setFieldValue } = useForm({
  validationSchema: schema,
  initialValues: emptyValues,
});

const openCreate = () => {
  editingId.value = null;
  resetForm({ values: { ...emptyValues } });
  isModalOpen.value = true;
};

const openEdit = (item: InternshipPeriod) => {
  editingId.value = item.id;
  isPrefilled.value = false;
  isModalOpen.value = true;
};

// Form edit diisi dari GET detail by id, bukan dari baris tabel
const isPrefilled = ref(false);
const { data: detailData, isFetching: isFetchingDetail } = useInternshipPeriodDetailQuery(editingId);
const isLoadingDetail = computed(() => editingId.value !== null && !isPrefilled.value);
watchEffect(() => {
  const item = detailData.value?.data;
  if (isPrefilled.value || isFetchingDetail.value || !item || item.id !== editingId.value) return;
  resetForm({ values: {
    academic_year_id: item.academic_year ? String(item.academic_year.id) : '',
    name: item.name,
    start_date: item.start_date.slice(0, 10),
    end_date: item.end_date.slice(0, 10),
    is_active: item.is_active,
  } });
  isPrefilled.value = true;
});

const handleSubmit = submitForm((formValues) => {
  const payload: CreateInternshipPeriodPayload = {
    academic_year_id: Number(formValues.academic_year_id),
    name: formValues.name,
    start_date: formValues.start_date,
    end_date: formValues.end_date,
    is_active: formValues.is_active ?? false,
  };

  if (editingId.value) {
    updatePeriod({ id: editingId.value, payload }, {
      onSuccess: () => { isModalOpen.value = false; }
    });
  } else {
    createPeriod(payload, {
      onSuccess: () => { isModalOpen.value = false; }
    });
  }
});

const handleDelete = async (id: number) => {
  if (await confirmDialog({ title: 'Konfirmasi', message: 'Yakin ingin menghapus periode PKL ini?' })) {
    deletePeriod(id);
  }
};

const columns: ColumnDef<InternshipPeriod>[] = [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, 'No'),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * 10 + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    accessorKey: 'name',
    header: 'Nama Periode',
    cell: ({ row }) => h('span', { class: 'font-medium text-slate-800' }, row.original.name)
  },
  {
    id: 'academic_year',
    header: 'Tahun Ajaran',
    cell: ({ row }) => h('span', { class: 'text-slate-600' },
      row.original.academic_year?.name || '-'
    )
  },
  {
    id: 'date_range',
    header: 'Rentang Waktu',
    cell: ({ row }) => {
      const start = new Date(row.original.start_date).toLocaleDateString('id-ID');
      const end = new Date(row.original.end_date).toLocaleDateString('id-ID');
      return h('span', { class: 'text-sm text-slate-600' }, `${start} — ${end}`);
    }
  },
  {
    accessorKey: 'is_active',
    header: 'Status',
    cell: ({ row }) => h(Badge, {
      variant: row.original.is_active ? 'success' : 'secondary'
    }, () => row.original.is_active ? 'Aktif' : 'Tidak Aktif')
  },
  {
    id: 'actions',
    header: 'Aksi',
    cell: ({ row }) => {
      return h('div', { class: 'flex items-center gap-2' }, [
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: 'Edit Periode PKL',
          onClick: () => openEdit(row.original)
        }, () => h(Edit, { class: 'w-4 h-4' })),
        canDelete.value && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: 'Hapus Periode PKL',
          onClick: () => handleDelete(row.original.id)
        }, () => h(Trash, { class: 'w-4 h-4' }))
      ]);
    }
  }
];

const handlePageChange = (newPage: number) => {
  filters.value.page = newPage;
  pageIndex.value = newPage;
};
</script>

<template>
  <div class="space-y-4">
    <!-- Title Card -->
    <div class="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-5 py-4 shadow-sm">
      <h3 class="text-base font-bold text-navy-internity">Periode PKL</h3>
      <Button v-if="canCreate" variant="navy" @click="openCreate">
        <Plus class="w-4 h-4" />
        Tambah Gelombang/Periode
      </Button>
    </div>

    <!-- Filter -->
    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Input v-model="filters.search" placeholder="Cari periode PKL..." class="w-full" />
        <Select v-model="filters.academic_year_id">
          <SelectTrigger class="w-full">
            <SelectValue placeholder="Tahun Ajaran" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Tahun Ajaran</SelectItem>
            <SelectItem v-for="year in academicYears" :key="year.id" :value="String(year.id)">{{ year.name }}</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </FilterContainer>

    <BaseTable
      :columns="columns"
      :data="data?.data?.data || []"
      :is-loading="isLoading"
      :page-index="pageIndex"
      :page-count="data?.data?.meta?.last_page || 1"
      :total-data="data?.data?.meta?.total"
      :per-page="10"
      :can-previous-page="pageIndex > 1"
      :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
      @update:page-index="handlePageChange"
    />

    <!-- Create/Edit Modal -->
    <Dialog :open="isModalOpen" @update:open="isModalOpen = $event">
      <DialogContent class="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{{ editingId ? 'Edit Periode PKL' : 'Tambah Periode PKL' }}</DialogTitle>
          <DialogDescription>
            {{ editingId ? 'Perbarui data periode PKL.' : 'Masukkan data periode PKL baru.' }}
          </DialogDescription>
        </DialogHeader>

        <div v-if="isLoadingDetail" class="flex justify-center py-8"><Loader2 class="w-6 h-6 animate-spin text-teal-600" /></div>
        <form v-else @submit.prevent="handleSubmit" class="space-y-4">
          <div class="space-y-2">
            <Label for="ip-ay">Tahun Ajaran <span class="text-red-500">*</span></Label>
            <Select :model-value="values.academic_year_id" @update:model-value="(val) => setFieldValue('academic_year_id', String(val ?? ''))">
              <SelectTrigger>
                <SelectValue placeholder="Pilih Tahun Ajaran" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem
                  v-for="ay in academicYears"
                  :key="ay.id"
                  :value="String(ay.id)"
                >
                  {{ ay.name }}
                </SelectItem>
              </SelectContent>
            </Select>
            <p v-if="errors.academic_year_id" class="text-xs text-red-500">{{ errors.academic_year_id }}</p>
          </div>

          <div class="space-y-2">
            <Label for="ip-name">Nama Periode <span class="text-red-500">*</span></Label>
            <Input id="ip-name" :model-value="values.name" @update:model-value="(val) => setFieldValue('name', String(val ?? ''))" placeholder="Contoh: Gelombang 1" />
            <p v-if="errors.name" class="text-xs text-red-500">{{ errors.name }}</p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label for="ip-start">Tanggal Mulai <span class="text-red-500">*</span></Label>
              <Input id="ip-start" :model-value="values.start_date" @update:model-value="(val) => setFieldValue('start_date', String(val ?? ''))" type="date" />
              <p v-if="errors.start_date" class="text-xs text-red-500">{{ errors.start_date }}</p>
            </div>
            <div class="space-y-2">
              <Label for="ip-end">Tanggal Selesai <span class="text-red-500">*</span></Label>
              <Input id="ip-end" :model-value="values.end_date" @update:model-value="(val) => setFieldValue('end_date', String(val ?? ''))" type="date" />
              <p v-if="errors.end_date" class="text-xs text-red-500">{{ errors.end_date }}</p>
            </div>
          </div>

          <div class="flex items-center gap-2">
            <input
              id="ip-active"
              type="checkbox"
              :checked="values.is_active"
              @change="(e) => setFieldValue('is_active', (e.target as HTMLInputElement).checked)"
              class="h-4 w-4 rounded border-slate-300 text-teal-internity focus:ring-teal-internity"
            />
            <Label for="ip-active" class="cursor-pointer">Tandai sebagai aktif (Opsional)</Label>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" @click="isModalOpen = false">Batal</Button>
            <Button type="submit" variant="navy" :disabled="isCreating || isUpdating">
              <Loader2 v-if="isCreating || isUpdating" class="w-4 h-4 animate-spin" />
              {{ editingId ? 'Simpan' : 'Tambah' }}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  </div>
</template>
