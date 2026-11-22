<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import SupervisorForm from './_components/SupervisorForm.vue';
import { useCreateSupervisorMutation } from '@/hooks/Company/Supervisors/supervisor.mutations';
import { UserPlus } from '@lucide/vue';
import type { SupervisorFormPayload, SupervisorPayload } from '@/types/Company/Supervisors/supervisor';

const router = useRouter();
const { t } = useI18n();
const { mutate: createSupervisor, isPending } = useCreateSupervisorMutation();

const handleSubmit = (payload: SupervisorFormPayload) => {
  const { full_name, username, email, password, company_branch_ids } = payload;
  if (!full_name || !username || !email || !password || !company_branch_ids) return;

  const body: SupervisorPayload = { ...payload, full_name, username, email, password, company_branch_ids };
  createSupervisor(body, {
    onSuccess: () => {
      router.push({ name: 'company.supervisors' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('companyAdmin.supervisors.create.title')"
      :subtitle="t('companyAdmin.supervisors.create.subtitle')"
      backUrl="/dashboard/company/supervisors"
      :icon="UserPlus"
    />

    <SupervisorForm :is-pending="isPending" @submit="handleSubmit" />
  </div>
</template>
