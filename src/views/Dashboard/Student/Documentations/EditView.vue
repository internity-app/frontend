<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import DocumentationForm from './_components/DocumentationForm.vue';
import { useStudentDocumentationDetailQuery } from '@/hooks/Student/Documentations/documentation.queries';
import { useUpdateStudentDocumentationMutation } from '@/hooks/Student/Documentations/documentation.mutations';
import { ImagePlus, Loader2 } from 'lucide-vue-next';
import type { UpdateDocumentationPayload } from '@/types/Student/Documentations/documentation';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const documentationId = computed(() => Number(route.params.id));

const { data: detailData, isLoading } = useStudentDocumentationDetailQuery(documentationId);
const { mutate: updateDocumentation, isPending } = useUpdateStudentDocumentationMutation();

const handleUpdate = (payload: UpdateDocumentationPayload) => {
  updateDocumentation({ id: documentationId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'student.documentations' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('studentJournal.documentations.edit.title')"
      :subtitle="t('studentJournal.documentations.edit.subtitle')"
      backUrl="/dashboard/student/documentations"
      :icon="ImagePlus"
    />

    <div v-if="isLoading || !detailData?.data" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <DocumentationForm
      v-else
      :key="detailData.data.id"
      :documentation="detailData.data"
      :is-pending="isPending"
      @update="handleUpdate"
    />
  </div>
</template>
