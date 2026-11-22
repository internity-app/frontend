<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import MouForm from './_components/MouForm.vue';
import { useCreateMouMutation } from '@/hooks/School/Mous/mou.mutations';
import { FileSignature } from '@lucide/vue';
import type { MouPayload } from '@/types/School/Mous/mou';

const { t } = useI18n();
const router = useRouter();
const { mutate: createMou, isPending } = useCreateMouMutation();

const onSubmit = (payload: MouPayload) => {
  createMou(payload, {
    onSuccess: (res) => router.push({ name: 'school.mous.detail', params: { id: res.data.id } }),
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
