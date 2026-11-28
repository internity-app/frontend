<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import { DetailEmptyState } from '@/components/ui/detail';
import SupervisorForm from './_components/SupervisorForm.vue';
import type { SupervisorFormPayload } from '@/types/Company/Supervisors/supervisor';
import { useSupervisorDetailQuery } from '@/hooks/Company/Supervisors/supervisor.queries';
import { useUpdateSupervisorMutation } from '@/hooks/Company/Supervisors/supervisor.mutations';
import { UserCog, Loader2 } from '@lucide/vue';

const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const supervisorId = computed(() => Number(route.params.id));

const { data: detailData, isLoading } = useSupervisorDetailQuery(supervisorId);
const { mutate: updateSupervisor, isPending } = useUpdateSupervisorMutation();

const handleSubmit = (payload: SupervisorFormPayload) => {
  updateSupervisor({ id: supervisorId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'company.supervisors' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('companyAdmin.supervisors.edit.title')"
      :subtitle="t('companyAdmin.supervisors.edit.subtitle')"
      backUrl="/dashboard/company/supervisors"
      :icon="UserCog"
    />

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <SupervisorForm
      v-else-if="detailData?.data"
      :key="detailData.data.id"
      :supervisor="detailData.data"
      :is-pending="isPending"
      @submit="handleSubmit"
    />

    <DetailEmptyState
      v-else
      :icon="UserCog"
      :title="t('companyAdmin.supervisors.edit.notFoundTitle')"
      :description="t('companyAdmin.supervisors.edit.notFoundDescription')"
    />
  </div>
</template>
