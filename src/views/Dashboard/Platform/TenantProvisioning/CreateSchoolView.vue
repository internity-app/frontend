<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import type { AxiosError } from 'axios';
import { School } from 'lucide-vue-next';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import SchoolProvisionForm from './_components/SchoolProvisionForm.vue';
import { useProvisionSchoolMutation } from '@/hooks/Platform/TenantProvisioning/tenantProvisioning.mutations';
import type { ProvisionSchoolPayload } from '@/types/Platform/TenantProvisioning/tenantProvisioning';
import type { ApiErrorResponse } from '@/types/api';

const router = useRouter();
const { t } = useI18n();
const { mutate: provisionSchool, isPending } = useProvisionSchoolMutation();

const handleSubmit = (payload: ProvisionSchoolPayload, applyErrors: (errors: ApiErrorResponse['errors']) => void) => {
  provisionSchool(payload, {
    onSuccess: () => {
      router.push({ name: 'dashboard' });
    },
    onError: (error: AxiosError<ApiErrorResponse>) => {
      if (error.response?.status === 422) applyErrors(error.response.data.errors);
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('platform.tenantProvisioning.createSchool.title')"
      :subtitle="t('platform.tenantProvisioning.createSchool.subtitle')"
      back-url="/dashboard"
      :icon="School"
    />

    <SchoolProvisionForm :is-pending="isPending" @submit="handleSubmit" />
  </div>
</template>
