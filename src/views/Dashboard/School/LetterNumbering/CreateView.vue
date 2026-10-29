<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import LetterNumberingForm from './_components/LetterNumberingForm.vue';
import { useCreateLetterNumberingFormatMutation } from '@/hooks/School/LetterNumbering/letterNumbering.mutations';
import { Hash } from 'lucide-vue-next';
import type { LetterNumberingFormatPayload } from '@/types/School/LetterNumbering/letterNumbering';

const { t } = useI18n();
const router = useRouter();
const { mutate: createFormat, isPending } = useCreateLetterNumberingFormatMutation();

const onSubmit = (payload: LetterNumberingFormatPayload) => {
  createFormat(payload, {
    onSuccess: () => router.push({ name: 'school.letter-numbering-formats' })
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolLetterNumbering.form.createTitle')"
      :subtitle="t('schoolLetterNumbering.form.createSubtitle')"
      backUrl="/dashboard/school/letter-numbering-formats"
      :icon="Hash"
    />
    <LetterNumberingForm :is-pending="isPending" @submit="onSubmit" />
  </div>
</template>
