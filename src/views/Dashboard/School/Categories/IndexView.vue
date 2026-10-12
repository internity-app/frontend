<script setup lang="ts">
import { h, ref, computed, watch, watchEffect } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useAuthStore } from '@/stores/auth';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { confirmDialog } from '@/lib/confirm';

import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '@/components/ui/dialog';
import { Plus, Trash, Edit, Loader2, GitFork, Building2 } from 'lucide-vue-next';
import { useSchoolCategoriesQuery, useCategoryDetailQuery } from '@/hooks/School/Categories/category.queries';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import { useSchoolCompaniesQuery } from '@/hooks/School/Companies/company.queries';
import {
  useCreateCategoryMutation,
  useUpdateCategoryMutation,
  useDeleteCategoryMutation
} from '@/hooks/School/Categories/category.mutations';
import type { ColumnDef } from '@tanstack/vue-table';
import type { Category } from '@/types/School/Categories/category';

// State
const authStore = useAuthStore();
const isModalOpen = ref(false);

const canCreate = computed(() => authStore.hasPermission('categories:create'));
const canUpdate = computed(() => authStore.hasPermission('categories:update'));
const canDelete = computed(() => authStore.hasPermission('categories:delete'));
const editingId = ref<number | null>(null);

// Pagination & Filters
const currentPage = ref(1);
const perPage = ref(10);
const search = ref('');
const selectedMajor = ref<string | undefined>(undefined);
const selectedCompany = ref<string | undefined>(undefined);
const debouncedSearch = useDebounce(search, 400);

const queryFilters = computed(() => {
  const f: Record<string, string | number> = {
    page: currentPage.value,
    per_page: perPage.value,
    search: debouncedSearch.value.trim(),
  };
  if (selectedMajor.value) f.major_id = Number(selectedMajor.value);
  if (selectedCompany.value) f.company_id = Number(selectedCompany.value);
  return f;
});

watch([debouncedSearch, selectedMajor, selectedCompany], () => { currentPage.value = 1; });

const resetFilters = () => {
  search.value = '';
  selectedMajor.value = undefined;
  selectedCompany.value = undefined;
  currentPage.value = 1;
};

// Queries & Mutations
const { data, isLoading } = useSchoolCategoriesQuery(queryFilters);
// Opsi filter hanya dimuat bila user boleh membaca sumbernya
const canReadMajors = computed(() => authStore.hasPermission('classes:read'));
const canReadCompanies = computed(() => authStore.hasPermission('companies:read'));
const { data: majorsData } = useSchoolMajorsListQuery(canReadMajors);
const { data: companiesData } = useSchoolCompaniesQuery(ref({ per_page: 100 }), canReadCompanies);
const createMutation = useCreateCategoryMutation();
const updateMutation = useUpdateCategoryMutation();
const deleteMutation = useDeleteCategoryMutation();

// Validation Schema
const schema = toTypedSchema(
  z.object({
    name: z.string().trim().min(1, 'Nama kategori wajib diisi').max(100, 'Nama kategori maksimal 100 karakter'),
    description: z.string().max(1000, 'Deskripsi maksimal 1000 karakter').nullable().optional(),
  })
);

const { handleSubmit, errors, resetForm, values, setFieldValue } = useForm({
  validationSchema: schema,
  initialValues: {
    name: '',
    description: '',
  }
});

// Computed

// Actions
const openCreate = () => {
  editingId.value = null;
  resetForm();
  isModalOpen.value = true;
};

const openEdit = (item: Category) => {
  editingId.value = item.id;
  isPrefilled.value = false;
  isModalOpen.value = true;
};

// Form edit diisi dari GET detail by id, bukan dari baris tabel
const isPrefilled = ref(false);
const { data: detailData, isFetching: isFetchingDetail } = useCategoryDetailQuery(editingId);
const isLoadingDetail = computed(() => editingId.value !== null && !isPrefilled.value);
watchEffect(() => {
  const item = detailData.value?.data;
  if (isPrefilled.value || isFetchingDetail.value || !item || item.id !== editingId.value) return;
  resetForm({ values: { name: item.name, description: item.description ?? '' } });
  isPrefilled.value = true;
});

const handleDelete = async (id: number) => {
  if (await confirmDialog({ title: 'Konfirmasi', message: 'Yakin ingin menghapus kategori ini?' })) {
    deleteMutation.mutate(id);
  }
};

const onModalSubmit = handleSubmit(async (formValues) => {
  try {
    if (editingId.value) {
      await updateMutation.mutateAsync({
        id: editingId.value,
        payload: {
          name: formValues.name,
          description: formValues.description?.trim() || null,
        }
      });
    } else {
      await createMutation.mutateAsync({
        name: formValues.name,
        description: formValues.description?.trim() || undefined,
      });
    }
    isModalOpen.value = false;
  } catch (error) {
    // Handled by mutation
  }
});

// Columns
const columns: ColumnDef<Category>[] = [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, 'No'),
    cell: ({ row }) => {
      const index = (currentPage.value - 1) * perPage.value + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    accessorKey: 'name',
    header: 'Nama Kategori',
  },
  {
    accessorKey: 'description',
    header: 'Deskripsi',
    cell: ({ row }) => {
      const val = row.original.description;
      return val ? h('span', { class: 'text-slate-600 line-clamp-2' }, val) : h('span', { class: 'text-slate-400 italic' }, 'Tidak ada deskripsi');
    }
  },
  {
    id: 'actions',
    header: 'Aksi',
    cell: ({ row }) => {
      return h('div', { class: 'flex items-center gap-2' }, [
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: 'Edit Kategori',
          onClick: () => openEdit(row.original)
        }, () => h(Edit, { class: 'w-4 h-4' })),
        canDelete.value && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: 'Hapus Kategori',
          onClick: () => handleDelete(row.original.id)
        }, () => h(Trash, { class: 'w-4 h-4' }))
      ]);
    }
  }
];
</script>

<template>
  <div class="space-y-6">
    <PageHeader title="Kategori Bidang & Keahlian" subtitle="Kelola kategori bidang dan keahlian untuk pemetaan jurusan dan perusahaan.">
      <template #action>
        <Button v-if="canUpdate" variant="outline" @click="$router.push({ name: 'school.categories.map-majors' })">
            <GitFork class="w-4 h-4" />
            Pemetaan Jurusan
          </Button>
          <Button v-if="canUpdate" variant="outline" @click="$router.push({ name: 'school.categories.map-companies' })">
            <Building2 class="w-4 h-4" />
            Pemetaan Perusahaan
          </Button>
          <Button v-if="canCreate" variant="navy" @click="openCreate">
            <Plus class="w-4 h-4" />
            Tambah Kategori
          </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="search.length > 0 || !!selectedMajor || !!selectedCompany" @reset="resetFilters">
      <div class="flex flex-col sm:flex-row gap-4 flex-wrap w-full">
        <div class="flex-1 min-w-48">
          <Input v-model="search" placeholder="Cari kategori..." class="w-full" />
        </div>
        <div class="w-full sm:w-48">
          <Select v-model="selectedMajor">
            <SelectTrigger><SelectValue placeholder="Semua Jurusan" /></SelectTrigger>
            <SelectContent>
              <SelectItem v-for="m in majorsData?.data?.data || []" :key="m.id" :value="String(m.id)">{{ m.name }}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div class="w-full sm:w-48">
          <Select v-model="selectedCompany">
            <SelectTrigger><SelectValue placeholder="Semua Perusahaan" /></SelectTrigger>
            <SelectContent>
              <SelectItem v-for="c in companiesData?.data?.data || []" :key="c.id" :value="String(c.id)">{{ c.name }}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </FilterContainer>

    <BaseTable
      :columns="columns"
      :data="data?.data?.data || []"
      :is-loading="isLoading"
      :page-index="currentPage"
      :page-count="data?.data?.meta?.last_page || 1"
      :total-data="data?.data?.meta?.total"
      :per-page="10"
      :can-previous-page="currentPage > 1"
      :can-next-page="currentPage < (data?.data?.meta?.last_page || 1)"
      @update:page-index="(val: number) => currentPage = val"
    />

    <!-- Create/Edit Modal -->
    <Dialog :open="isModalOpen" @update:open="isModalOpen = $event">
      <DialogContent class="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{{ editingId ? 'Edit Kategori' : 'Tambah Kategori' }}</DialogTitle>
          <DialogDescription>
            {{ editingId ? 'Perbarui data kategori.' : 'Masukkan data kategori baru.' }}
          </DialogDescription>
        </DialogHeader>

        <div v-if="isLoadingDetail" class="flex justify-center py-8"><Loader2 class="w-6 h-6 animate-spin text-teal-600" /></div>
        <form v-else @submit.prevent="onModalSubmit" class="space-y-4">
          <div class="space-y-1.5">
            <label class="text-sm font-medium">Nama Kategori <span class="text-red-500">*</span></label>
            <Input :model-value="values.name" @update:model-value="(val) => setFieldValue('name', String(val ?? ''))" placeholder="Misal: Teknologi Informasi" />
            <p v-if="errors.name" class="text-xs text-red-500">{{ errors.name }}</p>
          </div>

          <div class="space-y-1.5">
            <label class="text-sm font-medium">Deskripsi (Opsional)</label>
            <Textarea :model-value="values.description ?? ''" @update:model-value="(val) => setFieldValue('description', String(val ?? ''))" placeholder="Deskripsi kategori" />
            <p v-if="errors.description" class="text-xs text-red-500">{{ errors.description }}</p>
          </div>

          <DialogFooter class="pt-4">
            <Button type="button" variant="outline" @click="isModalOpen = false">Batal</Button>
            <Button type="submit" variant="navy" :disabled="createMutation.isPending.value || updateMutation.isPending.value">
              <Loader2 v-if="createMutation.isPending.value || updateMutation.isPending.value" class="w-4 h-4 animate-spin" />
              Simpan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  </div>
</template>
