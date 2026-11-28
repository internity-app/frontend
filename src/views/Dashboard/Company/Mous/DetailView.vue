<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import { usePartnershipsQuery } from '@/hooks/Company/Partnerships/partnership.queries';
import type { PartnershipFilters } from '@/types/Company/Partnerships/partnership';
import { Building2, CalendarRange, FileSignature, FileText, School, ShieldCheck } from '@lucide/vue';
import { Badge } from '@/components/ui/badge';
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
import { useCompanyMouDetailQuery } from '@/hooks/Company/Mous/mou.queries';
import { formatDate, formatDateTime } from '@/lib/date';
import { MOU_STATUS_VARIANTS } from '@/types/School/Mous/mou';

const { t, te } = useI18n();
const route = useRoute();
const mouId = computed(() => Number(route.params.id) || null);

const { data, isLoading } = useCompanyMouDetailQuery(mouId);
const mou = computed(() => data.value?.data);

const statusLabel = (status: string) => (te(`companyPortal.mous.status.${status}`) ? t(`companyPortal.mous.status.${status}`) : status);

const canReadPartnerships = computed(() => useAuthStore().hasPermission('partnerships:read'));
const { data: partnershipsData } = usePartnershipsQuery(ref<PartnershipFilters>({ per_page: 100 }), canReadPartnerships);
const schoolName = computed(() => mou.value?.school?.name
  ?? (partnershipsData.value?.data?.data ?? []).find((partnership) => partnership.school.id === mou.value?.school_id)?.school.name);

const periodText = computed(() => (mou.value
  ? t('companyPortal.mous.periodRange', { start: formatDate(mou.value.starts_at), end: formatDate(mou.value.ends_at) })
  : '-'));
</script>

<template>
  <DetailPage>
    <DetailTopBar
      :title="t('companyPortal.mous.detail.title')"
      :subtitle="t('companyPortal.mous.detail.subtitle')"
      back-url="/dashboard/company/mous"
      :icon="FileSignature"
    />

    <DetailLoading v-if="isLoading" />

    <template v-else-if="mou">
      <DetailHero :title="mou.title" :subtitle="mou.mou_number" :icon="FileSignature">
        <template #badges>
          <Badge :variant="MOU_STATUS_VARIANTS[mou.status]">{{ statusLabel(mou.status) }}</Badge>
        </template>
        <template #meta>
          <DetailMetaItem :label="t('companyPortal.mous.detail.school')" :value="schoolName" :icon="School" />
          <DetailMetaItem :label="t('companyPortal.mous.detail.company')" :value="mou.company?.name" :icon="Building2" />
          <DetailMetaItem :label="t('companyPortal.mous.detail.startsAt')" :value="formatDate(mou.starts_at)" :icon="CalendarRange" />
          <DetailMetaItem :label="t('companyPortal.mous.detail.endsAt')" :value="formatDate(mou.ends_at)" :icon="CalendarRange" />
        </template>
      </DetailHero>

      <DetailLayout>
        <DetailCallout v-if="mou.status === 'superseded'" variant="warning" :title="t('companyPortal.mous.detail.supersededTitle')">
          <div class="flex flex-wrap items-center gap-2">
            <span>{{ t('companyPortal.mous.detail.supersededDescription') }}</span>
            <RouterLink
              v-if="mou.superseded_by_mou_id"
              :to="{ name: 'company.mous.detail', params: { id: mou.superseded_by_mou_id } }"
              class="font-semibold underline"
            >
              {{ t('companyPortal.mous.detail.viewReplacement') }}
            </RouterLink>
          </div>
        </DetailCallout>

        <DetailSection
          :title="t('companyPortal.mous.detail.sections.agreement')"
          :description="t('companyPortal.mous.detail.sections.agreementDescription')"
          :icon="FileSignature"
        >
          <DetailFieldGrid>
            <DetailField :label="t('companyPortal.mous.detail.mouNumber')" :value="mou.mou_number" />
            <DetailField :label="t('companyPortal.mous.detail.mouTitle')" :value="mou.title" />
            <DetailField :label="t('companyPortal.mous.detail.school')" :value="schoolName" />
            <DetailField :label="t('companyPortal.mous.detail.company')" :value="mou.company?.name" />
            <DetailField :label="t('companyPortal.mous.detail.period')" :value="periodText" full />
          </DetailFieldGrid>
        </DetailSection>

        <template #aside>
          <DetailSection
            :title="t('companyPortal.mous.detail.sections.document')"
            :description="t('companyPortal.mous.detail.sections.documentDescription')"
            :icon="FileText"
          >
            <DetailFieldGrid :columns="1">
              <DetailField :label="t('companyPortal.mous.detail.pdf')">
                <FileAttachmentLink
                  v-if="mou.pdf_file?.file_path"
                  :file="mou.pdf_file"
                  :label="mou.pdf_file.file_name || t('companyPortal.mous.detail.pdfAvailable')"
                />
                <span v-else class="font-normal text-slate-500">
                  {{ mou.pdf_file_id ? t('companyPortal.mous.detail.pdfAvailable') : t('companyPortal.mous.detail.noPdf') }}
                </span>
              </DetailField>
            </DetailFieldGrid>
          </DetailSection>

          <DetailSection
            v-if="mou.approved_at"
            :title="t('companyPortal.mous.detail.sections.approval')"
            :description="t('companyPortal.mous.detail.sections.approvalDescription')"
            :icon="ShieldCheck"
          >
            <DetailFieldGrid :columns="1">
              <DetailField :label="t('companyPortal.mous.detail.approvedBy')" :value="mou.approved_by_user?.full_name" />
              <DetailField :label="t('companyPortal.mous.detail.approvedAt')" :value="formatDateTime(mou.approved_at)" />
            </DetailFieldGrid>
          </DetailSection>
        </template>
      </DetailLayout>
    </template>

    <DetailEmptyState
      v-else
      :icon="FileSignature"
      :title="t('companyPortal.mous.detail.notFoundTitle')"
      :description="t('companyPortal.mous.detail.notFoundDescription')"
    />
  </DetailPage>
</template>
