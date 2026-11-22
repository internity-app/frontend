<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import BranchForm from './_components/BranchForm.vue';
import type { BranchFormPayload } from '@/types/Company/Branches/branch';
import { useBranchDetailQuery } from '@/hooks/Company/Branches/branch.queries';
import { useUpdateBranchMutation } from '@/hooks/Company/Branches/branch.mutations';
import { Store, Loader2 } from '@lucide/vue';

const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const branchId = computed(() => Number(route.params.id));

const { data: detailData, isLoading } = useBranchDetailQuery(branchId);
const { mutate: updateBranch, isPending } = useUpdateBranchMutation();

const handleSubmit = (payload: BranchFormPayload) => {
  updateBranch({ id: branchId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'company.branches' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('companyOps.branches.edit.title')"
      :subtitle="t('companyOps.branches.edit.subtitle')"
      backUrl="/dashboard/company/branches"
      :icon="Store"
    />

    <div v-if="isLoading || !detailData?.data" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <BranchForm
      v-else
      :key="detailData.data.id"
      :branch="detailData.data"
      :is-pending="isPending"
      @submit="handleSubmit"
    />
  </div>
</template>
