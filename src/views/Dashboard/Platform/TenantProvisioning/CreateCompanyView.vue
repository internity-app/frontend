<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import type { AxiosError } from 'axios';
import { Building2 } from 'lucide-vue-next';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import CompanyProvisionForm from './_components/CompanyProvisionForm.vue';
import { useProvisionCompanyMutation } from '@/hooks/Platform/TenantProvisioning/tenantProvisioning.mutations';
import type { ProvisionCompanyPayload } from '@/types/Platform/TenantProvisioning/tenantProvisioning';
import type { ApiErrorResponse } from '@/types/api';

const router = useRouter();
const { t } = useI18n();
const { mutate: provisionCompany, isPending } = useProvisionCompanyMutation();

const handleSubmit = (payload: ProvisionCompanyPayload, applyErrors: (errors: ApiErrorResponse['errors']) => void) => {
  provisionCompany(payload, {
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
      :title="t('platform.tenantProvisioning.createCompany.title')"
      :subtitle="t('platform.tenantProvisioning.createCompany.subtitle')"
      back-url="/dashboard"
      :icon="Building2"
    />

    <CompanyProvisionForm :is-pending="isPending" @submit="handleSubmit" />
  </div>
</template>
