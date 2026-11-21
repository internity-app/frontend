<script setup lang="ts">
import { formatDate } from '@/lib/date';
import { h, ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { useCertificatesQuery } from '@/hooks/School/Certificates/certificate.queries';
import {
  useSignCertificateMutation,
  useDeleteCertificateMutation,
  useBulkSignCertificatesMutation,
  useExportCertificatesMutation,
  useRevokeCertificateMutation,
} from '@/hooks/School/Certificates/certificate.mutations';
import ExportFormatMenu from '@/components/ui/ExportFormatMenu.vue';import BulkResultDialog from '@/components/ui/BulkResultDialog.vue';
import RevokeCertificateDialog from '@/components/ui/certificate/RevokeCertificateDialog.vue';
import { useRouter } from 'vue-router';
import { Award, Plus, Trash2, PenLine, Download, Eye, Ban } from '@lucide/vue';
import { confirmThen } from '@/lib/confirm';
import { resolveStorageUrl } from '@/lib/file';
import { useAuthStore } from '@/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import { BULK_MAX_ITEMS, bulkSelectColumn, useBulkSelection } from '@/composables/Common/useBulkSelection';
import type { ColumnDef } from '@tanstack/vue-table';
import type { BulkResult, ReportExportFormat } from '@/types/api';
import { CERTIFICATE_STATUS_OPTIONS, CERTIFICATE_STATUS_VARIANTS } from '@/types/School/Certificates/certificate';
import type { Certificate, CertificateFilters, CertificateStatus } from '@/types/School/Certificates/certificate';

const { t, te } = useI18n();
const authStore = useAuthStore();
const router = useRouter();

const canCreate = computed(() => authStore.hasPermission('certificates:create'));
const canSign = computed(() => authStore.hasPermission('certificates:approve'));
const canDelete = computed(() => authStore.hasPermission('certificates:delete'));
const canExport = computed(() => authStore.hasPermission('certificates:export'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset: resetPagination } = usePagination();

const filters = ref<CertificateFilters>({
  search: '',
  status: undefined,
  internship_period_id: undefined
});
const academicYearId = ref<number | undefined>(undefined);

const debouncedSearch = useDebounce(computed(() => filters.value.search ?? ''), 400);

const queryFilters = computed(() => {
  const f: CertificateFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value) f.search = debouncedSearch.value;
  if (filters.value.status) f.status = filters.value.status;
  if (filters.value.internship_period_id) f.internship_period_id = filters.value.internship_period_id;
  return f;
});

const { data, isLoading } = useCertificatesQuery(queryFilters);
const { mutate: exportCertificates, isPending: isExporting } = useExportCertificatesMutation();

const handleExport = (format: ReportExportFormat) => {
  const { page, per_page, ...activeFilters } = queryFilters.value;
  exportCertificates({ ...activeFilters, format });
};
const { data: filterOptions } = authStore.hasPermission('placements:read') ? usePlacementFilterOptionsQuery() : { data: ref(undefined) };
const { mutate: signCertificate, isPending: isSigning } = useSignCertificateMutation();
const { mutate: deleteCertificate, isPending: isDeleting } = useDeleteCertificateMutation();
const { mutate: revokeCertificate, isPending: isRevoking } = useRevokeCertificateMutation();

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

const { mutate: bulkSign, isPending: isBulkSigning } = useBulkSignCertificatesMutation();

const certificates = computed<Certificate[]>(() => data.value?.data?.data || []);
const isSelectable = (certificate: Certificate) => certificate.status === 'Draft';
const selection = useBulkSelection();
const { selectedIds } = selection;

const bulkResult = ref<BulkResult | null>(null);
const showResult = ref(false);

const handleBulkSign = () => {
  if (selectedIds.value.length === 0) return;
  confirmThen({
    title: t('schoolPlacement.certificates.bulk.signConfirm.title'),
    message: t('schoolPlacement.certificates.bulk.signConfirm.message', { count: selectedIds.value.length })
  }, () => bulkSign({ certificate_ids: selectedIds.value }, {
    onSuccess: (res) => {
      selection.clear();
      if (res.data.skipped.length > 0) {
        bulkResult.value = res.data;
        showResult.value = true;
      }
    }
  }));
};

const hasActiveFilters = computed(() => {
  return (
    (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
    filters.value.status !== undefined
  );
});

watch(debouncedSearch, resetPage);

const handleResetFilters = () => {
  filters.value = { search: '', status: undefined, internship_period_id: undefined };
  academicYearId.value = undefined;
  resetPagination();
};

const handleSign = (certificate: Certificate) => {
  confirmThen({
    title: t('schoolPlacement.certificates.index.signConfirm.title'),
    message: t('schoolPlacement.certificates.index.signConfirm.message', {
      name: certificate.student_name ?? t('schoolPlacement.certificates.index.studentFallback')
    })
  }, () => signCertificate(certificate.id));
};

const handleDelete = (certificate: Certificate) => {
  confirmThen({
    title: t('schoolPlacement.certificates.index.deleteConfirm.title'),
    message: t('schoolPlacement.certificates.index.deleteConfirm.message', {
      name: certificate.student_name ?? t('schoolPlacement.certificates.index.studentFallback')
    })
  }, () => deleteCertificate(certificate.id));
};

const handleOpenFile = (certificate: Certificate) => {
  if (certificate.file?.file_path) window.open(resolveStorageUrl(certificate.file.file_path), '_blank', 'noopener');
};

const getStatusLabel = (status: CertificateStatus) => {
  const key = `studentServices.certificates.status.${status}`;
  return te(key) ? t(key) : status;
};

const identityLine = (label: string, value: string | null | undefined) =>
  value ? h('span', { class: 'flex gap-1.5 text-xs' }, [h('span', { class: 'text-slate-400' }, label), h('span', { class: 'text-slate-600' }, value)]) : null;

const columns = computed<ColumnDef<Certificate>[]>(() => [
  ...(canSign.value ? [bulkSelectColumn<Certificate>({
    selection,
    rows: () => certificates.value,
    title: t('schoolPlacement.certificates.bulk.selectAll'),
    isSelectable,
    isDisabled: () => isBulkSigning.value
  })] : []),
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolPlacement.certificates.index.columns.no')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * perPage.value + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    id: 'student',
    header: t('schoolPlacement.certificates.index.columns.student'),
    cell: ({ row }) => {
      const student = row.original.internship_placement?.student;
      return h('div', { class: 'flex flex-col gap-0.5' }, [
        h('span', { class: 'font-bold text-navy-internity' }, row.original.student_name || '-'),
        identityLine(t('ui.studentIdentity.nis'), student?.student_number),
        identityLine(t('ui.studentIdentity.class'), student?.class?.name),
        identityLine(t('ui.studentIdentity.major'), student?.class?.major?.name)
      ]);
    }
  },
  {
    id: 'company',
    header: t('schoolPlacement.certificates.index.columns.placement'),
    cell: ({ row }) => {
      const placement = row.original.internship_placement;
      return h('div', { class: 'flex flex-col' }, [
        h('span', { class: 'text-sm font-semibold text-navy-internity' }, placement?.company?.name || '-'),
        placement?.company_branch?.name ? h('span', { class: 'text-xs text-slate-500' }, t('schoolPlacement.certificates.index.branch', { name: placement.company_branch.name })) : null
      ]);
    }
  },
  {
    id: 'number',
    header: t('schoolPlacement.certificates.index.columns.numberDate'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-mono text-sm font-bold text-navy-internity' }, row.original.certificate_number || '-'),
      row.original.verification_code ? h('span', { class: 'font-mono text-xs text-slate-600', title: t('ui.certificate.verificationCode') }, row.original.verification_code) : null,
      h('span', { class: 'text-xs text-slate-500' }, formatDate(row.original.issue_date))
    ])
  },
  {
    id: 'score',
    header: t('schoolPlacement.certificates.index.columns.scorePredicate'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'text-sm font-bold text-navy-internity' }, row.original.final_score !== null ? row.original.final_score.toFixed(1) : '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.predicate || '-')
    ])
  },
  {
    accessorKey: 'status',
    header: t('schoolPlacement.certificates.index.columns.status'),
    cell: ({ row }) => h(Badge, {
      variant: CERTIFICATE_STATUS_VARIANTS[row.original.status] ?? 'secondary'
    }, () => getStatusLabel(row.original.status))
  },
  {
    id: 'actions',
    header: t('schoolPlacement.certificates.index.columns.actions'),
    cell: ({ row }) => {
      const certificate = row.original;
      return h('div', { class: 'flex gap-2' }, [
        h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('schoolPlacement.certificates.index.actionDetail'),
          onClick: () => router.push({ name: 'school.certificates.detail', params: { id: certificate.id } })
        }, () => h(Eye, { class: 'w-4 h-4 text-slate-600' })),
        certificate.file?.file_path && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('schoolPlacement.certificates.index.actionFile'),
          onClick: () => handleOpenFile(certificate)
        }, () => h(Download, { class: 'w-4 h-4 text-slate-600' })),
        canSign.value && certificate.status === 'Draft' && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('schoolPlacement.certificates.index.actionSign'),
          disabled: isSigning.value,
          onClick: () => handleSign(certificate)
        }, () => h(PenLine, { class: 'w-4 h-4 text-teal-600' })),
        canDelete.value && certificate.status === 'Active' && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: t('schoolPlacement.certificates.index.actionRevoke'),
          disabled: isRevoking.value,
          onClick: () => openRevoke(certificate)
        }, () => h(Ban, { class: 'w-4 h-4' })),
        canDelete.value && certificate.status === 'Draft' && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: t('schoolPlacement.certificates.index.actionDelete'),
          disabled: isDeleting.value,
          onClick: () => handleDelete(certificate)
        }, () => h(Trash2, { class: 'w-4 h-4' }))
      ]);
    }
  }
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolPlacement.certificates.index.title')"
      :subtitle="t('schoolPlacement.certificates.index.subtitle')"
      :icon="Award"
    >
      <template #action>
        <div class="flex flex-wrap gap-2">
          <ExportFormatMenu v-if="canExport" :label="t('schoolPlacement.certificates.index.export')" :loading="isExporting" @select="handleExport" />
          <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'school.certificates.generate' })">
            <Plus class="w-4 h-4 " /> {{ t('schoolPlacement.certificates.index.create') }}
          </Button>
          <span v-if="canSign && selection.limitReached.value" class="self-center text-xs text-slate-600">{{ t('ui.bulk.limitReached', { max: BULK_MAX_ITEMS }) }}</span>
          <Button v-if="canSign" variant="outline" :disabled="selectedIds.length === 0 || isBulkSigning" @click="handleBulkSign">
            <PenLine class="w-4 h-4" /> {{ t('schoolPlacement.certificates.bulk.signSelected', { count: selectedIds.length }) }}
          </Button>
        </div>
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
            :academic-years="filterOptions?.data?.academic_years || []"
            :periods="filterOptions?.data?.internship_periods || []"
            v-model:academic-year-id="academicYearId"
            v-model:period-id="filters.internship_period_id"
            @update:period-id="resetPage"
          />

          <Input
            v-model="filters.search"
            :placeholder="t('schoolPlacement.certificates.index.searchPlaceholder')"
          />
          <Select
            :model-value="filters.status ?? 'all'"
            @update:model-value="(v) => { filters.status = v === 'all' ? undefined : String(v); resetPage(); }"
          >
            <SelectTrigger>
              <SelectValue :placeholder="t('schoolPlacement.certificates.index.statusPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPlacement.certificates.index.allStatuses') }}</SelectItem>
              <SelectItem v-for="st in CERTIFICATE_STATUS_OPTIONS" :key="st" :value="st">
                {{ getStatusLabel(st) }}
              </SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </template>
    </BaseTable>

    <BulkResultDialog
      v-model:open="showResult"
      :title="t('schoolPlacement.certificates.bulk.result.signTitle')"      :result="bulkResult"
    />

    <RevokeCertificateDialog
      v-model:open="revokeOpen"
      :certificate="revokeTarget"
      :is-pending="isRevoking"
      @confirm="handleRevokeConfirm"
    />
  </div>
</template>
