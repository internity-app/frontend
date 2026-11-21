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
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCompanyCertificatesQuery, useCompanyCertificateFilterOptionsQuery } from '@/hooks/Company/Certificates/certificate.queries';
import { useDeleteCompanyCertificateMutation, useRevokeCompanyCertificateMutation } from '@/hooks/Company/Certificates/certificate.mutations';
import RevokeCertificateDialog from '@/components/ui/certificate/RevokeCertificateDialog.vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Award, Upload, Trash2, Download, Eye, Ban } from '@lucide/vue';
import { confirmThen } from '@/lib/confirm';
import { resolveStorageUrl } from '@/lib/file';
import { useAuthStore } from '@/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import type { ColumnDef } from '@tanstack/vue-table';
import { CERTIFICATE_STATUS_VARIANTS } from '@/types/School/Certificates/certificate';
import type { Certificate, CompanyCertificateFilters, CompanyCertificateFilterOptionsParams } from '@/types/Company/Certificates/certificate';

const authStore = useAuthStore();
const router = useRouter();
const { t, te } = useI18n();

const statusLabel = (value: string, fallback?: string) =>
  te(`companyAdmin.certificates.status.${value}`) ? t(`companyAdmin.certificates.status.${value}`) : (fallback ?? value);

const canCreate = computed(() => authStore.isCompanyUser && authStore.hasPermission('industry-certificates:create'));
const canDelete = computed(() => authStore.isCompanyUser && authStore.hasPermission('industry-certificates:delete'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();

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
const { mutate: revokeCertificate, isPending: isRevoking } = useRevokeCompanyCertificateMutation();

const revokeTarget = ref<Certificate | null>(null);
const revokeOpen = ref(false);

const openRevoke = (certificate: Certificate) => {
  revokeTarget.value = certificate;
  revokeOpen.value = true;
};

const handleRevokeConfirm = (reason: string) => {
  if (!revokeTarget.value) return;
  revokeCertificate(
    { id: revokeTarget.value.id, payload: { reason } },
    { onSuccess: () => { revokeOpen.value = false; revokeTarget.value = null; } },
  );
};

const academicYears = computed(() => filterOptions.value?.data?.academic_years ?? []);
const periods = computed(() => filterOptions.value?.data?.internship_periods ?? []);
const statuses = computed(() => filterOptions.value?.data?.statuses ?? []);

const hasActiveFilters = computed(() =>
  search.value.trim() !== '' || status.value !== undefined
);

watch(debouncedSearch, resetPage);

const handleResetFilters = () => {
  search.value = '';
  status.value = undefined;
  periodId.value = undefined;
  academicYearId.value = undefined;
  resetPage();
};

const handleDelete = (certificate: Certificate) => {
  confirmThen({
    title: t('companyAdmin.certificates.index.deleteTitle'),
    message: t('companyAdmin.certificates.index.deleteMessage', { name: certificate.student_name ?? t('companyAdmin.certificates.index.fallbackStudent') })
  }, () => deleteCertificate(certificate.id));
};

const handleOpenFile = (certificate: Certificate) => {
  if (certificate.file?.file_path) window.open(resolveStorageUrl(certificate.file.file_path), '_blank', 'noopener');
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
      const facts = [
        { label: t('ui.studentIdentity.nis'), value: student?.student_number },
        { label: t('ui.studentIdentity.class'), value: student?.class?.name },
        { label: t('ui.studentIdentity.major'), value: student?.class?.major?.name }
      ].filter((fact) => !!fact.value);
      return h('div', { class: 'flex flex-col gap-0.5' }, [
        h('span', { class: 'font-bold text-navy-internity' }, row.original.student_name || '-'),
        ...facts.map((fact) => h('span', { class: 'flex gap-1.5 text-xs' }, [
          h('span', { class: 'text-slate-400' }, fact.label),
          h('span', { class: 'text-slate-600' }, fact.value ?? '')
        ]))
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
    cell: ({ row }) => h(Badge, { variant: CERTIFICATE_STATUS_VARIANTS[row.original.status] ?? 'secondary' }, () => statusLabel(row.original.status))
  },
  {
    id: 'actions',
    header: t('companyAdmin.certificates.index.columns.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      authStore.isCompanyUser && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: t('companyAdmin.certificates.index.actions.detail'),
        onClick: () => router.push({ name: 'company.certificates.detail', params: { id: row.original.id } })
      }, () => h(Eye, { class: 'w-4 h-4 text-slate-600' })),
      row.original.file?.file_path && h(Button, {
        variant: 'outline',
        size: 'icon',
        title: t('companyAdmin.certificates.index.actions.viewDownload'),
        onClick: () => handleOpenFile(row.original)
      }, () => h(Download, { class: 'w-4 h-4 text-slate-600' })),
      canDelete.value && row.original.status === 'Active' && h(Button, {
        variant: 'destructive',
        size: 'icon',
        title: t('companyAdmin.certificates.index.actions.revoke'),
        disabled: isRevoking.value,
        onClick: () => openRevoke(row.original)
      }, () => h(Ban, { class: 'w-4 h-4' })),
      canDelete.value && row.original.status === 'Draft' && h(Button, {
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
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'company.certificates.upload' })">
          <Upload class="w-4 h-4" /> {{ t('companyAdmin.certificates.index.upload') }}
        </Button>
      </template>
    </PageHeader>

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
      @update:page-index="handlePageChange"
      @update:per-page="handlePerPageChange"
    >
      <template #toolbar>
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <AcademicPeriodFilter
            v-if="academicYears.length || periods.length"
            :academic-years="academicYears"
            :periods="periods"
            v-model:academic-year-id="academicYearId"
            v-model:period-id="periodId"
            @update:period-id="resetPage"
          />

          <Input v-model="search" :placeholder="t('companyAdmin.certificates.index.searchPlaceholder')" />

          <Select
            :model-value="status ?? 'all'"
            @update:model-value="(v) => { status = v === 'all' ? undefined : String(v); resetPage(); }"
          >
            <SelectTrigger><SelectValue :placeholder="t('companyAdmin.certificates.index.statusPlaceholder')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('companyAdmin.certificates.index.allStatuses') }}</SelectItem>
              <SelectItem v-for="st in statuses" :key="st.value" :value="st.value">
                {{ statusLabel(st.value, st.label) }}
              </SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </template>
    </BaseTable>

    <RevokeCertificateDialog
      v-model:open="revokeOpen"
      :certificate="revokeTarget"
      :is-pending="isRevoking"
      @confirm="handleRevokeConfirm"
    />
  </div>
</template>
