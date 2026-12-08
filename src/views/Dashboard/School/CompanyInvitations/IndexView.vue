<script setup lang="ts">
import { formatDate } from '@/lib/date';
import { ref, computed, toRef, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { useAuthStore } from '@/lib/stores/auth';
import { confirmThen } from '@/lib/confirm';
import { usePagination } from '@/composables/Common/usePagination';
import { useBulkSelection } from '@/composables/Common/useBulkSelection';
import PageHeader from '@/components/shared/PageHeader.vue';
import BulkActionBar from '@/components/shared/BulkActionBar.vue';
import BulkResultDialog from '@/components/shared/BulkResultDialog.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import { Button } from '@/components/ui/button';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { useCompanyInvitationsQuery } from '@/hooks/School/CompanyInvitations/companyInvitation.queries';
import {
  useBulkCancelCompanyInvitationsMutation,
  useBulkResendCompanyInvitationsMutation,
  useCancelCompanyInvitationMutation,
  useDispatchCompanyInvitationsMutation,
  useResendCompanyInvitationMutation,
} from '@/hooks/School/CompanyInvitations/companyInvitation.mutations';
import { MailPlus, Send, ArrowLeft, Ban } from '@lucide/vue';
import type { BulkResult } from '@/types/api';
import {
  COMPANY_INVITATION_STATUS_OPTIONS,
  type CompanyInvitation,
  type CompanyInvitationFilters,
  type CompanyInvitationStatus,
} from '@/types/School/CompanyInvitations/companyInvitation';

const { t, te } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canDispatch = computed(() => authStore.hasPermission('companies:create'));
const canResend = computed(() => authStore.hasPermission('companies:update'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset: resetPagination } = usePagination();
interface InvitationFilterState extends Omit<CompanyInvitationFilters, 'status'> {
  status: CompanyInvitationStatus | 'all';
}

const filters = ref<InvitationFilterState>({
  search: '',
  status: 'all',
});

const debouncedSearch = useDebounce(toRef(() => filters.value.search ?? ''), 400);

watch([debouncedSearch, () => filters.value.status], resetPage);

const queryFilters = computed(() => {
  const f: CompanyInvitationFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filters.value.status && filters.value.status !== 'all') f.status = filters.value.status;
  return f;
});

const { data, isLoading } = useCompanyInvitationsQuery(queryFilters);
const { mutate: dispatchInvitations, isPending: isDispatching } = useDispatchCompanyInvitationsMutation();
const { mutate: resendInvitation, isPending: isResending } = useResendCompanyInvitationMutation();
const { mutate: cancelInvitation, isPending: isCancelling } = useCancelCompanyInvitationMutation();
const { mutate: bulkResend, isPending: isBulkResending } = useBulkResendCompanyInvitationsMutation();
const { mutate: bulkCancel, isPending: isBulkCancelling } = useBulkCancelCompanyInvitationsMutation();

const canResendRow = (invitation: CompanyInvitation) =>
  invitation.status !== 'Accepted' && invitation.status !== 'Cancelled';
const canCancelRow = (invitation: CompanyInvitation) =>
  invitation.status !== 'Cancelled'
  && (invitation.status !== 'Accepted' || invitation.partnership_status !== 'Active');

const invitations = computed<CompanyInvitation[]>(() => data.value?.data?.data ?? []);
const selection = useBulkSelection();
const { selectedIds } = selection;
const selectableIds = computed(() => invitations.value.filter((inv) => canResendRow(inv) || canCancelRow(inv)).map((inv) => inv.id));
const resendableSelectedIds = computed(() => invitations.value.filter((inv) => selection.isSelected(inv.id) && canResendRow(inv)).map((inv) => inv.id));
const cancellableSelectedIds = computed(() => invitations.value.filter((inv) => selection.isSelected(inv.id) && canCancelRow(inv)).map((inv) => inv.id));
const hasResendableSelected = computed(() => resendableSelectedIds.value.length > 0);
const hasCancellableSelected = computed(() => cancellableSelectedIds.value.length > 0);
const allSelected = computed(() => selectableIds.value.length > 0 && selectableIds.value.every(selection.isSelected));
const someSelected = computed(() => !allSelected.value && selectableIds.value.some(selection.isSelected));
const bulkResult = ref<BulkResult | null>(null);
const showResult = ref(false);

watch(queryFilters, selection.clear);

const handleBulkDone = (res: { data: BulkResult }) => {
  selection.clear();
  if (res.data.skipped.length > 0) {
    bulkResult.value = res.data;
    showResult.value = true;
  }
};

const handleBulkResend = () => {
  const ids = resendableSelectedIds.value;
  if (ids.length === 0) return;
  confirmThen({
    title: t('schoolPeople.companyInvitations.resendConfirm.title'),
    message: t('schoolPeople.companyInvitations.bulkResendConfirm', { count: ids.length }),
    variant: 'navy'
  },() => bulkResend({ invitation_ids: ids }, { onSuccess: handleBulkDone }));
};

const handleBulkCancel = () => {
  const ids = cancellableSelectedIds.value;
  if (ids.length === 0) return;
  confirmThen({
    title: t('schoolPeople.companyInvitations.cancelConfirm.title'),
    message: t('schoolPeople.companyInvitations.bulkCancelConfirm', { count: ids.length })
  }, () => bulkCancel({ invitation_ids: ids }, { onSuccess: handleBulkDone }));
};

const hasActiveFilters = computed(() => {
  return (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
    (filters.value.status !== undefined && filters.value.status !== 'all');
});

const handleResetFilters = () => {
  filters.value = { search: '', status: 'all' };
  resetPagination();
};

const handleDispatchAll = () => {
  confirmThen({
    title: t('schoolPeople.companyInvitations.dispatchConfirm.title'),
    message: t('schoolPeople.companyInvitations.dispatchConfirm.message'),
    variant: 'navy'
  },() => dispatchInvitations({}));
};

const handleResend = (invitation: CompanyInvitation) => {
  confirmThen({
    title: t('schoolPeople.companyInvitations.resendConfirm.title'),
    message: t('schoolPeople.companyInvitations.resendConfirm.message', { email: invitation.email }),
    variant: 'navy'
  },() => resendInvitation(invitation.id));
};

const handleCancel = (invitation: CompanyInvitation) => {
  confirmThen({
    title: t('schoolPeople.companyInvitations.cancelConfirm.title'),
    message: t('schoolPeople.companyInvitations.cancelConfirm.message', { email: invitation.email })
  }, () => cancelInvitation(invitation.id));
};

const statusLabel = (status: CompanyInvitationStatus) => {
  const key = `schoolPeople.companyInvitations.status.${status}`;
  return te(key) ? t(key) : status;
};


const statusVariant = (status: CompanyInvitationStatus): BadgeVariants['variant'] => {
  switch (status) {
    case 'Accepted': return 'successSoft';
    case 'Sent': return 'tealSoft';
    case 'Pending': return 'neutralSoft';
    case 'Expired': return 'warningSoft';
    case 'Cancelled': return 'destructiveSoft';
    default: return 'outline';
  }
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolPeople.companyInvitations.title')"
      :subtitle="t('schoolPeople.companyInvitations.subtitle')"
      :icon="MailPlus"
    >
      <template #action>
        <Button v-if="canDispatch" variant="navy" :disabled="isDispatching" @click="handleDispatchAll">
          <Send class="w-4 h-4" />
          {{ t('schoolPeople.companyInvitations.dispatchAll') }}
        </Button>
        <Button variant="outline" @click="router.push({ name: 'school.companies' })">
          <ArrowLeft class="w-4 h-4" />
          {{ t('schoolPeople.companyInvitations.backToCompanies') }}
        </Button>
      </template>
    </PageHeader>

    <BulkActionBar v-if="canResend" :count="selectedIds.length" :limit-reached="selection.limitReached.value" @clear="selection.clear">
      <Button v-if="hasResendableSelected" variant="navy" :disabled="isBulkResending" @click="handleBulkResend">
        <Send class="w-4 h-4" /> {{ t('schoolPeople.companyInvitations.resendSelected') }}
      </Button>
      <Button v-if="hasCancellableSelected" variant="destructive" :disabled="isBulkCancelling" @click="handleBulkCancel">
        <Ban class="w-4 h-4" /> {{ t('schoolPeople.companyInvitations.cancelSelected') }}
      </Button>
    </BulkActionBar>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Input v-model="filters.search" :placeholder="t('schoolPeople.companyInvitations.searchPlaceholder')" />
          <Select v-model="filters.status">
            <SelectTrigger>
              <SelectValue :placeholder="t('schoolPeople.companyInvitations.allStatuses')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPeople.companyInvitations.allStatuses') }}</SelectItem>
              <SelectItem v-for="st in COMPANY_INVITATION_STATUS_OPTIONS" :key="st.value" :value="st.value">
                {{ statusLabel(st.value) }}
              </SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead v-if="canResend" class="w-10 text-center">
                <input
                  type="checkbox"
                  class="size-4 cursor-pointer rounded border-slate-300 text-teal-internity focus:ring-teal-internity disabled:cursor-not-allowed disabled:opacity-40"
                  :checked="allSelected"
                  :indeterminate="someSelected"
                  :disabled="selectableIds.length === 0"
                  :title="t('schoolPeople.companyInvitations.selectAll')"
                  @change="selection.toggleAll(selectableIds)"
                />
              </TableHead>
              <TableHead class="text-center">{{ t('schoolPeople.shared.no') }}</TableHead>
              <TableHead>{{ t('schoolPeople.companyInvitations.columns.company') }}</TableHead>
              <TableHead>{{ t('schoolPeople.shared.status') }}</TableHead>
              <TableHead>{{ t('schoolPeople.companyInvitations.columns.sentAt') }}</TableHead>
              <TableHead>{{ t('schoolPeople.companyInvitations.columns.expiresAt') }}</TableHead>
              <TableHead>{{ t('schoolPeople.companyInvitations.columns.acceptedAt') }}</TableHead>
              <TableHead>{{ t('schoolPeople.shared.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="invitations.length">
              <TableRow v-for="(row, idx) in invitations" :key="row.id">
                <TableCell v-if="canResend" class="text-center">
                  <input
                    v-if="canResendRow(row) || canCancelRow(row)"
                    type="checkbox"
                    class="size-4 cursor-pointer rounded border-slate-300 text-teal-internity focus:ring-teal-internity disabled:cursor-not-allowed disabled:opacity-40"
                    :checked="selection.isSelected(row.id)"
                    :disabled="!selection.canSelect(row.id)"
                    @change="selection.toggle(row.id)"
                  />
                </TableCell>
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="font-bold text-navy-internity">{{ row.company_name || '-' }}</span>
                    <span class="text-xs text-slate-500">{{ row.email }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge :variant="statusVariant(row.status)">{{ statusLabel(row.status) }}</Badge>
                </TableCell>
                <TableCell>
                  <span class="text-sm text-slate-600">{{ formatDate(row.sent_at) }}</span>
                </TableCell>
                <TableCell>
                  <span class="text-sm text-slate-600">{{ formatDate(row.expires_at) }}</span>
                </TableCell>
                <TableCell>
                  <span class="text-sm text-slate-600">{{ formatDate(row.accepted_at) }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      v-if="canResend && canResendRow(row)"
                      variant="outline"
                      size="icon"
                      :title="t('schoolPeople.companyInvitations.actions.resend')"
                      :disabled="isResending"
                      @click="handleResend(row)"
                    >
                      <Send class="w-4 h-4 text-teal-internity" />
                    </Button>
                    <Button
                      v-if="canResend && canCancelRow(row)"
                      variant="destructive"
                      size="icon"
                      :title="t('schoolPeople.companyInvitations.actions.cancel')"
                      :disabled="isCancelling"
                      @click="handleCancel(row)"
                    >
                      <Ban class="w-4 h-4" />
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
      :title="t('schoolPeople.companyInvitations.bulkResultTitle')"
      :result="bulkResult"
    />
  </div>
</template>
