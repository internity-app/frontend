<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import GuidanceEntryForm from './_components/GuidanceEntryForm.vue';
import { useCreateStudentGuidanceEntryMutation } from '@/hooks/Student/GuidanceEntries/guidanceEntry.mutations';
import { FilePlus2 } from '@lucide/vue';
import type { GuidanceEntryPayload } from '@/types/Student/GuidanceEntries/guidanceEntry';

const { t } = useI18n();
const router = useRouter();
const { mutate: createEntry, isPending } = useCreateStudentGuidanceEntryMutation();
const entryForm = ref<InstanceType<typeof GuidanceEntryForm> | null>(null);

const handleCreate = (payload: GuidanceEntryPayload) => {
  createEntry(payload, {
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
      :title="t('guidanceJournal.student.create.title')"
      :subtitle="t('guidanceJournal.student.create.subtitle')"
      backUrl="/dashboard/student/guidance-entries"
      :icon="FilePlus2"
    />

    <GuidanceEntryForm ref="entryForm" :is-pending="isPending" @create="handleCreate" />
  </div>
</template>
