<script setup lang="ts">
import { useRouter } from 'vue-router';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import SupervisorForm, { type SupervisorFormPayload } from './_components/SupervisorForm.vue';
import { useCreateSupervisorMutation } from '@/hooks/Company/Supervisors/supervisor.mutations';
import { UserPlus } from 'lucide-vue-next';
import type { SupervisorPayload } from '@/types/Company/Supervisors/supervisor';

const router = useRouter();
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
      title="Tambah Staf Perusahaan"
      subtitle="Buat akun pembimbing industri dan tentukan cabang yang dibimbingnya."
      backUrl="/dashboard/company/supervisors"
      :icon="UserPlus"
    />

    <SupervisorForm :is-pending="isPending" @submit="handleSubmit" />
  </div>
</template>
