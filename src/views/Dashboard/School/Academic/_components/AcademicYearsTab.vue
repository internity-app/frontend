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
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '@/components/ui/dialog';
import { Plus, Trash, Edit, Loader2 } from 'lucide-vue-next';
import { useAcademicYearsQuery, useAcademicYearDetailQuery } from '@/hooks/School/Academic/academic.queries';
import {
  useCreateAcademicYearMutation,
  useUpdateAcademicYearMutation,
  useDeleteAcademicYearMutation
} from '@/hooks/School/Academic/academic.mutations';
import type { ColumnDef } from '@tanstack/vue-table';
import type { AcademicYear, CreateAcademicYearPayload } from '@/types/School/Academic/academic';

const authStore = useAuthStore();
const pageIndex = ref(1);

const canCreate = computed(() => authStore.hasPermission('academic-years:create'));
const canUpdate = computed(() => authStore.hasPermission('academic-years:update'));
const canDelete = computed(() => authStore.hasPermission('academic-years:delete'));
const filters = ref<Record<string, string | number>>({ page: 1, search: '' });
// Sesuai :per-page tabel; tanpa ini backend memakai default 15 sehingga penomoran baris salah
const PER_PAGE = 10;
const debouncedSearch = useDebounce(toRef(() => String(filters.value.search ?? '')), 400);
watch(debouncedSearch, () => {
  filters.value.page = 1;
  pageIndex.value = 1;
});
const queryFilters = computed(() => {
  const f: Record<string, string | number> = { page: filters.value.page, per_page: PER_PAGE };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  return f;
});

const hasActiveFilters = computed(() => !!filters.value.search);
const handleResetFilters = () => {
  filters.value = { page: 1, search: '' };
  pageIndex.value = 1;
};

const { data, isLoading } = useAcademicYearsQuery(queryFilters);
const { mutate: createYear, isPending: isCreating } = useCreateAcademicYearMutation();
const { mutate: updateYear, isPending: isUpdating } = useUpdateAcademicYearMutation();
const { mutate: deleteYear } = useDeleteAcademicYearMutation();

// Modal state
const isModalOpen = ref(false);
const editingId = ref<number | null>(null);

const schema = toTypedSchema(
  z.object({
    name: z.string().trim().min(1, 'Nama tahun ajaran wajib diisi').max(100, 'Nama tahun ajaran maksimal 100 karakter'),
    is_active: z.boolean().optional(),
  })
);

const { handleSubmit: submitForm, errors, resetForm, values, setFieldValue } = useForm({
  validationSchema: schema,
  initialValues: { name: '', is_active: false },
});

const openCreate = () => {
  editingId.value = null;
  resetForm({ values: { name: '', is_active: false } });
  isModalOpen.value = true;
};

const openEdit = (item: AcademicYear) => {
  editingId.value = item.id;
  isPrefilled.value = false;
  isModalOpen.value = true;
};

// Form edit diisi dari GET detail by id, bukan dari baris tabel
const isPrefilled = ref(false);
const { data: detailData, isFetching: isFetchingDetail } = useAcademicYearDetailQuery(editingId);
const isLoadingDetail = computed(() => editingId.value !== null && !isPrefilled.value);
watchEffect(() => {
  const item = detailData.value?.data;
  if (isPrefilled.value || isFetchingDetail.value || !item || item.id !== editingId.value) return;
  resetForm({ values: { name: item.name, is_active: item.is_active } });
  isPrefilled.value = true;
});

const handleSubmit = submitForm((formValues) => {
  const payload: CreateAcademicYearPayload = {
    name: formValues.name,
    is_active: formValues.is_active ?? false,
  };
  if (editingId.value) {
    updateYear({ id: editingId.value, payload }, {
      onSuccess: () => { isModalOpen.value = false; }
    });
  } else {
    createYear(payload, {
      onSuccess: () => { isModalOpen.value = false; }
    });
  }
});

const handleDelete = async (id: number) => {
  if (await confirmDialog({ title: 'Konfirmasi', message: 'Yakin ingin menghapus tahun ajaran ini?' })) {
    deleteYear(id);
  }
};

const columns: ColumnDef<AcademicYear>[] = [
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
    header: 'Nama Tahun Ajaran',
    cell: ({ row }) => h('span', { class: 'font-medium text-slate-800' }, row.original.name)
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
          title: 'Edit Tahun Ajaran',
          onClick: () => openEdit(row.original)
        }, () => h(Edit, { class: 'w-4 h-4' })),
        canDelete.value && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: 'Hapus Tahun Ajaran',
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
      <h3 class="text-base font-bold text-navy-internity">Tahun Ajaran</h3>
      <Button v-if="canCreate" variant="navy" @click="openCreate">
        <Plus class="w-4 h-4" />
        Tambah Tahun Ajaran
      </Button>
    </div>

    <!-- Filter -->
    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex-1">
        <Input v-model="filters.search" placeholder="Cari tahun ajaran..." class="w-full" />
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
      <DialogContent class="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{{ editingId ? 'Edit Tahun Ajaran' : 'Tambah Tahun Ajaran' }}</DialogTitle>
          <DialogDescription>
            {{ editingId ? 'Perbarui data tahun ajaran.' : 'Masukkan nama tahun ajaran baru.' }}
          </DialogDescription>
        </DialogHeader>

        <div v-if="isLoadingDetail" class="flex justify-center py-8"><Loader2 class="w-6 h-6 animate-spin text-teal-600" /></div>
        <form v-else @submit.prevent="handleSubmit" class="space-y-4">
          <div class="space-y-2">
            <Label for="ay-name">Nama Tahun Ajaran <span class="text-red-500">*</span></Label>
            <Input id="ay-name" :model-value="values.name" @update:model-value="(val) => setFieldValue('name', String(val ?? ''))" placeholder="Contoh: 2025/2026" />
            <p v-if="errors.name" class="text-xs text-red-500">{{ errors.name }}</p>
          </div>

          <div class="flex items-center gap-2">
            <input
              id="ay-active"
              type="checkbox"
              :checked="values.is_active"
              @change="(e) => setFieldValue('is_active', (e.target as HTMLInputElement).checked)"
              class="h-4 w-4 rounded border-slate-300 text-teal-internity focus:ring-teal-internity"
            />
            <Label for="ay-active" class="cursor-pointer">Tandai sebagai aktif (Opsional)</Label>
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
