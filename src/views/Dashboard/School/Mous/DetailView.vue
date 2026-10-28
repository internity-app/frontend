<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { confirmThen } from '@/lib/confirm';
import { formatDate, formatDateTime } from '@/lib/date';
import { resolveStorageUrl } from '@/lib/chat';
import { useAuthStore } from '@/stores/auth';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import RejectMouDialog from './_components/RejectMouDialog.vue';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useMouDetailQuery } from '@/hooks/School/Mous/mou.queries';
import { useSubmitMouMutation, useApproveMouMutation } from '@/hooks/School/Mous/mou.mutations';
import { MOU_STATUS_VARIANTS } from '@/types/School/Mous/mou';
import { Check, Edit, FileSignature, Loader2, Send, X } from 'lucide-vue-next';

const { t, te } = useI18n();
const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const mouId = computed(() => Number(route.params.id));

const { data, isLoading } = useMouDetailQuery(mouId);
const mou = computed(() => data.value?.data);

const { mutate: submitMou, isPending: isSubmitting } = useSubmitMouMutation();
const { mutate: approveMou, isPending: isApproving } = useApproveMouMutation();
const rejectOpen = ref(false);

const isEditable = computed(() => mou.value?.status === 'draft' || mou.value?.status === 'rejected');
const canEdit = computed(() => isEditable.value && (authStore.hasPermission('mous:update') || authStore.hasPermission('companies:update') || authStore.hasPermission('placements:update')));
const canSubmit = computed(() => isEditable.value && (authStore.hasPermission('mous:update') || authStore.hasPermission('mous:create')));
const canApprove = computed(() => (mou.value?.status === 'draft' || mou.value?.status === 'in_review') && authStore.hasPermission('mous:approve'));
const canReject = computed(() => mou.value?.status === 'in_review' && authStore.hasPermission('mous:approve'));

const statusLabel = (status: string) => (te(`schoolMous.status.${status}`) ? t(`schoolMous.status.${status}`) : status);
const customValues = computed(() => Object.entries(mou.value?.custom_values ?? {}));

const handleSubmit = () => {
  confirmThen({ title: t('ui.confirm.title'), message: t('schoolMous.detail.submitConfirm') }, () => submitMou(mouId.value));
};
const handleApprove = () => {
  confirmThen({ title: t('ui.confirm.title'), message: t('schoolMous.detail.approveConfirm') }, () => approveMou(mouId.value));
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="mou?.title || t('schoolMous.detail.title')"
      :subtitle="t('schoolMous.detail.subtitle')"
      backUrl="/dashboard/school/mous"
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
        <div>
          <dt class="text-xs text-slate-500">{{ t('schoolMous.detail.company') }}</dt>
          <dd class="font-semibold text-navy-internity">{{ mou.company?.name || '-' }}</dd>
        </div>
        <div v-if="mou.company?.email">
          <dt class="text-xs text-slate-500">{{ t('schoolMous.detail.companyEmail') }}</dt>
          <dd class="text-slate-700">{{ mou.company.email }}</dd>
        </div>
        <div v-if="mou.company?.address">
          <dt class="text-xs text-slate-500">{{ t('schoolMous.detail.companyAddress') }}</dt>
          <dd class="text-slate-700">{{ mou.company.address }}</dd>
        </div>
        <div>
          <dt class="text-xs text-slate-500">{{ t('schoolMous.detail.period') }}</dt>
          <dd class="font-semibold text-navy-internity">{{ formatDate(mou.starts_at) }} - {{ formatDate(mou.ends_at) }}</dd>
        </div>
        <div>
          <dt class="text-xs text-slate-500">{{ t('schoolMous.detail.origin') }}</dt>
          <dd class="text-slate-700">{{ t(`schoolMous.origin.${mou.is_external_upload ? 'external' : 'draft'}`) }}</dd>
        </div>
        <div v-if="mou.template">
          <dt class="text-xs text-slate-500">{{ t('schoolMous.detail.template') }}</dt>
          <dd class="text-slate-700">{{ mou.template.title }}</dd>
        </div>
        <div v-if="mou.rejection_reason" class="md:col-span-3">
          <dt class="text-xs text-slate-500">{{ t('schoolMous.detail.rejectionReason') }}</dt>
          <dd class="text-slate-700">{{ mou.rejection_reason }}</dd>
        </div>
        <div>
          <dt class="text-xs text-slate-500">{{ t('schoolMous.detail.draftedBy') }}</dt>
          <dd class="text-slate-700">{{ mou.drafted_by_user?.full_name || '-' }}</dd>
        </div>
        <div v-if="mou.approved_at">
          <dt class="text-xs text-slate-500">{{ t('schoolMous.detail.approvedBy') }}</dt>
          <dd class="text-slate-700">{{ mou.approved_by_user?.full_name || '-' }}</dd>
        </div>
        <div v-if="mou.approved_at">
          <dt class="text-xs text-slate-500">{{ t('schoolMous.detail.approvedAt') }}</dt>
          <dd class="text-slate-700">{{ formatDateTime(mou.approved_at) }}</dd>
        </div>
        <div>
          <dt class="text-xs text-slate-500">{{ t('schoolMous.detail.pdf') }}</dt>
          <dd class="text-slate-700">
            <a v-if="mou.pdf_file?.file_path" :href="resolveStorageUrl(mou.pdf_file.file_path)" target="_blank" rel="noopener" class="underline text-teal-700">
              {{ mou.pdf_file.file_name || t('schoolMous.detail.pdfAvailable') }}
            </a>
            <template v-else>{{ mou.pdf_file_id ? t('schoolMous.detail.pdfAvailable') : t('schoolMous.detail.noPdf') }}</template>
          </dd>
        </div>
      </dl>

      <div v-if="customValues.length > 0" class="border-t pt-4">
        <h3 class="mb-2 text-sm font-semibold text-navy-internity">{{ t('schoolMous.detail.customValues') }}</h3>
        <dl class="grid grid-cols-1 gap-2 text-sm md:grid-cols-3">
          <div v-for="[key, value] in customValues" :key="key">
            <dt class="text-xs text-slate-500">{{ key }}</dt>
            <dd class="text-slate-700">{{ value }}</dd>
          </div>
        </dl>
      </div>

      <div v-if="canEdit || canSubmit || canApprove || canReject" class="flex flex-wrap justify-end gap-3 border-t pt-4">
        <Button v-if="canEdit" variant="outline" @click="router.push({ name: 'school.mous.edit', params: { id: mou.id } })">
          <Edit class="w-4 h-4" />
          {{ t('schoolMous.detail.edit') }}
        </Button>
        <Button v-if="canSubmit" variant="outline" :disabled="isSubmitting" @click="handleSubmit">
          <Send class="w-4 h-4" />
          {{ t('schoolMous.detail.submit') }}
        </Button>
        <Button v-if="canReject" variant="destructive" @click="rejectOpen = true">
          <X class="w-4 h-4" />
          {{ t('schoolMous.detail.reject') }}
        </Button>
        <Button v-if="canApprove" variant="navy" :disabled="isApproving" @click="handleApprove">
          <Check class="w-4 h-4" />
          {{ t('schoolMous.detail.approve') }}
        </Button>
      </div>
    </section>

    <RejectMouDialog v-if="mou" v-model:open="rejectOpen" :mou-id="mou.id" />
  </div>
</template>
