<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDate, formatDateTime } from '@/lib/date';
import { resolveStorageUrl } from '@/lib/file';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Badge } from '@/components/ui/badge';
import { useCompanyMouDetailQuery } from '@/hooks/Company/Mous/mou.queries';
import { MOU_STATUS_VARIANTS } from '@/types/School/Mous/mou';
import { FileSignature, Loader2 } from '@lucide/vue';

const { t, te } = useI18n();
const route = useRoute();
const mouId = computed(() => Number(route.params.id) || null);

const { data, isLoading } = useCompanyMouDetailQuery(mouId);
const mou = computed(() => data.value?.data);

const statusLabel = (status: string) => (te(`companyPortal.mous.status.${status}`) ? t(`companyPortal.mous.status.${status}`) : status);
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="mou?.title || t('companyPortal.mous.detail.title')"
      :subtitle="t('companyPortal.mous.detail.subtitle')"
      backUrl="/dashboard/company/mous"
      :icon="FileSignature"
    />

    <div v-if="isLoading || !mou" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <section v-else class="bg-white rounded-md border shadow-sm p-6 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-lg font-bold text-navy-internity">{{ mou.mou_number }}</h2>
        <Badge :variant="MOU_STATUS_VARIANTS[mou.status]">{{ statusLabel(mou.status) }}</Badge>
      </div>

      <dl class="grid grid-cols-1 gap-4 text-sm md:grid-cols-3">
        <div v-if="mou.school">
          <dt class="text-xs text-slate-500">{{ t('companyPortal.mous.detail.school') }}</dt>
          <dd class="font-semibold text-navy-internity">{{ mou.school.name }}</dd>
        </div>
        <div>
          <dt class="text-xs text-slate-500">{{ t('companyPortal.mous.detail.company') }}</dt>
          <dd class="font-semibold text-navy-internity">{{ mou.company?.name || '-' }}</dd>
        </div>
        <div>
          <dt class="text-xs text-slate-500">{{ t('companyPortal.mous.detail.period') }}</dt>
          <dd class="font-semibold text-navy-internity">{{ formatDate(mou.starts_at) }} - {{ formatDate(mou.ends_at) }}</dd>
        </div>
        <div v-if="mou.approved_at">
          <dt class="text-xs text-slate-500">{{ t('companyPortal.mous.detail.approvedBy') }}</dt>
          <dd class="text-slate-700">{{ mou.approved_by_user?.full_name || '-' }}</dd>
        </div>
        <div v-if="mou.approved_at">
          <dt class="text-xs text-slate-500">{{ t('companyPortal.mous.detail.approvedAt') }}</dt>
          <dd class="text-slate-700">{{ formatDateTime(mou.approved_at) }}</dd>
        </div>
        <div>
          <dt class="text-xs text-slate-500">{{ t('companyPortal.mous.detail.pdf') }}</dt>
          <dd class="text-slate-700">
            <a v-if="mou.pdf_file?.file_path" :href="resolveStorageUrl(mou.pdf_file.file_path)" target="_blank" rel="noopener" class="underline text-teal-700">
              {{ mou.pdf_file.file_name || t('companyPortal.mous.detail.pdfAvailable') }}
            </a>
            <template v-else>{{ mou.pdf_file_id ? t('companyPortal.mous.detail.pdfAvailable') : t('companyPortal.mous.detail.noPdf') }}</template>
          </dd>
        </div>
      </dl>
    </section>
  </div>
</template>
