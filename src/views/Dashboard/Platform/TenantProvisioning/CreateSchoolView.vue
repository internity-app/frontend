<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { School } from '@lucide/vue';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import SchoolProvisionForm from './_components/SchoolProvisionForm.vue';
import { useProvisionSchoolMutation } from '@/hooks/Platform/TenantProvisioning/tenantProvisioning.mutations';
import type { ProvisionSchoolPayload } from '@/types/Platform/TenantProvisioning/tenantProvisioning';

const router = useRouter();
const { t } = useI18n();
const { mutate: provisionSchool, isPending } = useProvisionSchoolMutation();

const handleSubmit = (payload: ProvisionSchoolPayload) => {
  provisionSchool(payload, {
    onSuccess: () => {
      router.push({ name: 'platform.schools' });
    },
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('platform.tenantProvisioning.createSchool.title')"
      :subtitle="t('platform.tenantProvisioning.createSchool.subtitle')"
      back-url="/dashboard/platform/schools"
      :icon="School"
    />

    <SchoolProvisionForm :is-pending="isPending" @submit="handleSubmit" />
  </div>
</template>
