<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDate } from '@/lib/date';
import { Building2, CalendarRange, FileText, Gauge, Globe, Handshake, MapPin, UserCog, UserX } from '@lucide/vue';

import { useAuthStore } from '@/lib/stores/auth';
import { confirmThen } from '@/lib/confirm';
import { useCompanyDetailQuery } from '@/hooks/School/Companies/company.queries';
import { useSeverCompanyAdminMutation } from '@/hooks/School/Companies/company.mutations';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import FileAttachmentLink from '@/components/shared/FileAttachmentLink.vue';
import {
  DetailCallout,
  DetailEmptyState,
  DetailField,
  DetailFieldGrid,
  DetailHero,
  DetailLayout,
  DetailLoading,
  DetailMetaItem,
  DetailPage,
  DetailSection,
  DetailTopBar,
} from '@/components/ui/detail';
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

const mouPeriodText = computed(() => {
  const c = company.value;
  if (!c || (!c.mou_starts_at && !c.mou_ends_at)) return null;
  return `${formatDate(c.mou_starts_at)} - ${formatDate(c.mou_ends_at)}`;
});
</script>

<template>
  <DetailPage>
    <DetailTopBar
      :title="t('schoolPlacement.companies.detail.title')"
      :subtitle="t('schoolPlacement.companies.detail.subtitle')"
      back-url="/dashboard/school/companies"
      :icon="Building2"
    />

    <DetailLoading v-if="isLoading" />

    <template v-else-if="company">
      <DetailHero
        :title="company.name"
        :subtitle="t('schoolPlacement.companies.detail.joinedSince', { date: formatDate(company.created_at) })"
        :icon="Building2"
      >
        <template #badges>
          <Badge :variant="partnershipBadge?.variant ?? 'outline'">
            {{ partnershipBadge?.label ?? t('schoolPlacement.companies.partnershipUnknown') }}
          </Badge>
        </template>
        <template #meta>
          <DetailMetaItem :label="t('schoolPlacement.companies.detail.mouNumber')" :value="company.mou_number || t('common.noMou')" :icon="FileText" />
          <DetailMetaItem :label="t('schoolPlacement.companies.detail.mouPeriod')" :value="mouPeriodText" :icon="CalendarRange" />
          <DetailMetaItem :label="t('schoolPlacement.companies.detail.studentQuota')" :value="quotaText" :icon="Gauge" />
          <DetailMetaItem :label="t('schoolPlacement.companies.detail.admin')" :value="company.admin_supervisor?.full_name || t('schoolPlacement.companies.detail.noAdmin')" :icon="UserCog" />
        </template>
      </DetailHero>

      <DetailLayout>
        <DetailSection
          :title="t('schoolPlacement.companies.detail.sections.profile')"
          :description="t('schoolPlacement.companies.detail.sections.profileDescription')"
          :icon="Globe"
        >
          <DetailFieldGrid>
            <DetailField :label="t('schoolPlacement.companies.detail.website')" :value="company.website" />
            <DetailField :label="t('schoolPlacement.companies.detail.email')" :value="company.email" />
            <DetailField :label="t('schoolPlacement.companies.detail.categories')" full>
              <div v-if="company.categories?.length" class="flex flex-wrap gap-1.5">
                <Badge v-for="category in company.categories" :key="category.id" variant="tealSoft">{{ category.name }}</Badge>
              </div>
              <span v-else class="font-normal text-slate-500">{{ t('schoolPlacement.companies.index.noCategory') }}</span>
            </DetailField>
          </DetailFieldGrid>
        </DetailSection>

        <DetailSection
          :title="t('schoolPlacement.companies.detail.sections.partnership')"
          :description="t('schoolPlacement.companies.detail.sections.partnershipDescription')"
          :icon="Handshake"
        >
          <DetailFieldGrid>
            <DetailField :label="t('schoolPlacement.companies.detail.partnershipStatus')">
              <Badge :variant="partnershipBadge?.variant ?? 'outline'">
                {{ partnershipBadge?.label ?? t('schoolPlacement.companies.partnershipUnknown') }}
              </Badge>
            </DetailField>
            <DetailField :label="t('schoolPlacement.companies.detail.studentQuota')" :value="quotaText" />
            <DetailField :label="t('schoolPlacement.companies.detail.activePlacements')" :value="company.active_placements_count" />
            <DetailField :label="t('schoolPlacement.companies.detail.mouNumber')" :value="company.mou_number || t('common.noMou')" />
            <DetailField :label="t('schoolPlacement.companies.detail.mouStart')" :value="formatDate(company.mou_starts_at)" />
            <DetailField :label="t('schoolPlacement.companies.detail.mouEnd')" :value="formatDate(company.mou_ends_at)" />
            <DetailField :label="t('schoolPlacement.companies.detail.mouFile')" full>
              <FileAttachmentLink
                v-if="company.mou_file?.file_path"
                :file="company.mou_file"
                :label="company.mou_file.file_name || t('schoolPlacement.companies.detail.mouFile')"
              />
              <span v-else class="font-normal text-slate-500">{{ t('schoolPlacement.companies.detail.noMouFile') }}</span>
            </DetailField>
          </DetailFieldGrid>

          <DetailCallout v-if="company.partnership_notes" class="mt-6" :title="t('schoolPlacement.companies.detail.notes')">
            {{ company.partnership_notes }}
          </DetailCallout>
        </DetailSection>

        <template #aside>
          <DetailSection
            :title="t('schoolPlacement.companies.detail.sections.admin')"
            :description="t('schoolPlacement.companies.detail.sections.adminDescription')"
            :icon="UserCog"
          >
            <DetailFieldGrid :columns="1">
              <DetailField
                :label="t('schoolPlacement.companies.detail.admin')"
                :value="company.admin_supervisor?.full_name || t('schoolPlacement.companies.detail.noAdmin')"
              />
            </DetailFieldGrid>
            <template v-if="canSeverAdmin" #footer>
              <Button variant="destructive" size="sm" :disabled="isSeveringAdmin" @click="handleSeverAdmin">
                <UserX class="w-4 h-4" />
                {{ t('schoolPlacement.companies.detail.severAdmin') }}
              </Button>
            </template>
          </DetailSection>

          <DetailSection
            v-if="company.branches?.length"
            :title="t('schoolPlacement.companies.detail.sections.branches')"
            :description="t('schoolPlacement.companies.detail.sections.branchesDescription')"
            :icon="MapPin"
          >
            <DetailFieldGrid :columns="1">
              <DetailField v-for="branch in company.branches" :key="branch.id" :label="branch.name" :value="branch.address" />
            </DetailFieldGrid>
          </DetailSection>
        </template>
      </DetailLayout>
    </template>

    <DetailEmptyState
      v-else
      :icon="Building2"
      :title="t('schoolPlacement.companies.detail.notFoundTitle')"
      :description="t('schoolPlacement.companies.detail.notFoundDescription')"
    />
  </DetailPage>
</template>
