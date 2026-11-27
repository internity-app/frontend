<script setup lang="ts">
import { formatDate } from '@/lib/date';
import { ref, computed, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/shared/AcademicPeriodFilter.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { useCompanyCertificatesQuery, useCompanyCertificateFilterOptionsQuery } from '@/hooks/Company/Certificates/certificate.queries';
import { useDeleteCompanyCertificateMutation, useRevokeCompanyCertificateMutation } from '@/hooks/Company/Certificates/certificate.mutations';
import RevokeCertificateDialog from '@/components/shared/certificate/RevokeCertificateDialog.vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Award, Upload, Trash2, Download, Eye, Ban } from '@lucide/vue';
import { confirmThen } from '@/lib/confirm';
import { resolveStorageUrl } from '@/lib/file';
import { useAuthStore } from '@/lib/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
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
const items = computed<Certificate[]>(() => data.value?.data?.data ?? []);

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

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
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
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('companyAdmin.certificates.index.columns.no') }}</TableHead>
              <TableHead>{{ t('companyAdmin.certificates.index.columns.student') }}</TableHead>
              <TableHead>{{ t('companyAdmin.certificates.index.columns.branch') }}</TableHead>
              <TableHead>{{ t('companyAdmin.certificates.index.columns.numberDate') }}</TableHead>
              <TableHead>{{ t('companyAdmin.certificates.index.columns.status') }}</TableHead>
              <TableHead>{{ t('companyAdmin.certificates.index.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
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
                  <span class="text-sm text-slate-700">{{ row.internship_placement?.company_branch?.name || '-' }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="font-mono text-sm font-bold text-navy-internity">{{ row.certificate_number || '-' }}</span>
                    <span class="text-xs text-slate-500">{{ formatDate(row.issue_date) }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge :variant="CERTIFICATE_STATUS_VARIANTS[row.status] ?? 'secondary'">{{ statusLabel(row.status) }}</Badge>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      v-if="authStore.isCompanyUser"
                      variant="outline"
                      size="icon"
                      :title="t('companyAdmin.certificates.index.actions.detail')"
                      @click="router.push({ name: 'company.certificates.detail', params: { id: row.id } })"
                    >
                      <Eye class="w-4 h-4 text-slate-600" />
                    </Button>
                    <Button
                      v-if="row.file?.file_path"
                      variant="outline"
                      size="icon"
                      :title="t('companyAdmin.certificates.index.actions.viewDownload')"
                      @click="handleOpenFile(row)"
                    >
                      <Download class="w-4 h-4 text-slate-600" />
                    </Button>
                    <Button
                      v-if="canDelete && row.status === 'Active'"
                      variant="destructive"
                      size="icon"
                      :title="t('companyAdmin.certificates.index.actions.revoke')"
                      :disabled="isRevoking"
                      @click="openRevoke(row)"
                    >
                      <Ban class="w-4 h-4" />
                    </Button>
                    <Button
                      v-if="canDelete && row.status !== 'Active'"
                      variant="destructive"
                      size="icon"
                      :title="t('common.actions.delete')"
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

    <RevokeCertificateDialog
      v-model:open="revokeOpen"
      :certificate="revokeTarget"
      :is-pending="isRevoking"
      @confirm="handleRevokeConfirm"
    />
  </div>
</template>
