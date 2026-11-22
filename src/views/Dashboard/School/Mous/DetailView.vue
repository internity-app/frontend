<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { confirmThen } from '@/lib/confirm';
import { formatDate, formatDateTime } from '@/lib/date';
import { useAuthStore } from '@/lib/stores/auth';
import RejectMouDialog from './_components/RejectMouDialog.vue';
import FileAttachmentLink from '@/components/shared/FileAttachmentLink.vue';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
  DetailSteps,
  DetailTopBar,
} from '@/components/ui/detail';
import { useMouDetailQuery } from '@/hooks/School/Mous/mou.queries';
import { useSubmitMouMutation, useApproveMouMutation, useDeleteMouMutation } from '@/hooks/School/Mous/mou.mutations';
import { MOU_STATUS_VARIANTS } from '@/types/School/Mous/mou';
import type { DetailStep } from '@/types/Common/detail';
import { Building2, CalendarRange, Check, Edit, FileSignature, FileText, Hash, Route, Send, Trash2, UserRound, X } from '@lucide/vue';

const { t, te } = useI18n();
const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const mouId = computed(() => Number(route.params.id));

const { data, isLoading } = useMouDetailQuery(mouId);
const mou = computed(() => data.value?.data);

const { mutate: submitMou, isPending: isSubmitting } = useSubmitMouMutation();
const { mutate: approveMou, isPending: isApproving } = useApproveMouMutation();
const { mutate: deleteMou, isPending: isDeleting } = useDeleteMouMutation();
const rejectOpen = ref(false);

const isDraft = computed(() => mou.value?.status === 'draft' || mou.value?.status === 'rejected');
const isInReview = computed(() => mou.value?.status === 'in_review');
const isDrafter = computed(() => mou.value?.drafted_by_user?.id === authStore.user?.id);

const canEdit = computed(() => isDraft.value && authStore.hasPermission('mous:update'));
const canSubmit = computed(() => isDraft.value && (authStore.hasPermission('mous:update') || authStore.hasPermission('mous:create')));
const canApprove = computed(() => isInReview.value && !isDrafter.value && authStore.hasPermission('mous:approve'));
const canReject = computed(() => isInReview.value && authStore.hasPermission('mous:approve'));
const canDelete = computed(() => authStore.hasPermission('mous:delete') && mou.value?.status !== 'approved');
const hasActions = computed(() => canEdit.value || canSubmit.value || canApprove.value || canReject.value || canDelete.value);

const statusLabel = (status: string) => (te(`schoolMous.status.${status}`) ? t(`schoolMous.status.${status}`) : status);

const periodText = computed(() => (mou.value ? `${formatDate(mou.value.starts_at)} - ${formatDate(mou.value.ends_at)}` : '-'));

const steps = computed<DetailStep[]>(() => {
  const current = mou.value;
  if (!current) return [];
  const isDecided = current.status === 'approved' || current.status === 'expired' || current.status === 'rejected' || current.status === 'superseded';
  const isRejected = current.status === 'rejected';
  return [
    {
      key: 'drafted',
      title: t('schoolMous.detail.steps.drafted'),
      description: current.drafted_by_user?.full_name,
      meta: current.created_at ? formatDateTime(current.created_at) : null,
      status: current.status === 'draft' ? 'current' : 'done',
    },
    {
      key: 'review',
      title: t('schoolMous.detail.steps.review'),
      status: current.status === 'draft' ? 'pending' : current.status === 'in_review' ? 'current' : 'done',
    },
    {
      key: 'decision',
      title: isRejected ? t('schoolMous.detail.steps.rejected') : t('schoolMous.detail.steps.approved'),
      description: isDecided && !isRejected ? current.approved_by_user?.full_name : null,
      meta: current.approved_at ? formatDateTime(current.approved_at) : null,
      status: isRejected ? 'rejected' : isDecided ? 'done' : 'pending',
    },
  ];
});

const handleSubmit = () => {
  confirmThen({ title: t('ui.confirm.title'), message: t('schoolMous.detail.submitConfirm'), confirmText: t('schoolMous.detail.submit'), variant: 'navy' }, () => submitMou(mouId.value));
};
const handleDelete = () => {
  confirmThen({ title: t('ui.confirm.title'), message: t('schoolMous.detail.deleteConfirm') }, () => {
    deleteMou(mouId.value, { onSuccess: () => router.push({ name: 'school.mous' }) });
  });
};
const handleApprove = () => {
  confirmThen({ title: t('ui.confirm.title'), message: t('schoolMous.detail.approveConfirm'), confirmText: t('schoolMous.detail.approve'), variant: 'teal' }, () => approveMou(mouId.value));
};
</script>

<template>
  <DetailPage>
    <DetailTopBar
      :title="t('schoolMous.detail.title')"
      :subtitle="t('schoolMous.detail.subtitle')"
      back-url="/dashboard/school/mous"
      :icon="FileSignature"
    >
      <template v-if="mou && hasActions" #actions>
        <Button v-if="canSubmit" variant="navy" :disabled="isSubmitting" @click="handleSubmit">
          <Send class="w-4 h-4" />
          {{ t('schoolMous.detail.submit') }}
        </Button>
        <Button v-if="canApprove" variant="teal" :disabled="isApproving" @click="handleApprove">
          <Check class="w-4 h-4" />
          {{ t('schoolMous.detail.approve') }}
        </Button>
        <Button v-if="canEdit" variant="outline" @click="router.push({ name: 'school.mous.edit', params: { id: mou.id } })">
          <Edit class="w-4 h-4" />
          {{ t('schoolMous.detail.edit') }}
        </Button>
        <Button v-if="canReject" variant="destructive" @click="rejectOpen = true">
          <X class="w-4 h-4" />
          {{ t('schoolMous.detail.reject') }}
        </Button>
        <Button v-if="canDelete" variant="destructive" :disabled="isDeleting" @click="handleDelete">
          <Trash2 class="w-4 h-4" />
          {{ t('schoolMous.detail.delete') }}
        </Button>
      </template>
    </DetailTopBar>

    <DetailLoading v-if="isLoading" />

    <template v-else-if="mou">
      <DetailHero
        :title="mou.title"
        :subtitle="mou.company?.name"
        :icon="FileSignature"
      >
        <template #badges>
          <Badge :variant="MOU_STATUS_VARIANTS[mou.status]">{{ statusLabel(mou.status) }}</Badge>
        </template>
        <template #meta>
          <DetailMetaItem :label="t('schoolMous.detail.mouNumber')" :value="mou.mou_number" :icon="Hash" />
          <DetailMetaItem :label="t('schoolMous.detail.company')" :value="mou.company?.name" :icon="Building2" />
          <DetailMetaItem :label="t('schoolMous.detail.period')" :value="periodText" :icon="CalendarRange" />
          <DetailMetaItem :label="t('schoolMous.detail.draftedBy')" :value="mou.drafted_by_user?.full_name" :icon="UserRound" />
        </template>
      </DetailHero>

      <DetailLayout>
        <DetailCallout v-if="mou.status === 'superseded'" variant="warning" :title="t('schoolMous.detail.supersededTitle')">
          <div class="flex flex-wrap items-center gap-2">
            <span>{{ t('schoolMous.detail.supersededDescription') }}</span>
            <RouterLink
              v-if="mou.superseded_by_mou_id"
              :to="{ name: 'school.mous.detail', params: { id: mou.superseded_by_mou_id } }"
              class="font-semibold underline"
            >
              {{ t('schoolMous.detail.viewReplacement') }}
            </RouterLink>
          </div>
        </DetailCallout>

        <DetailCallout v-if="mou.rejection_reason" variant="danger" :title="t('schoolMous.detail.rejectionReason')">
          {{ mou.rejection_reason }}
        </DetailCallout>

        <DetailSection
          :title="t('schoolMous.detail.sections.info')"
          :description="t('schoolMous.detail.sections.infoDescription')"
          :icon="FileSignature"
        >
          <DetailFieldGrid>
            <DetailField :label="t('schoolMous.detail.mouNumber')" :value="mou.mou_number" />
            <DetailField :label="t('schoolMous.detail.mouTitle')" :value="mou.title" />
            <DetailField :label="t('schoolMous.detail.period')" :value="periodText" />
            <DetailField :label="t('schoolMous.detail.draftedBy')" :value="mou.drafted_by_user?.full_name" />
            <template v-if="mou.approved_at">
              <DetailField :label="t('schoolMous.detail.approvedBy')" :value="mou.approved_by_user?.full_name" />
              <DetailField :label="t('schoolMous.detail.approvedAt')" :value="formatDateTime(mou.approved_at)" />
            </template>
          </DetailFieldGrid>
        </DetailSection>

        <DetailSection
          :title="t('schoolMous.detail.sections.company')"
          :description="t('schoolMous.detail.sections.companyDescription')"
          :icon="Building2"
        >
          <DetailFieldGrid>
            <DetailField :label="t('schoolMous.detail.company')" :value="mou.company?.name" full />
            <DetailField :label="t('schoolMous.detail.companyEmail')" :value="mou.company?.email" />
            <DetailField :label="t('schoolMous.detail.companyWebsite')" :value="mou.company?.website" />
          </DetailFieldGrid>
        </DetailSection>

        <template #aside>
          <DetailSection
            :title="t('schoolMous.detail.sections.document')"
            :description="t('schoolMous.detail.sections.documentDescription')"
            :icon="FileText"
          >
            <DetailFieldGrid :columns="1">
              <DetailField :label="t('schoolMous.detail.pdf')">
                <FileAttachmentLink
                  v-if="mou.pdf_file?.file_path"
                  :file="mou.pdf_file"
                  :label="mou.pdf_file.file_name || t('schoolMous.detail.pdfAvailable')"
                />
                <span v-else class="font-normal text-slate-500">
                  {{ mou.pdf_file_id ? t('schoolMous.detail.pdfAvailable') : t('schoolMous.detail.noPdf') }}
                </span>
              </DetailField>
            </DetailFieldGrid>
          </DetailSection>

          <DetailSection
            :title="t('schoolMous.detail.sections.progress')"
            :description="t('schoolMous.detail.sections.progressDescription')"
            :icon="Route"
          >
            <DetailSteps :items="steps" />
          </DetailSection>
        </template>
      </DetailLayout>
    </template>

    <DetailEmptyState
      v-else
      :icon="FileSignature"
      :title="t('schoolMous.detail.notFoundTitle')"
      :description="t('schoolMous.detail.notFoundDescription')"
    />

    <RejectMouDialog v-if="mou" v-model:open="rejectOpen" :mou-id="mou.id" />
  </DetailPage>
</template>
