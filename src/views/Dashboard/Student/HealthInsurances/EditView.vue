<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import { DetailEmptyState } from '@/components/ui/detail';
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

const handleUpdate = (payload: HealthInsurancePayload) => {
  updateHealthInsurance({ id: insuranceId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'student.health-insurances' });
    },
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

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <HealthInsuranceForm
      v-else-if="detailData?.data"
      :key="detailData.data.id"
      :insurance="detailData.data"
      :is-pending="isPending"
      @submit="handleUpdate"
    />

    <DetailEmptyState
      v-else
      :icon="HeartPulse"
      :title="t('healthInsurance.edit.notFoundTitle')"
      :description="t('healthInsurance.edit.notFoundDescription')"
    />
  </div>
</template>
