<script setup lang="ts">
import { computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import MouForm from './_components/MouForm.vue';
import { useMouDetailQuery } from '@/hooks/School/Mous/mou.queries';
import { useSubmitMouMutation, useUpdateMouMutation } from '@/hooks/School/Mous/mou.mutations';
import { FileSignature, Loader2 } from '@lucide/vue';
import type { MouPayload, MouSaveIntent } from '@/types/School/Mous/mou';

const { t } = useI18n();
const router = useRouter();
const route = useRoute();
const mouId = computed(() => Number(route.params.id));

const { data: detailData, isLoading } = useMouDetailQuery(mouId);
const { mutate: updateMou, isPending: isUpdating } = useUpdateMouMutation();
const { mutate: submitMou, isPending: isSubmitting } = useSubmitMouMutation();
const isPending = computed(() => isUpdating.value || isSubmitting.value);

const goToDetail = () => router.push({ name: 'school.mous.detail', params: { id: mouId.value } });

const onSubmit = (payload: MouPayload, intent: MouSaveIntent) => {
  updateMou({ id: mouId.value, payload }, {
    onSuccess: () => {
      if (intent === 'draft') goToDetail();
      else submitMou(mouId.value, { onSettled: goToDetail });
    },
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

    <div v-if="isLoading || !detailData?.data" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <MouForm v-else :mou="detailData.data" :is-pending="isPending" @submit="onSubmit" />
  </div>
</template>
