<script setup lang="ts">
import { formatDate } from '@/lib/date';
import { h, ref, computed, toRef, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { useAuthStore } from '@/stores/auth';
import { confirmDialog } from '@/lib/confirm';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCompanyInvitationsQuery } from '@/hooks/School/CompanyInvitations/companyInvitation.queries';
import {
  useCancelCompanyInvitationMutation,
  useDispatchCompanyInvitationsMutation,
  useResendCompanyInvitationMutation,
} from '@/hooks/School/CompanyInvitations/companyInvitation.mutations';
import { MailPlus, Send, RefreshCw, ArrowLeft, Ban } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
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

const pageIndex = ref(1);
interface InvitationFilterState extends Omit<CompanyInvitationFilters, 'status'> {
  status: CompanyInvitationStatus | 'all';
}

const filters = ref<InvitationFilterState>({
  page: 1,
  per_page: 10,
  search: '',
  status: 'all',
});

const debouncedSearch = useDebounce(toRef(() => filters.value.search ?? ''), 400);

watch([debouncedSearch, () => filters.value.status], () => {
  filters.value.page = 1;
  pageIndex.value = 1;
});

const queryFilters = computed(() => {
  const f: CompanyInvitationFilters = { page: filters.value.page || 1, per_page: filters.value.per_page || 10 };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filters.value.status && filters.value.status !== 'all') f.status = filters.value.status;
  return f;
});

const { data, isLoading } = useCompanyInvitationsQuery(queryFilters);
const { mutate: dispatchInvitations, isPending: isDispatching } = useDispatchCompanyInvitationsMutation();
const { mutate: resendInvitation, isPending: isResending } = useResendCompanyInvitationMutation();
const { mutate: cancelInvitation, isPending: isCancelling } = useCancelCompanyInvitationMutation();

const hasActiveFilters = computed(() => {
  return (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
    (filters.value.status !== undefined && filters.value.status !== 'all');
});

const handleResetFilters = () => {
  filters.value = { page: 1, per_page: 10, search: '', status: 'all' };
  pageIndex.value = 1;
};

const handlePageChange = (newPage: number) => {
  filters.value.page = newPage;
  pageIndex.value = newPage;
};

const handlePerPageChange = (newPerPage: number) => {
  filters.value.per_page = newPerPage;
  filters.value.page = 1;
  pageIndex.value = 1;
};

const handleDispatchAll = async () => {
  const confirmed = await confirmDialog({
    title: t('schoolPeople.companyInvitations.dispatchConfirm.title'),
    message: t('schoolPeople.companyInvitations.dispatchConfirm.message')
  });
  if (confirmed) dispatchInvitations({});
};

const handleResend = async (invitation: CompanyInvitation) => {
  const confirmed = await confirmDialog({
    title: t('schoolPeople.companyInvitations.resendConfirm.title'),
    message: t('schoolPeople.companyInvitations.resendConfirm.message', { email: invitation.email })
  });
  if (confirmed) resendInvitation(invitation.id);
};

const handleCancel = async (invitation: CompanyInvitation) => {
  const confirmed = await confirmDialog({
    title: t('schoolPeople.companyInvitations.cancelConfirm.title'),
    message: t('schoolPeople.companyInvitations.cancelConfirm.message', { email: invitation.email })
  });
  if (confirmed) cancelInvitation(invitation.id);
};

const statusLabel = (status: CompanyInvitationStatus) => {
  const key = `schoolPeople.companyInvitations.status.${status}`;
  return te(key) ? t(key) : status;
};

const statusVariant = (status: CompanyInvitationStatus): BadgeVariants['variant'] => {
  switch (status) {
    case 'Accepted': return 'success';
    case 'Sent': return 'teal';
    case 'Pending': return 'secondary';
    case 'Expired': return 'warning';
    case 'Cancelled': return 'destructive';
    default: return 'outline';
  }
};

const canResendRow = (invitation: CompanyInvitation) =>
  invitation.status !== 'Accepted' && invitation.status !== 'Cancelled';

const columns = computed<ColumnDef<CompanyInvitation>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolPeople.shared.no')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * (filters.value.per_page || 10) + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    id: 'company',
    header: t('schoolPeople.companyInvitations.columns.company'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.company_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.email)
    ])
  },
  {
    accessorKey: 'status',
    header: t('schoolPeople.shared.status'),
    cell: ({ row }) => h('div', { class: 'flex flex-col gap-1 items-start' }, [
      h(Badge, { variant: statusVariant(row.original.status) }, () => statusLabel(row.original.status)),
      row.original.is_expired && row.original.status !== 'Accepted'
        ? h('span', { class: 'text-xs text-amber-600' }, t('schoolPeople.companyInvitations.linkExpired'))
        : null
    ])
  },
  {
    accessorKey: 'sent_at',
    header: t('schoolPeople.companyInvitations.columns.sentAt'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-600' }, formatDate(row.original.sent_at))
  },
  {
    accessorKey: 'expires_at',
    header: t('schoolPeople.companyInvitations.columns.expiresAt'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-600' }, formatDate(row.original.expires_at))
  },
  {
    accessorKey: 'accepted_at',
    header: t('schoolPeople.companyInvitations.columns.acceptedAt'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-600' }, formatDate(row.original.accepted_at))
  },
  {
    id: 'actions',
    header: t('schoolPeople.shared.actions'),
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        canResend.value && canResendRow(row.original) && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('schoolPeople.companyInvitations.actions.resend'),
          disabled: isResending.value,
          onClick: () => handleResend(row.original)
        }, () => h(RefreshCw, { class: 'w-4 h-4 text-teal-600' })),
        canResend.value && canResendRow(row.original) && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('schoolPeople.companyInvitations.actions.cancel'),
          disabled: isCancelling.value,
          onClick: () => handleCancel(row.original)
        }, () => h(Ban, { class: 'w-4 h-4 text-red-500' }))
      ]);
    }
  }
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolPeople.companyInvitations.title')"
      :subtitle="t('schoolPeople.companyInvitations.subtitle')"
      :icon="MailPlus"
    >
      <template #action>
        <Button variant="outline" @click="router.push({ name: 'school.companies' })">
          <ArrowLeft class="w-4 h-4" />
          {{ t('schoolPeople.companyInvitations.backToCompanies') }}
        </Button>
        <Button v-if="canDispatch" variant="navy" :disabled="isDispatching" @click="handleDispatchAll">
          <Send class="w-4 h-4" />
          {{ t('schoolPeople.companyInvitations.dispatchAll') }}
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4">
        <div class="flex-1">
          <Input v-model="filters.search" :placeholder="t('schoolPeople.companyInvitations.searchPlaceholder')" class="w-full" />
        </div>
        <div class="w-full sm:w-56">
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
      :per-page="filters.per_page || 10"
      :can-previous-page="pageIndex > 1"
      :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
      @update:page-index="handlePageChange"
      @update:per-page="handlePerPageChange"
    />
  </div>
</template>
