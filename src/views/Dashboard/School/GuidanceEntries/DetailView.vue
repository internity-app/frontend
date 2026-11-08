<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import { formatDateLong, formatDateTimeShort } from '@/lib/date';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Badge } from '@/components/ui/badge';
import ImagePreviewDialog from '@/components/ui/ImagePreviewDialog.vue';
import { useImagePreview } from '@/composables/Common/useImagePreview';
import { useSchoolGuidanceEntryDetailQuery } from '@/hooks/School/GuidanceEntries/guidanceEntry.queries';
import SignEntryForm from './_components/SignEntryForm.vue';
import JournalSection from './_components/JournalSection.vue';
import { BookOpenCheck, Loader2 } from '@lucide/vue';

const { t } = useI18n();
const route = useRoute();
const authStore = useAuthStore();

const entryId = computed(() => Number(route.params.id) || null);
const { data, isLoading } = useSchoolGuidanceEntryDetailQuery(entryId);
const entry = computed(() => data.value?.data ?? null);

const { open: previewOpen, images: previewImages, startIndex: previewStart, show: showPreview } = useImagePreview();

const canSign = computed(() => authStore.hasPermission('guidance-journals:approve') && entry.value?.is_signed === false);
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('guidanceJournal.school.detail.title')"
      :subtitle="entry?.student?.full_name || t('guidanceJournal.school.detail.loading')"
      backUrl="/dashboard/school/guidance-entries"
      :icon="BookOpenCheck"
    />

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <template v-else-if="entry">
      <div class="bg-white rounded-md border shadow-sm p-6 space-y-6 text-sm">
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <p class="text-xs text-slate-500">{{ t('guidanceJournal.detail.student') }}</p>
            <p class="font-bold text-navy-internity">{{ entry.student?.full_name || '-' }}</p>
            <p class="text-xs text-slate-500">
              {{ [entry.student?.student_number, entry.student?.class_name].filter(Boolean).join(' · ') || '-' }}
            </p>
          </div>
          <div>
            <p class="text-xs text-slate-500">{{ t('guidanceJournal.detail.company') }}</p>
            <p class="font-semibold text-slate-700">{{ entry.company_name || '-' }}</p>
          </div>
          <div>
            <p class="text-xs text-slate-500">{{ t('guidanceJournal.detail.entryDate') }}</p>
            <p class="font-semibold text-slate-700">{{ formatDateLong(entry.entry_date) }}</p>
          </div>
          <div class="space-y-1">
            <p class="text-xs text-slate-500">{{ t('guidanceJournal.detail.status') }}</p>
            <Badge :variant="entry.is_signed ? 'success' : 'warning'" class="px-2.5 py-1">
              {{ entry.is_signed ? t('guidanceJournal.status.signed') : t('guidanceJournal.status.unsigned') }}
            </Badge>
          </div>
        </div>

        <div>
          <p class="text-xs text-slate-500">{{ t('guidanceJournal.detail.studentNote') }}</p>
          <p class="whitespace-pre-line text-slate-700">{{ entry.student_note }}</p>
        </div>

        <div>
          <p class="text-xs text-slate-500">{{ t('guidanceJournal.detail.supervisorAdvice') }}</p>
          <p v-if="entry.supervisor_advice" class="whitespace-pre-line text-slate-700">{{ entry.supervisor_advice }}</p>
          <p v-else class="text-slate-400">{{ t('guidanceJournal.detail.noAdvice') }}</p>
        </div>

        <div v-if="entry.is_signed" class="grid grid-cols-1 gap-4 rounded-md border border-slate-200 bg-slate-50 p-4 md:grid-cols-2">
          <div class="space-y-1">
            <p class="text-xs text-slate-500">{{ t('guidanceJournal.detail.advisor') }}</p>
            <p class="font-semibold text-slate-700">{{ entry.advisor?.full_name || '-' }}</p>
            <p class="text-xs text-slate-500">{{ formatDateTimeShort(entry.signed_at) }}</p>
          </div>
          <div v-if="entry.signature_file?.file_path" class="space-y-1">
            <p class="text-xs text-slate-500">{{ t('guidanceJournal.detail.signature') }}</p>
            <button
              type="button"
              class="inline-block cursor-pointer"
              :aria-label="t('guidanceJournal.detail.signatureAlt')"
              @click="showPreview([{ url: entry.signature_file.file_path, title: t('guidanceJournal.detail.signatureAlt') }])"
            >
              <img
                :src="entry.signature_file.file_path"
                :alt="t('guidanceJournal.detail.signatureAlt')"
                class="max-h-24 rounded-md border border-slate-200 bg-white object-contain"
              />
            </button>
          </div>
        </div>
      </div>

      <SignEntryForm v-if="canSign" :key="entry.id" :entry-id="entry.id" />

      <JournalSection
        v-if="entry.internship_placement_id"
        :key="entry.internship_placement_id"
        :placement-id="entry.internship_placement_id"
        :report-title="entry.report_title"
      />
    </template>

    <ImagePreviewDialog v-model:open="previewOpen" :images="previewImages" :start-index="previewStart" />
  </div>
</template>
