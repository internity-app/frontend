<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import { DetailEmptyState } from '@/components/ui/detail';
import MouForm from './_components/MouForm.vue';
import { useMouDetailQuery } from '@/hooks/School/Mous/mou.queries';
import { MouPartialSubmitError, useUpdateAndSubmitMouMutation, useUpdateMouMutation } from '@/hooks/School/Mous/mou.mutations';
import { FileSignature, Loader2 } from '@lucide/vue';
import type { MouPayload, MouSubmitAction } from '@/types/School/Mous/mou';

const { t } = useI18n();
const router = useRouter();
const route = useRoute();
const mouId = computed(() => Number(route.params.id));

const { data: detailData, isLoading } = useMouDetailQuery(mouId);
const { mutate: updateMou, isPending: isUpdating } = useUpdateMouMutation();
const { mutate: updateAndSubmitMou, isPending: isUpdatingAndSubmitting } = useUpdateAndSubmitMouMutation();

const isPending = computed(() => isUpdating.value || isUpdatingAndSubmitting.value);

watch(() => detailData.value?.data?.status, (status) => {
  if (status && status !== 'draft' && status !== 'rejected') router.replace({ name: 'school.mous.detail', params: { id: mouId.value } });
}, { immediate: true });

const onSubmit = (payload: MouPayload, action: MouSubmitAction) => {
  if (action === 'submit') {
    updateAndSubmitMou({ id: mouId.value, payload }, {
      onSuccess: () => router.push({ name: 'school.mous.detail', params: { id: mouId.value } }),
      onError: (error) => {
        if (error instanceof MouPartialSubmitError) {
          router.replace({ name: 'school.mous.detail', params: { id: mouId.value } });
        }
      },
    });
    return;
  }

  updateMou({ id: mouId.value, payload }, {
    onSuccess: () => router.push({ name: 'school.mous.detail', params: { id: mouId.value } }),
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolMous.form.editTitle')"
      :subtitle="t('schoolMous.form.editSubtitle')"
      :backUrl="`/dashboard/school/mous/${mouId}`"
      :icon="FileSignature"
    />

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <MouForm v-else-if="detailData?.data" :mou="detailData.data" :is-pending="isPending" @submit="onSubmit" />

    <DetailEmptyState
      v-else
      :icon="FileSignature"
      :title="t('schoolMous.detail.notFoundTitle')"
      :description="t('schoolMous.detail.notFoundDescription')"
    />
  </div>
</template>
