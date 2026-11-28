<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import { DetailEmptyState } from '@/components/ui/detail';
import GuidanceEntryForm from './_components/GuidanceEntryForm.vue';
import { useGuidanceEntryLock, useStudentGuidanceEntryDetailQuery } from '@/hooks/Student/GuidanceEntries/guidanceEntry.queries';
import { useUpdateStudentGuidanceEntryMutation } from '@/hooks/Student/GuidanceEntries/guidanceEntry.mutations';
import { FilePen, Loader2 } from '@lucide/vue';
import type { UpdateGuidanceEntryPayload } from '@/types/Student/GuidanceEntries/guidanceEntry';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const entryId = computed(() => Number(route.params.id) || null);

const { data: detailData, isLoading } = useStudentGuidanceEntryDetailQuery(entryId);
const { mutate: updateEntry, isPending } = useUpdateStudentGuidanceEntryMutation();
const entry = computed(() => detailData.value?.data ?? null);
const isEntryLocked = useGuidanceEntryLock();
const isLocked = computed(() => !!entry.value && isEntryLocked(entry.value));

watch(isLocked, (locked) => {
  if (locked) router.replace({ name: 'student.guidance-entries.detail', params: { id: route.params.id } });
}, { immediate: true });

const handleUpdate = (payload: UpdateGuidanceEntryPayload) => {
  if (!entryId.value) return;
  updateEntry({ id: entryId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'student.guidance-entries' });
    },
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

    <div v-if="isLoading || isLocked" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <GuidanceEntryForm
      v-else-if="entry"
      :key="entry.id"
      :entry="entry"
      :is-pending="isPending"
      @update="handleUpdate"
    />

    <DetailEmptyState
      v-else
      :icon="FilePen"
      :title="t('guidanceJournal.detail.notFoundTitle')"
      :description="t('guidanceJournal.detail.notFoundDescription')"
    />
  </div>
</template>
