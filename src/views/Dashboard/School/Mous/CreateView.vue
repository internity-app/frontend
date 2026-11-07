<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import MouForm from './_components/MouForm.vue';
import { useCreateMouMutation, useSubmitMouMutation } from '@/hooks/School/Mous/mou.mutations';
import { FileSignature } from '@lucide/vue';
import type { MouPayload, MouSaveIntent } from '@/types/School/Mous/mou';

const { t } = useI18n();
const router = useRouter();
const { mutate: createMou, isPending: isCreating } = useCreateMouMutation();
const { mutate: submitMou, isPending: isSubmitting } = useSubmitMouMutation();
const isPending = computed(() => isCreating.value || isSubmitting.value);

const onSubmit = (payload: MouPayload, intent: MouSaveIntent) => {
  createMou(payload, {
    onSuccess: (res) => {
      if (intent === 'draft') {
        router.push({ name: 'school.mous' });
        return;
      }
      submitMou(res.data.id, {
        onSettled: () => router.push({ name: 'school.mous.detail', params: { id: res.data.id } }),
      });
    },
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolMous.form.createTitle')"
      :subtitle="t('schoolMous.form.createSubtitle')"
      backUrl="/dashboard/school/mous"
      :icon="FileSignature"
    />
    <MouForm :is-pending="isPending" @submit="onSubmit" />
  </div>
</template>
