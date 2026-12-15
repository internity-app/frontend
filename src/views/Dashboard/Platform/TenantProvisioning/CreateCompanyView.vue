<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { Building2 } from '@lucide/vue';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import CompanyProvisionForm from './_components/CompanyProvisionForm.vue';
import { useProvisionCompanyMutation } from '@/hooks/Platform/TenantProvisioning/tenantProvisioning.mutations';
import type { ProvisionCompanyPayload } from '@/types/Platform/TenantProvisioning/tenantProvisioning';

const router = useRouter();
const { t } = useI18n();
const { mutate: provisionCompany, isPending } = useProvisionCompanyMutation();

const handleSubmit = (payload: ProvisionCompanyPayload) => {
  provisionCompany(payload, {
    onSuccess: () => {
      router.push({ name: 'platform.companies' });
    },
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('platform.tenantProvisioning.createCompany.title')"
      :subtitle="t('platform.tenantProvisioning.createCompany.subtitle')"
      back-url="/dashboard/platform/companies"
      :icon="Building2"
    />

    <CompanyProvisionForm :is-pending="isPending" @submit="handleSubmit" />
  </div>
</template>
