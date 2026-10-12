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
import { useSchoolClassesQuery, useSchoolClassDetailQuery } from '@/hooks/School/Classes/schoolClass.queries';
import {
  useCreateSchoolClassMutation,
  useUpdateSchoolClassMutation,
  useDeleteSchoolClassMutation
} from '@/hooks/School/Classes/schoolClass.mutations';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import { useSupervisorsQuery } from '@/hooks/School/Supervisors/supervisor.queries';
import type { ColumnDef } from '@tanstack/vue-table';
import type { SchoolClass } from '@/types/School/Classes/schoolClass';

const authStore = useAuthStore();
const pageIndex = ref(1);

const canCreate = computed(() => authStore.hasPermission('classes:create'));
const canUpdate = computed(() => authStore.hasPermission('classes:update'));
const canDelete = computed(() => authStore.hasPermission('classes:delete'));
const filters = ref<{ page: number; search: string; major_id: string; level: string }>({ page: 1, search: '', major_id: 'all', level: 'all' });
// Sesuai :per-page tabel; tanpa ini backend memakai default 15 sehingga penomoran baris salah
const PER_PAGE = 10;
const LEVEL_OPTIONS = ['10', '11', '12', '13'];
const debouncedSearch = useDebounce(toRef(() => filters.value.search), 400);
watch([debouncedSearch, () => filters.value.major_id, () => filters.value.level], () => {
  filters.value.page = 1;
  pageIndex.value = 1;
});
// ClassController::index menerima search, major_id & level
const queryFilters = computed(() => {
  const f: Record<string, string | number> = { page: filters.value.page, per_page: PER_PAGE };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filters.value.major_id !== 'all') f.major_id = Number(filters.value.major_id);
  if (filters.value.level !== 'all') f.level = Number(filters.value.level);
  return f;
});

const hasActiveFilters = computed(() => !!filters.value.search || filters.value.major_id !== 'all' || filters.value.level !== 'all');
const handleResetFilters = () => {
  filters.value = { page: 1, search: '', major_id: 'all', level: 'all' };
  pageIndex.value = 1;
};

const { data, isLoading } = useSchoolClassesQuery(queryFilters);
const { data: majorsData } = useSchoolMajorsListQuery();
// Store/UpdateClassRequest: wali kelas wajib punya izin classes:read
const { data: supervisorsData } = useSupervisorsQuery(ref({ per_page: 100, permission: 'classes:read' }));
const { mutate: createClass, isPending: isCreating } = useCreateSchoolClassMutation();
const { mutate: updateClass, isPending: isUpdating } = useUpdateSchoolClassMutation();
const { mutate: deleteClass } = useDeleteSchoolClassMutation();

const majors = computed(() => majorsData.value?.data?.data || []);
const supervisors = computed(() => supervisorsData.value?.data?.data || []);

// Modal state
const isModalOpen = ref(false);
const editingId = ref<number | null>(null);

const schema = toTypedSchema(
  z.object({
    major_id: z.string().min(1, 'Jurusan wajib dipilih'),
    name: z.string().trim().min(1, 'Nama kelas wajib diisi').max(100, 'Nama kelas maksimal 100 karakter'),
    level: z.enum(['10', '11', '12', '13'], { message: 'Tingkat wajib dipilih' }),
    homeroom_teacher_id: z.string().optional(),
  })
);

const { handleSubmit: submitForm, errors, resetForm, values, setFieldValue } = useForm({
  validationSchema: schema,
  initialValues: { major_id: '', name: '', level: undefined, homeroom_teacher_id: 'none' },
});

const openCreate = () => {
  editingId.value = null;
  resetForm({ values: { major_id: '', name: '', level: undefined, homeroom_teacher_id: 'none' } });
  isModalOpen.value = true;
};

const openEdit = (item: SchoolClass) => {
  editingId.value = item.id;
  isPrefilled.value = false;
  isModalOpen.value = true;
};

// Form edit diisi dari GET detail by id, bukan dari baris tabel
const isPrefilled = ref(false);
const { data: detailData, isFetching: isFetchingDetail } = useSchoolClassDetailQuery(editingId);
const isLoadingDetail = computed(() => editingId.value !== null && !isPrefilled.value);
watchEffect(() => {
  const item = detailData.value?.data;
  if (isPrefilled.value || isFetchingDetail.value || !item || item.id !== editingId.value) return;
  resetForm({ values: {
    major_id: item.major ? String(item.major.id) : '',
    name: item.name,
    level: String(item.level) as '10' | '11' | '12' | '13',
    homeroom_teacher_id: item.homeroom_teacher ? String(item.homeroom_teacher.id) : 'none',
  } });
  isPrefilled.value = true;
});

const handleSubmit = submitForm((formValues) => {
  const teacherId = formValues.homeroom_teacher_id;
  const payload = {
    major_id: Number(formValues.major_id),
    name: formValues.name,
    level: Number(formValues.level),
    homeroom_teacher_id: teacherId && teacherId !== 'none' ? Number(teacherId) : null,
  };

  if (editingId.value) {
    updateClass({ id: editingId.value, payload }, {
      onSuccess: () => { isModalOpen.value = false; }
    });
  } else {
    createClass(payload, {
      onSuccess: () => { isModalOpen.value = false; }
    });
  }
});

const handleDelete = async (id: number) => {
  if (await confirmDialog({ title: 'Konfirmasi', message: 'Yakin ingin menghapus kelas ini?' })) {
    deleteClass(id);
  }
};

const columns: ColumnDef<SchoolClass>[] = [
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
    header: 'Nama Kelas',
    cell: ({ row }) => h('span', { class: 'font-medium text-slate-800' }, row.original.name)
  },
  {
    accessorKey: 'level',
    header: 'Tingkat',
    cell: ({ row }) => h(Badge, { variant: 'outline' }, () => `Kelas ${row.original.level}`)
  },
  {
    id: 'major',
    header: 'Jurusan',
    cell: ({ row }) => h('span', { class: 'text-slate-600' },
      row.original.major?.name || '—'
    )
  },
  {
    id: 'homeroom_teacher',
    header: 'Wali Kelas',
    cell: ({ row }) => h('span', { class: 'text-slate-600' },
      row.original.homeroom_teacher?.full_name || '—'
    )
  },
  {
    id: 'actions',
    header: 'Aksi',
    cell: ({ row }) => {
      return h('div', { class: 'flex items-center gap-2' }, [
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: 'Edit Kelas',
          onClick: () => openEdit(row.original)
        }, () => h(Edit, { class: 'w-4 h-4' })),
        canDelete.value && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: 'Hapus Kelas',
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
      <h3 class="text-base font-bold text-navy-internity">Kelas</h3>
      <Button v-if="canCreate" variant="navy" @click="openCreate">
        <Plus class="w-4 h-4" />
        Tambah Kelas
      </Button>
    </div>

    <!-- Filter -->
    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Input v-model="filters.search" placeholder="Cari kelas..." class="w-full" />
        <Select v-model="filters.major_id">
          <SelectTrigger class="w-full">
            <SelectValue placeholder="Jurusan" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Jurusan</SelectItem>
            <SelectItem v-for="mj in majors" :key="mj.id" :value="String(mj.id)">{{ mj.name }} ({{ mj.code }})</SelectItem>
          </SelectContent>
        </Select>
        <Select v-model="filters.level">
          <SelectTrigger class="w-full">
            <SelectValue placeholder="Tingkat" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Tingkat</SelectItem>
            <SelectItem v-for="lvl in LEVEL_OPTIONS" :key="lvl" :value="lvl">Kelas {{ lvl }}</SelectItem>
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
          <DialogTitle>{{ editingId ? 'Edit Kelas' : 'Tambah Kelas' }}</DialogTitle>
          <DialogDescription>
            {{ editingId ? 'Perbarui data kelas.' : 'Masukkan data kelas baru.' }}
          </DialogDescription>
        </DialogHeader>

        <div v-if="isLoadingDetail" class="flex justify-center py-8"><Loader2 class="w-6 h-6 animate-spin text-teal-600" /></div>
        <form v-else @submit.prevent="handleSubmit" class="space-y-4">
          <div class="space-y-2">
            <Label for="cl-major">Jurusan <span class="text-red-500">*</span></Label>
            <Select :model-value="values.major_id" @update:model-value="(val) => setFieldValue('major_id', String(val ?? ''))">
              <SelectTrigger>
                <SelectValue placeholder="Pilih Jurusan" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem
                  v-for="mj in majors"
                  :key="mj.id"
                  :value="String(mj.id)"
                >
                  {{ mj.name }} ({{ mj.code }})
                </SelectItem>
              </SelectContent>
            </Select>
            <p v-if="errors.major_id" class="text-xs text-red-500">{{ errors.major_id }}</p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label for="cl-name">Nama Kelas <span class="text-red-500">*</span></Label>
              <Input id="cl-name" :model-value="values.name" @update:model-value="(val) => setFieldValue('name', String(val ?? ''))" placeholder="Contoh: XII RPL 1" />
              <p v-if="errors.name" class="text-xs text-red-500">{{ errors.name }}</p>
            </div>
            <div class="space-y-2">
              <Label for="cl-level">Tingkat <span class="text-red-500">*</span></Label>
              <Select :model-value="values.level" @update:model-value="(val) => setFieldValue('level', String(val ?? '') as '10' | '11' | '12' | '13')">
                <SelectTrigger>
                  <SelectValue placeholder="Pilih Tingkat" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">Kelas 10</SelectItem>
                  <SelectItem value="11">Kelas 11</SelectItem>
                  <SelectItem value="12">Kelas 12</SelectItem>
                  <SelectItem value="13">Kelas 13</SelectItem>
                </SelectContent>
              </Select>
              <p v-if="errors.level" class="text-xs text-red-500">{{ errors.level }}</p>
            </div>
          </div>

          <div class="space-y-2">
            <Label for="cl-teacher">Wali Kelas (Opsional)</Label>
            <Select :model-value="values.homeroom_teacher_id" @update:model-value="(val) => setFieldValue('homeroom_teacher_id', String(val ?? 'none'))">
              <SelectTrigger>
                <SelectValue placeholder="Pilih Wali Kelas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Tidak Ada</SelectItem>
                <SelectItem
                  v-for="sv in supervisors"
                  :key="sv.id"
                  :value="String(sv.id)"
                >
                  {{ sv.full_name }} ({{ sv.employee_number }})
                </SelectItem>
              </SelectContent>
            </Select>
            <p v-if="errors.homeroom_teacher_id" class="text-xs text-red-500">{{ errors.homeroom_teacher_id }}</p>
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
