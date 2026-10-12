<script setup lang="ts">
import { h, ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import { confirmDialog } from '@/lib/confirm';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Edit, Trash2, ClipboardList } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import { useQuestionnairesQuery } from '@/hooks/Company/Questionnaires/questionnaire.queries';
import { useDeleteQuestionnaireMutation } from '@/hooks/Company/Questionnaires/questionnaire.mutations';
import { useCompanyOptionsQuery } from '@/hooks/Company/Branches/branch.queries';
import type { Questionnaire, QuestionnaireFilters } from '@/types/Company/Questionnaires/questionnaire';

const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('company-questionnaires:create'));
const canUpdate = computed(() => authStore.hasPermission('company-questionnaires:update'));
const canDelete = computed(() => authStore.hasPermission('company-questionnaires:delete'));

// Akun perusahaan otomatis dibatasi ke perusahaannya sendiri, jadi filter perusahaan hanya untuk akun lain
const showCompanyFilter = computed(() => !authStore.isCompanyUser);
const canListCompanies = computed(() => showCompanyFilter.value && authStore.hasPermission('companies:read'));
const { data: companiesData } = useCompanyOptionsQuery(canListCompanies);
const companyOptions = computed(() => companiesData.value?.data?.data ?? []);

const pageIndex = ref(1);
const perPage = ref(10);
const search = ref('');
const debouncedSearch = useDebounce(search, 400);
// Kembali ke halaman 1 saat kata kunci berubah agar tidak tertinggal di halaman yang sudah tidak ada
watch(debouncedSearch, () => { pageIndex.value = 1; });
const companyId = ref<number | undefined>(undefined);
const status = ref<'all' | 'active' | 'inactive'>('all');

// Backend mendukung filter: search, is_active, company_id
const queryFilters = computed<QuestionnaireFilters>(() => {
  const f: QuestionnaireFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (companyId.value) f.company_id = companyId.value;
  if (status.value !== 'all') f.is_active = status.value === 'active' ? 1 : 0;
  return f;
});

const { data, isLoading } = useQuestionnairesQuery(queryFilters);
const { mutate: deleteQuestionnaire, isPending: isDeleting } = useDeleteQuestionnaireMutation();

const hasActiveFilters = computed(() => search.value.trim() !== '' || companyId.value !== undefined || status.value !== 'all');

const handleResetFilters = () => {
  search.value = '';
  companyId.value = undefined;
  status.value = 'all';
  pageIndex.value = 1;
};

const handlePerPageChange = (value: number) => {
  perPage.value = value;
  pageIndex.value = 1;
};

const handleDelete = async (questionnaire: Questionnaire) => {
  const confirmed = await confirmDialog({
    title: 'Hapus Kuesioner',
    message: `Hapus kuesioner "${questionnaire.title}"? Kuesioner yang sudah memiliki jawaban tidak dapat dihapus.`
  });
  if (confirmed) deleteQuestionnaire(questionnaire.id);
};

const columns: ColumnDef<Questionnaire>[] = [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, 'No'),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  {
    id: 'title',
    header: 'Judul Kuesioner',
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.title),
      showCompanyFilter.value && row.original.company
        ? h('span', { class: 'text-xs text-slate-500' }, row.original.company.name)
        : null
    ])
  },
  {
    id: 'questions',
    header: 'Pertanyaan',
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700' }, `${row.original.questions?.length || 0} pertanyaan`)
  },
  {
    id: 'is_active',
    header: 'Status',
    cell: ({ row }) => h(Badge, { variant: row.original.is_active ? 'success' : 'secondary' }, () => row.original.is_active ? 'Aktif' : 'Nonaktif')
  },
  {
    id: 'created_at',
    header: 'Dibuat',
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-600' },
      row.original.created_at ? new Date(row.original.created_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-')
  },
  {
    id: 'actions',
    header: 'Aksi',
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      canUpdate.value && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: 'Edit',
        onClick: () => router.push({ name: 'company.questionnaires.edit', params: { id: row.original.id } })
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
      title="Kuesioner Perusahaan"
      subtitle="Kelola kuesioner dan pertanyaan yang akan diisi oleh siswa."
      :icon="ClipboardList"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'company.questionnaires.create' })">
          <Plus class="w-4 h-4 mr-2" /> Tambah Kuesioner
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
        <Input v-model="search" placeholder="Cari judul kuesioner..." class="w-full md:col-span-2" @update:model-value="pageIndex = 1" />

        <div v-if="showCompanyFilter && companyOptions.length > 0" class="w-full">
          <Select
            :model-value="companyId ? String(companyId) : 'all'"
            @update:model-value="(v) => { companyId = v === 'all' ? undefined : Number(v); pageIndex = 1; }"
          >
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
          <Select
            :model-value="status"
            @update:model-value="(v) => { status = String(v) as 'all' | 'active' | 'inactive'; pageIndex = 1; }"
          >
            <SelectTrigger class="w-full"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Status</SelectItem>
              <SelectItem value="active">Aktif</SelectItem>
              <SelectItem value="inactive">Nonaktif</SelectItem>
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
