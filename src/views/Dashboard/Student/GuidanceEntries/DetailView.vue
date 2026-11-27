<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import { confirmThen } from '@/lib/confirm';
import { formatDateLong, formatDateTimeShort } from '@/lib/date';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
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
import ImagePreviewDialog from '@/components/shared/ImagePreviewDialog.vue';
import { useImagePreview } from '@/composables/Common/useImagePreview';
import { useStudentGuidanceEntryDetailQuery } from '@/hooks/Student/GuidanceEntries/guidanceEntry.queries';
import { useDeleteStudentGuidanceEntryMutation } from '@/hooks/Student/GuidanceEntries/guidanceEntry.mutations';
import { useOwnActivePlacementsQuery } from '@/hooks/Student/Placements/ownPlacement.queries';
import type { ActivePlacementOption } from '@/hooks/Student/Placements/ownPlacement.queries';
import { BookOpenCheck, Building2, CalendarDays, Edit, FileText, NotebookPen, ShieldCheck, Trash2, UserCheck } from '@lucide/vue';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const entryId = computed(() => Number(route.params.id) || null);
const { data, isLoading } = useStudentGuidanceEntryDetailQuery(entryId);
const { mutate: deleteEntry, isPending: isDeleting } = useDeleteStudentGuidanceEntryMutation();

const entry = computed(() => data.value?.data ?? null);
const { open: previewOpen, images: previewImages, startIndex: previewStart, show: showPreview } = useImagePreview();
const { options: completedPlacements } = authStore.hasPermission('placements:read')
  ? useOwnActivePlacementsQuery(['Completed'])
  : { options: computed<ActivePlacementOption[]>(() => []) };
const isLocked = computed(() => entry.value?.is_signed === true
  || entry.value?.journal?.is_signed === true
  || completedPlacements.value.some((option) => option.placementId === entry.value?.internship_placement_id));
const canUpdate = computed(() => authStore.hasPermission('guidance-journals:update') && !isLocked.value);
const canDelete = computed(() => authStore.hasPermission('guidance-journals:delete') && !isLocked.value);
const statusLabel = computed(() => (entry.value?.is_signed ? t('guidanceJournal.status.signed') : t('guidanceJournal.status.unsigned')));

const handleDelete = () => {
  if (!entry.value) return;
  const id = entry.value.id;
  confirmThen({
    title: t('guidanceJournal.student.index.deleteTitle'),
    message: t('guidanceJournal.student.index.deleteMessage', { date: formatDateLong(entry.value.entry_date) }),
    variant: 'destructive',
  }, () => deleteEntry(id, { onSuccess: () => router.push({ name: 'student.guidance-entries' }) }));
};
</script>

<template>
  <DetailPage>
    <DetailTopBar
      :title="t('guidanceJournal.student.detail.title')"
      :subtitle="t('guidanceJournal.student.detail.subtitle')"
      back-url="/dashboard/student/guidance-entries"
      :icon="BookOpenCheck"
    >
      <template v-if="entry && (canUpdate || canDelete)" #actions>
        <Button v-if="canUpdate" variant="navy" @click="router.push({ name: 'student.guidance-entries.edit', params: { id: entry.id } })">
          <Edit class="w-4 h-4" />
          {{ t('common.actions.edit') }}
        </Button>
        <Button v-if="canDelete" variant="destructive" :disabled="isDeleting" @click="handleDelete">
          <Trash2 class="w-4 h-4" />
          {{ t('common.actions.delete') }}
        </Button>
      </template>
    </DetailTopBar>

    <DetailLoading v-if="isLoading" />

    <template v-else-if="entry">
      <DetailHero
        :title="formatDateLong(entry.entry_date)"
        :eyebrow="t('guidanceJournal.detail.entryDate')"
        :icon="BookOpenCheck"
      >
        <template #badges>
          <Badge :variant="entry.is_signed ? 'success' : 'warning'">{{ statusLabel }}</Badge>
        </template>
        <template #meta>
          <DetailMetaItem :label="t('guidanceJournal.detail.company')" :value="entry.company_name" :icon="Building2" />
          <DetailMetaItem :label="t('guidanceJournal.detail.reportTitle')" :value="entry.report_title" :icon="FileText" />
          <DetailMetaItem :label="t('guidanceJournal.detail.status')" :value="statusLabel" :icon="ShieldCheck" />
          <DetailMetaItem :label="t('guidanceJournal.detail.advisor')" :value="entry.advisor?.full_name" :icon="UserCheck" />
        </template>
      </DetailHero>

      <DetailLayout>
        <DetailSection
          :title="t('guidanceJournal.detail.sections.note')"
          :description="t('guidanceJournal.detail.sections.noteDescription')"
          :icon="NotebookPen"
        >
          <div class="space-y-4">
            <DetailCallout :title="t('guidanceJournal.detail.studentNote')">
              {{ entry.student_note }}
            </DetailCallout>
            <DetailCallout v-if="entry.supervisor_advice" variant="info" :title="t('guidanceJournal.detail.supervisorAdvice')">
              {{ entry.supervisor_advice }}
            </DetailCallout>
            <p v-else class="text-sm text-slate-400">{{ t('guidanceJournal.detail.noAdvice') }}</p>
          </div>
        </DetailSection>

        <template #aside>
          <DetailSection
            :title="t('guidanceJournal.detail.sections.approval')"
            :description="t('guidanceJournal.detail.sections.approvalDescription')"
            :icon="ShieldCheck"
          >
            <DetailFieldGrid v-if="entry.is_signed" :columns="1">
              <DetailField :label="t('guidanceJournal.detail.advisor')" :value="entry.advisor?.full_name" :icon="UserCheck" />
              <DetailField :label="t('guidanceJournal.detail.signedAt')" :value="formatDateTimeShort(entry.signed_at)" :icon="CalendarDays" />
              <DetailField v-if="entry.signature_file?.file_path" :label="t('guidanceJournal.detail.signature')">
                <button
                  type="button"
                  class="inline-block cursor-pointer"
                  :aria-label="t('guidanceJournal.detail.signatureAlt')"
                  @click="showPreview([{ url: entry.signature_file.file_path, title: t('guidanceJournal.detail.signatureAlt') }])"
                >
                  <img
                    :src="entry.signature_file.file_path"
                    :alt="t('guidanceJournal.detail.signatureAlt')"
                    class="max-h-24 rounded-lg border border-slate-200 bg-white object-contain"
                  />
                </button>
              </DetailField>
            </DetailFieldGrid>
            <DetailCallout v-else variant="warning">
              {{ t('guidanceJournal.detail.unsignedNotice') }}
            </DetailCallout>
          </DetailSection>
        </template>
      </DetailLayout>
    </template>

    <DetailEmptyState
      v-else
      :icon="BookOpenCheck"
      :title="t('guidanceJournal.detail.notFoundTitle')"
      :description="t('guidanceJournal.detail.notFoundDescription')"
    />

    <ImagePreviewDialog v-model:open="previewOpen" :images="previewImages" :start-index="previewStart" />
  </DetailPage>
</template>
