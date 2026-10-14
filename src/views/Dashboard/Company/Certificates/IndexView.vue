<script setup lang="ts">
import { formatDate } from '@/lib/date';
import { h, ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCompanyCertificatesQuery, useCompanyCertificateFilterOptionsQuery } from '@/hooks/Company/Certificates/certificate.queries';
import { useDeleteCompanyCertificateMutation } from '@/hooks/Company/Certificates/certificate.mutations';
import UploadCertificateDialog from './_components/UploadCertificateDialog.vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Award, Upload, Trash2, ExternalLink, Eye } from 'lucide-vue-next';
import { confirmDialog } from '@/lib/confirm';
import { resolveStorageUrl } from '@/lib/chat';
import { useAuthStore } from '@/stores/auth';
import type { ColumnDef } from '@tanstack/vue-table';
import type { CertificateStatus } from '@/types/School/Certificates/certificate';
import type { Certificate, CompanyCertificateFilters, CompanyCertificateFilterOptionsParams } from '@/types/Company/Certificates/certificate';

const authStore = useAuthStore();
const router = useRouter();
const { t, te } = useI18n();

const statusLabel = (value: string, fallback?: string) =>
  te(`companyAdmin.certificates.status.${value}`) ? t(`companyAdmin.certificates.status.${value}`) : (fallback ?? value);

const canCreate = computed(() => authStore.hasPermission('industry-certificates:create'));
const canDelete = computed(() => authStore.hasPermission('industry-certificates:delete'));

const pageIndex = ref(1);
const perPage = ref(10);
const isUploadOpen = ref(false);

const search = ref('');
const debouncedSearch = useDebounce(search, 400);
const status = ref<string | undefined>(undefined);
const periodId = ref<number | undefined>(undefined);
const academicYearId = ref<number | undefined>(undefined);

const queryFilters = computed<CompanyCertificateFilters>(() => {
  const f: CompanyCertificateFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (status.value) f.status = status.value;
  if (periodId.value) f.internship_period_id = periodId.value;
  return f;
});

const optionParams = ref<CompanyCertificateFilterOptionsParams>({});
const { data, isLoading } = useCompanyCertificatesQuery(queryFilters);
const { data: filterOptions } = useCompanyCertificateFilterOptionsQuery(optionParams);
const { mutate: deleteCertificate, isPending: isDeleting } = useDeleteCompanyCertificateMutation();

const academicYears = computed(() => filterOptions.value?.data?.academic_years ?? []);
const periods = computed(() => filterOptions.value?.data?.internship_periods ?? []);
const statuses = computed(() => filterOptions.value?.data?.statuses ?? []);

const hasActiveFilters = computed(() =>
  search.value.trim() !== '' || status.value !== undefined || periodId.value !== undefined || academicYearId.value !== undefined
);

const resetPage = () => {
  pageIndex.value = 1;
};

watch(debouncedSearch, resetPage);

const handleResetFilters = () => {
  search.value = '';
  status.value = undefined;
  periodId.value = undefined;
  academicYearId.value = undefined;
  pageIndex.value = 1;
};

const handlePerPageChange = (value: number) => {
  perPage.value = value;
  pageIndex.value = 1;
};

const handleDelete = async (certificate: Certificate) => {
  const confirmed = await confirmDialog({
    title: t('companyAdmin.certificates.index.deleteTitle'),
    message: t('companyAdmin.certificates.index.deleteMessage', { name: certificate.student_name ?? t('companyAdmin.certificates.index.fallbackStudent') })
  });
  if (confirmed) deleteCertificate(certificate.id);
};

const handleOpenFile = (certificate: Certificate) => {
  if (certificate.file?.file_path) window.open(resolveStorageUrl(certificate.file.file_path), '_blank', 'noopener');
};

const getStatusVariant = (value: CertificateStatus): BadgeVariants['variant'] => {
  switch (value) {
    case 'Active': return 'success';
    case 'Draft': return 'warning';
    case 'Revoked': return 'destructive';
    default: return 'secondary';
  }
};

const columns = computed<ColumnDef<Certificate>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('companyAdmin.certificates.index.columns.no')),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  {
    id: 'student',
    header: t('companyAdmin.certificates.index.columns.student'),
    cell: ({ row }) => {
      const student = row.original.internship_placement?.student;
      return h('div', { class: 'flex flex-col' }, [
        h('span', { class: 'font-bold text-navy-internity' }, row.original.student_name || '-'),
        h('span', { class: 'text-xs text-slate-500' }, student?.student_number || '-'),
        student?.class ? h('span', { class: 'text-xs text-slate-500' }, `${student.class.name}${student.class.major ? ` - ${student.class.major.name}` : ''}`) : null
      ]);
    }
  },
  {
    id: 'branch',
    header: t('companyAdmin.certificates.index.columns.branch'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-700' }, row.original.internship_placement?.company_branch?.name || '-')
  },
  {
    id: 'number',
    header: t('companyAdmin.certificates.index.columns.numberDate'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-mono text-sm font-bold text-navy-internity' }, row.original.certificate_number || '-'),
      h('span', { class: 'text-xs text-slate-500' }, formatDate(row.original.issue_date))
    ])
  },
  {
    id: 'status',
    header: t('companyAdmin.certificates.index.columns.status'),
    cell: ({ row }) => h(Badge, { variant: getStatusVariant(row.original.status) }, () => statusLabel(row.original.status))
  },
  {
    id: 'actions',
    header: t('companyAdmin.certificates.index.columns.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      h(Button, {
        variant: 'outline',
        size: 'icon',
        title: t('companyAdmin.certificates.index.actions.detail'),
        onClick: () => router.push({ name: 'company.certificates.detail', params: { id: row.original.id } })
      }, () => h(Eye, { class: 'w-4 h-4 text-navy-internity' })),
      row.original.file?.file_path && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: t('companyAdmin.certificates.index.actions.viewDownload'),
        onClick: () => handleOpenFile(row.original)
      }, () => h(ExternalLink, { class: 'w-4 h-4 text-blue-600' })),
      canDelete.value && h(Button, {
        variant: 'destructive',
        size: 'icon',
        title: t('common.actions.delete'),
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
      :title="t('companyAdmin.certificates.index.title')"
      :subtitle="t('companyAdmin.certificates.index.subtitle')"
      :icon="Award"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="isUploadOpen = true">
          <Upload class="w-4 h-4" /> {{ t('companyAdmin.certificates.index.upload') }}
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <AcademicPeriodFilter
        v-if="academicYears.length || periods.length"
        :academic-years="academicYears"
        :periods="periods"
        v-model:academic-year-id="academicYearId"
        v-model:period-id="periodId"
        @update:period-id="resetPage"
      />

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
        <Input v-model="search" :placeholder="t('companyAdmin.certificates.index.searchPlaceholder')" class="w-full" />

        <Select
          :model-value="status ?? 'all'"
          @update:model-value="(v) => { status = v === 'all' ? undefined : String(v); resetPage(); }"
        >
          <SelectTrigger class="w-full"><SelectValue :placeholder="t('companyAdmin.certificates.index.statusPlaceholder')" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{{ t('companyAdmin.certificates.index.allStatuses') }}</SelectItem>
            <SelectItem v-for="st in statuses" :key="st.value" :value="st.value">
              {{ statusLabel(st.value, st.label) }}
            </SelectItem>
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
      :per-page="perPage"
      :can-previous-page="pageIndex > 1"
      :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
      @update:page-index="(val: number) => pageIndex = val"
      @update:per-page="handlePerPageChange"
    />

    <UploadCertificateDialog v-if="canCreate" v-model:open="isUploadOpen" />
  </div>
</template>
