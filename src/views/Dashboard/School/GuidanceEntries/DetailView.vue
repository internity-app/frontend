<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import { formatDateLong, formatDateTimeShort } from '@/lib/date';
import { getInitials } from '@/lib/display';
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
import { useSchoolGuidanceEntryDetailQuery } from '@/hooks/School/GuidanceEntries/guidanceEntry.queries';
import SignEntryForm from './_components/SignEntryForm.vue';
import JournalSection from './_components/JournalSection.vue';
import { BookOpenCheck, Building2, CalendarDays, FileText, GraduationCap, IdCard, NotebookPen, ShieldCheck, UserCheck } from '@lucide/vue';

const { t } = useI18n();
const route = useRoute();
const authStore = useAuthStore();

const entryId = computed(() => Number(route.params.id) || null);
const { data, isLoading } = useSchoolGuidanceEntryDetailQuery(entryId);
const entry = computed(() => data.value?.data ?? null);

const { open: previewOpen, images: previewImages, startIndex: previewStart, show: showPreview } = useImagePreview();

const canSign = computed(() => authStore.hasPermission('guidance-journals:approve')
  && (entry.value?.can_sign ?? (entry.value?.is_signed === false && !entry.value.journal?.is_signed)));

const statusLabel = computed(() => (entry.value?.is_signed ? t('guidanceJournal.status.signed') : t('guidanceJournal.status.unsigned')));
</script>

<template>
  <DetailPage>
    <DetailTopBar
      :title="t('guidanceJournal.school.detail.title')"
      :subtitle="t('guidanceJournal.school.detail.subtitle')"
      back-url="/dashboard/school/guidance-entries"
      :icon="BookOpenCheck"
    />

    <DetailLoading v-if="isLoading" />

    <template v-else-if="entry">
      <DetailHero
        :title="entry.student?.full_name || '-'"
        :initials="getInitials(entry.student?.full_name)"
      >
        <template #badges>
          <Badge :variant="entry.is_signed ? 'success' : 'warning'">{{ statusLabel }}</Badge>
        </template>
        <template #meta>
          <DetailMetaItem :label="t('ui.studentIdentity.nis')" :value="entry.student?.student_number" :icon="IdCard" />
          <DetailMetaItem :label="t('ui.studentIdentity.class')" :value="entry.student?.class_name" :icon="GraduationCap" />
          <DetailMetaItem :label="t('guidanceJournal.detail.company')" :value="entry.company_name" :icon="Building2" />
          <DetailMetaItem :label="t('guidanceJournal.detail.entryDate')" :value="formatDateLong(entry.entry_date)" :icon="CalendarDays" />
          <DetailMetaItem :label="t('guidanceJournal.detail.status')" :value="statusLabel" :icon="ShieldCheck" />
          <DetailMetaItem :label="t('guidanceJournal.detail.reportTitle')" :value="entry.report_title" :icon="FileText" />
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

        <SignEntryForm v-if="canSign" :key="entry.id" :entry-id="entry.id" />

        <JournalSection
          v-if="entry.internship_placement_id"
          :key="entry.internship_placement_id"
          :placement-id="entry.internship_placement_id"
          :report-title="entry.report_title"
          :status="entry.journal"
        />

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
