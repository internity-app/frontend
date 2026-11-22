<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import HealthInsuranceForm from './_components/HealthInsuranceForm.vue';
import { useCreateStudentHealthInsuranceMutation } from '@/hooks/Student/HealthInsurances/healthInsurance.mutations';
import { HeartPulse } from '@lucide/vue';
import type { HealthInsurancePayload } from '@/types/Student/HealthInsurances/healthInsurance';

const { t } = useI18n();
const router = useRouter();
const { mutate: createHealthInsurance, isPending } = useCreateStudentHealthInsuranceMutation();

const handleCreate = (payload: HealthInsurancePayload) => {
  createHealthInsurance(payload, {
    onSuccess: () => {
      router.push({ name: 'student.health-insurances' });
    },
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('healthInsurance.create.title')"
      :subtitle="t('healthInsurance.create.subtitle')"
      backUrl="/dashboard/student/health-insurances"
      :icon="HeartPulse"
    />

    <HealthInsuranceForm :is-pending="isPending" @submit="handleCreate" />
  </div>
</template>
