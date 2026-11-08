<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import HealthInsuranceForm from './_components/HealthInsuranceForm.vue';
import { useCreateStudentHealthInsuranceMutation } from '@/hooks/Student/HealthInsurances/healthInsurance.mutations';
import { HeartPulse } from '@lucide/vue';
import type { HealthInsurancePayload } from '@/types/Student/HealthInsurances/healthInsurance';

const { t } = useI18n();
const router = useRouter();
const { mutate: createHealthInsurance, isPending } = useCreateStudentHealthInsuranceMutation();
const form = ref<InstanceType<typeof HealthInsuranceForm> | null>(null);

const handleCreate = (payload: HealthInsurancePayload) => {
  createHealthInsurance(payload, {
    onSuccess: () => {
      router.push({ name: 'student.health-insurances' });
    },
    onError: (error) => form.value?.applyBackendErrors(error),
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

    <HealthInsuranceForm ref="form" :is-pending="isPending" @submit="handleCreate" />
  </div>
</template>
