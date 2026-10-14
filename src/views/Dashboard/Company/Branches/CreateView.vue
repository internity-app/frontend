<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import BranchForm from './_components/BranchForm.vue';
import type { BranchFormPayload } from '@/types/Company/Branches/branch';
import { useCreateBranchMutation } from '@/hooks/Company/Branches/branch.mutations';
import { Store } from 'lucide-vue-next';

const router = useRouter();
const { t } = useI18n();
const { mutate: createBranch, isPending } = useCreateBranchMutation();

const handleSubmit = (payload: BranchFormPayload) => {
  if (!payload.company_id) return;

  createBranch({ ...payload, company_id: payload.company_id }, {
    onSuccess: () => {
      router.push({ name: 'company.branches' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('companyOps.branches.create.title')"
      :subtitle="t('companyOps.branches.create.subtitle')"
      backUrl="/dashboard/company/branches"
      :icon="Store"
    />

    <BranchForm :is-pending="isPending" @submit="handleSubmit" />
  </div>
</template>
