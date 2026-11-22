<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import { confirmThen } from '@/lib/confirm';
import { formatDate } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/shared/PageHeader.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { useStudentHealthInsurancesQuery } from '@/hooks/Student/HealthInsurances/healthInsurance.queries';
import { useDeleteStudentHealthInsuranceMutation } from '@/hooks/Student/HealthInsurances/healthInsurance.mutations';
import { HeartPulse, Plus, Edit, Trash2 } from '@lucide/vue';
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
const items = computed<HealthInsurance[]>(() => data.value?.data?.data ?? []);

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
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('healthInsurance.index.title')"
      :subtitle="t('healthInsurance.index.subtitle')"
      :icon="HeartPulse"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'student.health-insurances.create' })">
          <Plus class="w-4 h-4" /> {{ t('healthInsurance.index.create') }}
        </Button>
      </template>
    </PageHeader>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('healthInsurance.columns.number') }}</TableHead>
              <TableHead>{{ t('healthInsurance.columns.type') }}</TableHead>
              <TableHead>{{ t('healthInsurance.columns.provider') }}</TableHead>
              <TableHead>{{ t('healthInsurance.columns.cardNumber') }}</TableHead>
              <TableHead>{{ t('healthInsurance.columns.coverageClass') }}</TableHead>
              <TableHead>{{ t('healthInsurance.columns.validUntil') }}</TableHead>
              <TableHead>{{ t('healthInsurance.columns.notes') }}</TableHead>
              <TableHead>{{ t('healthInsurance.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <Badge :variant="HEALTH_INSURANCE_TYPE_BADGE[row.insurance_type]" class="px-2.5 py-1">
                    {{ typeLabel(row.insurance_type) }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <span class="text-sm">{{ row.provider_name || '-' }}</span>
                </TableCell>
                <TableCell>
                  <span class="font-semibold text-navy-internity">{{ row.card_number }}</span>
                </TableCell>
                <TableCell>
                  <span class="text-sm">{{ row.coverage_class || '-' }}</span>
                </TableCell>
                <TableCell>
                  <span class="text-sm">{{ formatDate(row.valid_until) }}</span>
                </TableCell>
                <TableCell>
                  <p class="line-clamp-2 max-w-xs text-sm text-slate-600">{{ row.notes || '-' }}</p>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      v-if="canUpdate"
                      variant="outline"
                      size="icon"
                      :title="t('healthInsurance.index.actions.edit')"
                      @click="router.push({ name: 'student.health-insurances.edit', params: { id: row.id } })"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canDelete"
                      variant="destructive"
                      size="icon"
                      :title="t('healthInsurance.index.actions.delete')"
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
  </div>
</template>
