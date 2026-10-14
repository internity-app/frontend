<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import DocumentationForm from './_components/DocumentationForm.vue';
import { useCreateStudentDocumentationMutation } from '@/hooks/Student/Documentations/documentation.mutations';
import { ImagePlus } from 'lucide-vue-next';
import type { DocumentationPayload } from '@/types/Student/Documentations/documentation';

const { t } = useI18n();
const router = useRouter();
const { mutate: createDocumentation, isPending } = useCreateStudentDocumentationMutation();

const handleCreate = (payload: DocumentationPayload) => {
  createDocumentation(payload, {
    onSuccess: () => {
      router.push({ name: 'student.documentations' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('studentJournal.documentations.create.title')"
      :subtitle="t('studentJournal.documentations.create.subtitle')"
      backUrl="/dashboard/student/documentations"
      :icon="ImagePlus"
    />

    <DocumentationForm :is-pending="isPending" @create="handleCreate" />
  </div>
</template>
