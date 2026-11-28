<script setup lang="ts">
import { formatDate } from '@/lib/date';
import { ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/shared/AcademicPeriodFilter.vue';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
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
import ExportFormatMenu from '@/components/shared/ExportFormatMenu.vue';
import BulkResultDialog from '@/components/shared/BulkResultDialog.vue';
import RevokeCertificateDialog from '@/components/shared/certificate/RevokeCertificateDialog.vue';
import { useRouter } from 'vue-router';
import { Award, Plus, Trash2, PenLine, Download, Eye, Ban } from '@lucide/vue';
import { confirmThen } from '@/lib/confirm';
import { resolveStorageUrl } from '@/lib/file';
import { formatScore } from '@/lib/display';
import { useAuthStore } from '@/lib/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import { BULK_MAX_ITEMS, useBulkSelection } from '@/composables/Common/useBulkSelection';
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
  exportCertificates({ ...activeFilters, format, type: 'School' });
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
const selectableIds = computed(() => certificates.value.filter(isSelectable).map((c) => c.id));
const allSelected = computed(() => selectableIds.value.length > 0 && selectableIds.value.every(selection.isSelected));
const someSelected = computed(() => !allSelected.value && selectableIds.value.some(selection.isSelected));

const bulkResult = ref<BulkResult | null>(null);
const showResult = ref(false);

const handleBulkSign = () => {
  if (selectedIds.value.length === 0) return;
  confirmThen({
    title: t('schoolPlacement.certificates.bulk.signConfirm.title'),
    message: t('schoolPlacement.certificates.bulk.signConfirm.message', { count: selectedIds.value.length }),
    variant: 'navy'
  },() => bulkSign({ certificate_ids: selectedIds.value }, {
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
    }),
    variant: 'navy'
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
          <Button v-if="canCreate && authStore.hasPermission('school-assessments:read')" variant="navy" @click="router.push({ name: 'school.certificates.generate' })">
            <Plus class="w-4 h-4 " /> {{ t('schoolPlacement.certificates.index.create') }}
          </Button>
          <span v-if="canSign && selection.limitReached.value" class="self-center text-xs text-slate-600">{{ t('ui.bulk.limitReached', { max: BULK_MAX_ITEMS }) }}</span>
          <Button v-if="canSign" variant="outline" :disabled="selectedIds.length === 0 || isBulkSigning" @click="handleBulkSign">
            <PenLine class="w-4 h-4" /> {{ t('schoolPlacement.certificates.bulk.signSelected', { count: selectedIds.length }) }}
          </Button>
        </div>
      </template>
    </PageHeader>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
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
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead v-if="canSign" class="w-10 text-center">
                <input
                  type="checkbox"
                  class="size-4 cursor-pointer rounded border-slate-300 text-teal-internity focus:ring-teal-internity disabled:cursor-not-allowed disabled:opacity-40"
                  :checked="allSelected"
                  :indeterminate="someSelected"
                  :disabled="selectableIds.length === 0 || isBulkSigning"
                  :title="t('schoolPlacement.certificates.bulk.selectAll')"
                  @change="selection.toggleAll(selectableIds)"
                />
              </TableHead>
              <TableHead class="text-center">{{ t('schoolPlacement.certificates.index.columns.no') }}</TableHead>
              <TableHead>{{ t('schoolPlacement.certificates.index.columns.student') }}</TableHead>
              <TableHead>{{ t('schoolPlacement.certificates.index.columns.placement') }}</TableHead>
              <TableHead>{{ t('schoolPlacement.certificates.index.columns.numberDate') }}</TableHead>
              <TableHead>{{ t('schoolPlacement.certificates.index.columns.scorePredicate') }}</TableHead>
              <TableHead>{{ t('schoolPlacement.certificates.index.columns.status') }}</TableHead>
              <TableHead>{{ t('schoolPlacement.certificates.index.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="certificates.length">
              <TableRow v-for="(row, idx) in certificates" :key="row.id">
                <TableCell v-if="canSign" class="text-center">
                  <input
                    v-if="isSelectable(row)"
                    type="checkbox"
                    class="size-4 cursor-pointer rounded border-slate-300 text-teal-internity focus:ring-teal-internity disabled:cursor-not-allowed disabled:opacity-40"
                    :checked="selection.isSelected(row.id)"
                    :disabled="isBulkSigning || !selection.canSelect(row.id)"
                    @change="selection.toggle(row.id)"
                  />
                </TableCell>
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <div class="flex flex-col gap-0.5">
                    <span class="font-bold text-navy-internity">{{ row.student_name || '-' }}</span>
                    <span v-if="row.internship_placement?.student?.student_number" class="flex gap-1.5 text-xs">
                      <span class="text-slate-400">{{ t('ui.studentIdentity.nis') }}</span>
                      <span class="text-slate-600">{{ row.internship_placement.student.student_number }}</span>
                    </span>
                    <span v-if="row.internship_placement?.student?.class?.name" class="flex gap-1.5 text-xs">
                      <span class="text-slate-400">{{ t('ui.studentIdentity.class') }}</span>
                      <span class="text-slate-600">{{ row.internship_placement.student.class.name }}</span>
                    </span>
                    <span v-if="row.internship_placement?.student?.class?.major?.name" class="flex gap-1.5 text-xs">
                      <span class="text-slate-400">{{ t('ui.studentIdentity.major') }}</span>
                      <span class="text-slate-600">{{ row.internship_placement.student.class.major.name }}</span>
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="text-sm font-semibold text-navy-internity">{{ row.internship_placement?.company?.name || '-' }}</span>
                    <span v-if="row.internship_placement?.company_branch?.name" class="text-xs text-slate-500">
                      {{ t('schoolPlacement.certificates.index.branch', { name: row.internship_placement.company_branch.name }) }}
                    </span>
                  </div>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="font-mono text-sm font-bold text-navy-internity">{{ row.certificate_number || '-' }}</span>
                    <span v-if="row.verification_code" class="font-mono text-xs text-slate-600" :title="t('ui.certificate.verificationCode')">{{ row.verification_code }}</span>
                    <span class="text-xs text-slate-500">{{ formatDate(row.issue_date) }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="text-sm font-bold text-navy-internity">{{ formatScore(row.final_score) }}</span>
                    <span class="text-xs text-slate-500">{{ row.predicate || '-' }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge :variant="CERTIFICATE_STATUS_VARIANTS[row.status] ?? 'outline'">{{ getStatusLabel(row.status) }}</Badge>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      :title="t('schoolPlacement.certificates.index.actionDetail')"
                      @click="router.push({ name: 'school.certificates.detail', params: { id: row.id } })"
                    >
                      <Eye class="w-4 h-4 text-slate-600" />
                    </Button>
                    <Button
                      v-if="row.file?.file_path"
                      variant="outline"
                      size="icon"
                      :title="t('schoolPlacement.certificates.index.actionFile')"
                      @click="handleOpenFile(row)"
                    >
                      <Download class="w-4 h-4 text-slate-600" />
                    </Button>
                    <Button
                      v-if="canSign && row.status === 'Draft'"
                      variant="outline"
                      size="icon"
                      :title="t('schoolPlacement.certificates.index.actionSign')"
                      :disabled="isSigning"
                      @click="handleSign(row)"
                    >
                      <PenLine class="w-4 h-4 text-teal-internity" />
                    </Button>
                    <Button
                      v-if="canDelete && row.status === 'Active'"
                      variant="destructive"
                      size="icon"
                      :title="t('schoolPlacement.certificates.index.actionRevoke')"
                      :disabled="isRevoking"
                      @click="openRevoke(row)"
                    >
                      <Ban class="w-4 h-4" />
                    </Button>
                    <Button
                      v-if="canDelete && row.status !== 'Active'"
                      variant="destructive"
                      size="icon"
                      :title="t('schoolPlacement.certificates.index.actionDelete')"
                      :disabled="isDeleting"
                      @click="handleDelete(row)"
                    >
                      <Trash2 class="w-4 h-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            </template>
            <TableEmpty v-else-if="!isLoading" />
          </TableBody>
        </Table>
      </div>

      <TablePagination
        :page-index="pageIndex"
        :page-count="data?.data?.meta?.last_page || 1"
        :total-data="data?.data?.meta?.total"
        :per-page="perPage"
        :is-loading="isLoading"
        :can-previous-page="pageIndex > 1"
        :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
        @update:page-index="handlePageChange"
        @update:per-page="handlePerPageChange"
      />
    </div>

    <BulkResultDialog
      v-model:open="showResult"
      :title="t('schoolPlacement.certificates.bulk.result.signTitle')"
      :result="bulkResult"
    />

    <RevokeCertificateDialog
      v-model:open="revokeOpen"
      :certificate="revokeTarget"
      :is-pending="isRevoking"
      @confirm="handleRevokeConfirm"
    />
  </div>
</template>
