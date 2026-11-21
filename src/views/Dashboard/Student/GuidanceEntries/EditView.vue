<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import GuidanceEntryForm from './_components/GuidanceEntryForm.vue';
import { useStudentGuidanceEntryDetailQuery } from '@/hooks/Student/GuidanceEntries/guidanceEntry.queries';
import { useUpdateStudentGuidanceEntryMutation } from '@/hooks/Student/GuidanceEntries/guidanceEntry.mutations';
import { FilePen, Loader2, Lock } from '@lucide/vue';
import type { UpdateGuidanceEntryPayload } from '@/types/Student/GuidanceEntries/guidanceEntry';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const entryId = computed(() => Number(route.params.id) || null);

const { data: detailData, isLoading } = useStudentGuidanceEntryDetailQuery(entryId);
const { mutate: updateEntry, isPending } = useUpdateStudentGuidanceEntryMutation();
const entryForm = ref<InstanceType<typeof GuidanceEntryForm> | null>(null);
const entry = computed(() => detailData.value?.data ?? null);

const handleUpdate = (payload: UpdateGuidanceEntryPayload) => {
  if (!entryId.value) return;
  updateEntry({ id: entryId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'student.guidance-entries' });
    },
    onError: (error) => entryForm.value?.applyBackendErrors(error),
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('guidanceJournal.student.edit.title')"
      :subtitle="t('guidanceJournal.student.edit.subtitle')"
      backUrl="/dashboard/student/guidance-entries"
      :icon="FilePen"
    />

    <div v-if="isLoading || !entry" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <div v-else-if="entry.is_signed || entry.journal?.is_signed" class="flex items-start gap-3 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
      <Lock class="w-4 h-4 mt-0.5 shrink-0" />
      <p>{{ t('guidanceJournal.student.edit.lockedNotice') }}</p>
    </div>

    <GuidanceEntryForm
      v-else
      ref="entryForm"
      :key="entry.id"
      :entry="entry"
      :is-pending="isPending"
      @update="handleUpdate"
    />
  </div>
</template>
