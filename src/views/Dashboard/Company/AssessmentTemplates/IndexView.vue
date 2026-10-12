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
import { useCompanyAssessmentTemplatesQuery } from '@/hooks/Company/AssessmentTemplates/assessmentTemplate.queries';
import { useDeleteCompanyAssessmentTemplateMutation } from '@/hooks/Company/AssessmentTemplates/assessmentTemplate.mutations';
import { useCompanyOptionsQuery } from '@/hooks/Company/Branches/branch.queries';
import { ClipboardList, Plus, Edit, Trash2 } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { CompanyAssessmentTemplate, CompanyAssessmentTemplateFilters } from '@/types/Company/AssessmentTemplates/assessmentTemplate';

const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('company-assessment-templates:create'));
const canUpdate = computed(() => authStore.hasPermission('company-assessment-templates:update'));
const canDelete = computed(() => authStore.hasPermission('company-assessment-templates:delete'));

// Akun perusahaan otomatis dibatasi ke perusahaannya sendiri, jadi filter perusahaan hanya untuk akun lain
const showCompanyFilter = computed(() => !authStore.isCompanyUser);
const canListCompanies = computed(() => showCompanyFilter.value && authStore.hasPermission('companies:read'));
const { data: companiesData } = useCompanyOptionsQuery(canListCompanies);
const companyOptions = computed(() => companiesData.value?.data?.data ?? []);

const pageIndex = ref(1);
const search = ref('');
const debouncedSearch = useDebounce(search, 400);
// Kembali ke halaman 1 saat kata kunci berubah agar tidak tertinggal di halaman yang sudah tidak ada
watch(debouncedSearch, () => { pageIndex.value = 1; });
const companyId = ref<number | undefined>(undefined);
const perPage = ref(10);

const queryFilters = computed<CompanyAssessmentTemplateFilters>(() => {
  const f: CompanyAssessmentTemplateFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (companyId.value) f.company_id = companyId.value;
  return f;
});

const { data, isLoading } = useCompanyAssessmentTemplatesQuery(queryFilters);
const { mutate: deleteTemplate, isPending: isDeleting } = useDeleteCompanyAssessmentTemplateMutation();

const hasActiveFilters = computed(() => search.value.trim() !== '' || companyId.value !== undefined);

const handleResetFilters = () => {
  search.value = '';
  companyId.value = undefined;
  pageIndex.value = 1;
};

const handleCompanyChange = (value: unknown) => {
  companyId.value = value === 'all' ? undefined : Number(value);
  pageIndex.value = 1;
};

const handlePerPageChange = (value: number) => {
  perPage.value = value;
  pageIndex.value = 1;
};

const handleDelete = async (template: CompanyAssessmentTemplate) => {
  const confirmed = await confirmDialog({
    title: 'Hapus Template',
    message: `Hapus template penilaian ${template.name}? Template yang sudah dipakai pada penilaian tidak dapat dihapus.`
  });
  if (confirmed) deleteTemplate(template.id);
};

const totalWeight = (template: CompanyAssessmentTemplate) =>
  (template.items ?? []).reduce((sum, item) => sum + (Number(item.weight) || 0), 0);

const formatDate = (value: string | null) =>
  value ? new Date(value).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';

const companyColumn: ColumnDef<CompanyAssessmentTemplate> = {
  id: 'company',
  header: 'Perusahaan',
  cell: ({ row }) => h('span', { class: 'text-sm text-slate-700' }, row.original.company?.name || '-')
};

const columns = computed<ColumnDef<CompanyAssessmentTemplate>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, 'No'),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  {
    id: 'name',
    header: 'Nama Template',
    cell: ({ row }) => h('span', { class: 'font-bold text-navy-internity' }, row.original.name)
  },
  ...(showCompanyFilter.value ? [companyColumn] : []),
  {
    id: 'items_count',
    header: 'Jumlah Komponen',
    cell: ({ row }) => h(Badge, { variant: 'secondary' }, () => `${row.original.items?.length || 0} Komponen`)
  },
  {
    id: 'total_weight',
    header: 'Total Bobot',
    cell: ({ row }) => {
      const total = totalWeight(row.original);
      return h(Badge, { variant: total === 100 ? 'success' : 'outline' }, () => `${total}%`);
    }
  },
  {
    id: 'created_at',
    header: 'Dibuat',
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-600' }, formatDate(row.original.created_at))
  },
  {
    id: 'actions',
    header: 'Aksi',
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      canUpdate.value && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: 'Edit',
        onClick: () => router.push({ name: 'company.assessment-templates.edit', params: { id: row.original.id } })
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
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      title="Template Penilaian Perusahaan"
      subtitle="Kelola komponen dan bobot standar penilaian siswa PKL oleh perusahaan."
      :icon="ClipboardList"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'company.assessment-templates.create' })">
          <Plus class="w-4 h-4 " /> Tambah Template
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
        <Input v-model="search" placeholder="Cari nama template..." class="w-full" @update:model-value="pageIndex = 1" />

        <div v-if="showCompanyFilter && companyOptions.length > 0" class="w-full">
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
