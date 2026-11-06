<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDate } from '@/lib/date';
import { resolveStorageUrl } from '@/lib/file';
import { Building2, UserX } from '@lucide/vue';

import { useAuthStore } from '@/stores/auth';
import { confirmThen } from '@/lib/confirm';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { useCompanyDetailQuery } from '@/hooks/School/Companies/company.queries';
import { useSeverCompanyAdminMutation } from '@/hooks/School/Companies/company.mutations';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PARTNERSHIP_STATUS_BADGE } from '@/types/School/Companies/company';

const { t, te } = useI18n();
const route = useRoute();
const authStore = useAuthStore();
const companyId = computed(() => Number(route.params.id));

const { data, isLoading } = useCompanyDetailQuery(companyId);
const { mutate: severAdmin, isPending: isSeveringAdmin } = useSeverCompanyAdminMutation();

const company = computed(() => data.value?.data);

const canSeverAdmin = computed(() => authStore.hasPermission('companies:update') && !!company.value?.admin_supervisor_id);

const handleSeverAdmin = () => {
  const current = company.value;
  if (!current) return;
  confirmThen({
    title: t('schoolPlacement.companies.detail.severConfirm.title'),
    message: t('schoolPlacement.companies.detail.severConfirm.message', { name: current.name })
  }, () => severAdmin(current.id));
};

const partnershipBadge = computed(() => {
  const status = company.value?.partnership_status;
  if (!status) return null;
  const key = `schoolPlacement.companies.partnershipStatus.${status}`;
  return {
    variant: PARTNERSHIP_STATUS_BADGE[status].variant,
    label: te(key) ? t(key) : status
  };
});

const quotaText = computed(() => {
  const c = company.value;
  if (!c || c.student_quota === null) return t('schoolPlacement.companies.detail.quotaUnlimited');
  return t('schoolPlacement.companies.detail.quotaSummary', { available: c.available_quota ?? c.student_quota, total: c.student_quota });
});
</script>

<template>
  <div class="space-y-6 w-full animate-in fade-in duration-200">
    <SubpageHeader
      :title="t('schoolPlacement.companies.detail.title')"
      :subtitle="t('schoolPlacement.companies.detail.subtitle')"
      back-url="/dashboard/school/companies"
      :icon="Building2"
    />

    <div v-if="isLoading" class="bg-white border border-slate-200 rounded-lg p-6 shadow-sm space-y-6 flex items-center justify-center min-h-72">
      <div class="text-slate-500 font-medium">{{ t('schoolPlacement.companies.detail.loading') }}</div>
    </div>
    
    <div v-else-if="company" class="bg-white border border-slate-200 rounded-lg p-6 shadow-sm space-y-6">
      <div class="flex flex-col gap-1">
        <h3 class="text-xl font-bold text-slate-800">{{ company.name }}</h3>
        <p class="text-sm text-slate-500">{{ t('schoolPlacement.companies.detail.joinedSince', { date: formatDate(company.created_at) }) }}</p>
      </div>
      
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t">
        <div class="space-y-4">
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('schoolPlacement.companies.detail.partnershipStatus') }}</p>
            <Badge class="mt-1" :variant="partnershipBadge?.variant ?? 'outline'">
              {{ partnershipBadge?.label ?? t('schoolPlacement.companies.partnershipUnknown') }}
            </Badge>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('schoolPlacement.companies.detail.website') }}</p>
            <p class="text-sm text-slate-800 mt-1">{{ company.website || '-' }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('schoolPlacement.companies.detail.email') }}</p>
            <p class="text-sm text-slate-800 mt-1">{{ company.email || '-' }}</p>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('schoolPlacement.companies.detail.categories') }}</p>
            <div v-if="company.categories?.length" class="mt-1 flex flex-wrap gap-1.5">
              <Badge v-for="category in company.categories" :key="category.id" variant="tealSoft">{{ category.name }}</Badge>
            </div>
            <p v-else class="text-sm text-slate-800 mt-1">{{ t('schoolPlacement.companies.index.noCategory') }}</p>
          </div>
        </div>
        
        <div class="space-y-4">
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('schoolPlacement.companies.detail.mouNumber') }}</p>
            <p class="text-sm text-slate-800 mt-1">{{ company.mou_number || '-' }}</p>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('schoolPlacement.companies.detail.mouStart') }}</p>
              <p class="text-sm text-slate-800 mt-1">{{ company.mou_starts_at || '-' }}</p>
            </div>
            <div>
              <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('schoolPlacement.companies.detail.mouEnd') }}</p>
              <p class="text-sm text-slate-800 mt-1">{{ company.mou_ends_at || '-' }}</p>
            </div>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('schoolPlacement.companies.detail.mouFile') }}</p>
            <p class="text-sm text-slate-800 mt-1">
              <a v-if="company.mou_file?.file_path" :href="resolveStorageUrl(company.mou_file.file_path)" target="_blank" rel="noopener" class="underline text-teal-700">
                {{ company.mou_file.file_name }}
              </a>
              <template v-else>{{ t('schoolPlacement.companies.detail.noMouFile') }}</template>
            </p>
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('schoolPlacement.companies.detail.studentQuota') }}</p>
            <p class="text-sm text-slate-800 mt-1">
              {{ quotaText }}
            </p>
          </div>
        </div>
      </div>
      
      <div class="pt-4 border-t flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <p class="text-xs font-semibold text-slate-500 uppercase">{{ t('schoolPlacement.companies.detail.admin') }}</p>
          <p class="text-sm text-slate-800 mt-1">{{ company.admin_supervisor?.full_name || t('schoolPlacement.companies.detail.noAdmin') }}</p>
        </div>
        <Button v-if="canSeverAdmin" variant="destructive" :disabled="isSeveringAdmin" @click="handleSeverAdmin">
          <UserX class="w-4 h-4" />
          {{ t('schoolPlacement.companies.detail.severAdmin') }}
        </Button>
      </div>

      <div v-if="company.partnership_notes" class="pt-4 border-t">
        <p class="text-xs font-semibold text-slate-500 uppercase mb-2">{{ t('schoolPlacement.companies.detail.notes') }}</p>
        <p class="text-sm text-slate-800 bg-slate-50 p-3 rounded border border-slate-100">
          {{ company.partnership_notes }}
        </p>
      </div>
    </div>

    <div v-else class="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white p-10 text-center">
      <Building2 class="w-10 h-10 text-slate-300" />
      <p class="text-sm font-semibold text-slate-700">{{ t('schoolPlacement.companies.detail.notFoundTitle') }}</p>
      <p class="text-xs text-slate-500">{{ t('schoolPlacement.companies.detail.notFoundDescription') }}</p>
    </div>
  </div>
</template>
