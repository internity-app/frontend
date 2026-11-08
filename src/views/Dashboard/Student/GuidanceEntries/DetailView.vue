<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import { confirmThen } from '@/lib/confirm';
import { formatDateLong, formatDateTimeShort } from '@/lib/date';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import ImagePreviewDialog from '@/components/ui/ImagePreviewDialog.vue';
import { useImagePreview } from '@/composables/Common/useImagePreview';
import { useStudentGuidanceEntryDetailQuery } from '@/hooks/Student/GuidanceEntries/guidanceEntry.queries';
import { useDeleteStudentGuidanceEntryMutation } from '@/hooks/Student/GuidanceEntries/guidanceEntry.mutations';
import { BookOpenCheck, Edit, Loader2, Trash2 } from '@lucide/vue';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const entryId = computed(() => Number(route.params.id) || null);
const { data, isLoading } = useStudentGuidanceEntryDetailQuery(entryId);
const { mutate: deleteEntry, isPending: isDeleting } = useDeleteStudentGuidanceEntryMutation();

const entry = computed(() => data.value?.data ?? null);
const { open: previewOpen, images: previewImages, startIndex: previewStart, show: showPreview } = useImagePreview();
const canUpdate = computed(() => authStore.hasPermission('guidance-journals:update') && entry.value?.is_signed === false);
const canDelete = computed(() => authStore.hasPermission('guidance-journals:delete') && entry.value?.is_signed === false);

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
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('guidanceJournal.student.detail.title')"
      :subtitle="entry ? formatDateLong(entry.entry_date) : t('guidanceJournal.student.detail.loading')"
      backUrl="/dashboard/student/guidance-entries"
      :icon="BookOpenCheck"
    >
      <template #action>
        <div class="flex gap-2">
          <Button v-if="canUpdate && entry" variant="navyOutline" @click="router.push({ name: 'student.guidance-entries.edit', params: { id: entry.id } })">
            <Edit class="w-4 h-4" />
            {{ t('common.actions.edit') }}
          </Button>
          <Button v-if="canDelete" variant="destructive" :disabled="isDeleting" @click="handleDelete">
            <Trash2 class="w-4 h-4" />
            {{ t('common.actions.delete') }}
          </Button>
        </div>
      </template>
    </SubpageHeader>

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <div v-else-if="entry" class="bg-white rounded-md border shadow-sm p-6 space-y-6 text-sm">
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <p class="text-xs text-slate-500">{{ t('guidanceJournal.detail.entryDate') }}</p>
          <p class="font-semibold text-slate-700">{{ formatDateLong(entry.entry_date) }}</p>
        </div>
        <div>
          <p class="text-xs text-slate-500">{{ t('guidanceJournal.detail.company') }}</p>
          <p class="font-semibold text-slate-700">{{ entry.company_name || '-' }}</p>
        </div>
        <div>
          <p class="text-xs text-slate-500">{{ t('guidanceJournal.detail.reportTitle') }}</p>
          <p class="font-semibold text-slate-700">{{ entry.report_title || '-' }}</p>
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

    <ImagePreviewDialog v-model:open="previewOpen" :images="previewImages" :start-index="previewStart" />
  </div>
</template>
