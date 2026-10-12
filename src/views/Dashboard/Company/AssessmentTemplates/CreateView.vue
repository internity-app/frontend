<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import AssessmentTemplateForm, { type AssessmentTemplateFormPayload } from './_components/AssessmentTemplateForm.vue';
import { useCreateCompanyAssessmentTemplateMutation } from '@/hooks/Company/AssessmentTemplates/assessmentTemplate.mutations';
import { ClipboardList } from 'lucide-vue-next';

const router = useRouter();
const authStore = useAuthStore();
const { mutate: createTemplate, isPending } = useCreateCompanyAssessmentTemplateMutation();

const handleSubmit = (payload: AssessmentTemplateFormPayload) => {
  // Akun perusahaan: backend mengisi company_id dari profil supervisor, tetapi field ini tetap wajib di tipe payload
  const companyId = payload.company_id ?? authStore.companyId;
  if (!companyId) return;

  createTemplate({ ...payload, company_id: companyId }, {
    onSuccess: () => {
      router.push({ name: 'company.assessment-templates' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      title="Tambah Template Penilaian"
      subtitle="Atur daftar komponen dan pembobotan untuk penilaian siswa PKL."
      backUrl="/dashboard/company/assessment-templates"
      :icon="ClipboardList"
    />

    <AssessmentTemplateForm :is-pending="isPending" @submit="handleSubmit" />
  </div>
</template>
