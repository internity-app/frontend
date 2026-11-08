<script setup lang="ts">
import { h, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import { confirmThen } from '@/lib/confirm';
import { formatDate } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/ui/PageHeader.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useStudentHealthInsurancesQuery } from '@/hooks/Student/HealthInsurances/healthInsurance.queries';
import { useDeleteStudentHealthInsuranceMutation } from '@/hooks/Student/HealthInsurances/healthInsurance.mutations';
import { HeartPulse, Plus, Edit, Trash2 } from '@lucide/vue';
import type { ColumnDef } from '@tanstack/vue-table';
import { HEALTH_INSURANCE_TYPE_BADGE } from '@/types/Student/HealthInsurances/healthInsurance';
import type { HealthInsurance, HealthInsuranceFilters, HealthInsuranceType } from '@/types/Student/HealthInsurances/healthInsurance';

const { t, te } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const typeLabel = (type: HealthInsuranceType) => {
  const key = `healthInsurance.type.${type}`;
  return te(key) ? t(key) : type;
};

const canCreate = computed(() => authStore.hasPermission('health-insurances:create'));
const canUpdate = computed(() => authStore.hasPermission('health-insurances:update'));
const canDelete = computed(() => authStore.hasPermission('health-insurances:delete'));

const { pageIndex, perPage, handlePageChange, handlePerPageChange } = usePagination();

const queryFilters = computed<HealthInsuranceFilters>(() => ({ page: pageIndex.value, per_page: perPage.value }));

const { data, isLoading } = useStudentHealthInsurancesQuery(queryFilters);
const { mutate: deleteHealthInsurance, isPending: isDeleting } = useDeleteStudentHealthInsuranceMutation();

const handleDelete = (insurance: HealthInsurance) => {
  confirmThen({
    title: t('healthInsurance.index.deleteConfirm.title'),
    message: t('healthInsurance.index.deleteConfirm.message', {
      type: typeLabel(insurance.insurance_type),
      cardNumber: insurance.card_number,
    }),
    confirmText: t('healthInsurance.index.deleteConfirm.confirm'),
    variant: 'destructive',
  }, () => deleteHealthInsurance(insurance.id));
};

const columns = computed<ColumnDef<HealthInsurance>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('healthInsurance.columns.number')),
    cell: ({ row }) => h('div', { class: 'text-center' }, (pageIndex.value - 1) * perPage.value + row.index + 1),
  },
  {
    id: 'insurance_type',
    header: t('healthInsurance.columns.type'),
    cell: ({ row }) => h(Badge, { variant: HEALTH_INSURANCE_TYPE_BADGE[row.original.insurance_type], class: 'px-2.5 py-1' }, () => typeLabel(row.original.insurance_type)),
  },
  {
    id: 'provider_name',
    header: t('healthInsurance.columns.provider'),
    cell: ({ row }) => h('span', { class: 'text-sm' }, row.original.provider_name || '-'),
  },
  {
    id: 'card_number',
    header: t('healthInsurance.columns.cardNumber'),
    cell: ({ row }) => h('span', { class: 'font-semibold text-navy-internity' }, row.original.card_number),
  },
  {
    id: 'coverage_class',
    header: t('healthInsurance.columns.coverageClass'),
    cell: ({ row }) => h('span', { class: 'text-sm' }, row.original.coverage_class || '-'),
  },
  {
    id: 'valid_until',
    header: t('healthInsurance.columns.validUntil'),
    cell: ({ row }) => h('span', { class: 'text-sm' }, formatDate(row.original.valid_until)),
  },
  {
    id: 'notes',
    header: t('healthInsurance.columns.notes'),
    cell: ({ row }) => h('p', { class: 'max-w-xs text-sm text-slate-600 line-clamp-2' }, row.original.notes || '-'),
  },
  {
    id: 'actions',
    header: t('healthInsurance.columns.actions'),
    cell: ({ row }) => h('div', { class: 'flex gap-2' }, [
      canUpdate.value && h(Button, {
        variant: 'outline', size: 'icon', title: t('healthInsurance.index.actions.edit'),
        onClick: () => router.push({ name: 'student.health-insurances.edit', params: { id: row.original.id } }),
      }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })),
      canDelete.value && h(Button, {
        variant: 'destructive', size: 'icon', title: t('healthInsurance.index.actions.delete'), disabled: isDeleting.value,
        onClick: () => handleDelete(row.original),
      }, () => h(Trash2, { class: 'w-4 h-4' })),
    ]),
  },
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('healthInsurance.index.title')"
      :subtitle="t('healthInsurance.index.subtitle')"
      :icon="HeartPulse"
    >
      <template #action>
        <Button v-if="canCreate" variant="teal" @click="router.push({ name: 'student.health-insurances.create' })">
          <Plus class="w-4 h-4" /> {{ t('healthInsurance.index.create') }}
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
    />
  </div>
</template>
