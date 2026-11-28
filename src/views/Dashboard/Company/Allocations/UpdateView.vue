<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import { DetailEmptyState } from '@/components/ui/detail';
import AllocationForm from './_components/AllocationForm.vue';
import AdditionalLocationsSection from './_components/AdditionalLocationsSection.vue';
import { useAllocationDetailQuery } from '@/hooks/Company/Allocations/allocation.queries';
import { useUpdateAllocationMutation } from '@/hooks/Company/Allocations/allocation.mutations';
import { UserCheck, Loader2 } from '@lucide/vue';
import type { AllocationPayload } from '@/types/Company/Allocations/allocation';

const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const allocationId = computed(() => Number(route.params.id));

const { data: detailData, isLoading } = useAllocationDetailQuery(allocationId);
const { mutate: updateAllocation, isPending } = useUpdateAllocationMutation();

const handleSubmit = (payload: AllocationPayload) => {
  updateAllocation({ id: allocationId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'company.allocations' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('companyOps.allocations.update.title')"
      :subtitle="t('companyOps.allocations.update.subtitle')"
      backUrl="/dashboard/company/allocations"
      :icon="UserCheck"
    />

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <template v-else-if="detailData?.data">
      <AllocationForm
        :key="detailData.data.id"
        :allocation="detailData.data"
        :is-pending="isPending"
        @submit="handleSubmit"
      />
      <AdditionalLocationsSection
        :placement-id="detailData.data.id"
        :primary-branch-id="detailData.data.company_branch?.id ?? null"
        :status="detailData.data.status"
      />
    </template>

    <DetailEmptyState
      v-else
      :icon="UserCheck"
      :title="t('companyOps.allocations.update.notFoundTitle')"
      :description="t('companyOps.allocations.update.notFoundDescription')"
    />
  </div>
</template>
