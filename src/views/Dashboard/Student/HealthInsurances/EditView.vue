<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import HealthInsuranceForm from './_components/HealthInsuranceForm.vue';
import { useStudentHealthInsuranceDetailQuery } from '@/hooks/Student/HealthInsurances/healthInsurance.queries';
import { useUpdateStudentHealthInsuranceMutation } from '@/hooks/Student/HealthInsurances/healthInsurance.mutations';
import { HeartPulse, Loader2 } from '@lucide/vue';
import type { HealthInsurancePayload } from '@/types/Student/HealthInsurances/healthInsurance';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const insuranceId = computed(() => Number(route.params.id));

const { data: detailData, isLoading } = useStudentHealthInsuranceDetailQuery(insuranceId);
const { mutate: updateHealthInsurance, isPending } = useUpdateStudentHealthInsuranceMutation();
const form = ref<InstanceType<typeof HealthInsuranceForm> | null>(null);

const handleUpdate = (payload: HealthInsurancePayload) => {
  updateHealthInsurance({ id: insuranceId.value, payload }, {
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
      :title="t('healthInsurance.edit.title')"
      :subtitle="t('healthInsurance.edit.subtitle')"
      backUrl="/dashboard/student/health-insurances"
      :icon="HeartPulse"
    />

    <div v-if="isLoading || !detailData?.data" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <HealthInsuranceForm
      v-else
      ref="form"
      :key="detailData.data.id"
      :insurance="detailData.data"
      :is-pending="isPending"
      @submit="handleUpdate"
    />
  </div>
</template>
