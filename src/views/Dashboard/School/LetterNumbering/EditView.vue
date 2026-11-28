<script setup lang="ts">
import { computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import LetterNumberingForm from './_components/LetterNumberingForm.vue';
import { useLetterNumberingFormatDetailQuery } from '@/hooks/School/LetterNumbering/letterNumbering.queries';
import { useUpdateLetterNumberingFormatMutation } from '@/hooks/School/LetterNumbering/letterNumbering.mutations';
import { Hash, Loader2 } from '@lucide/vue';
import type { LetterNumberingFormatPayload } from '@/types/School/LetterNumbering/letterNumbering';

const { t } = useI18n();
const router = useRouter();
const route = useRoute();
const formatId = computed(() => Number(route.params.id));

const { data: detailData, isLoading } = useLetterNumberingFormatDetailQuery(formatId);
const { mutate: updateFormat, isPending } = useUpdateLetterNumberingFormatMutation();

const onSubmit = (payload: LetterNumberingFormatPayload) => {
  updateFormat({ id: formatId.value, payload }, {
    onSuccess: () => router.push({ name: 'school.letter-numbering-formats' })
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolLetterNumbering.form.editTitle')"
      :subtitle="t('schoolLetterNumbering.form.editSubtitle')"
      backUrl="/dashboard/school/letter-numbering-formats"
      :icon="Hash"
    />

    <div v-if="isLoading || !detailData?.data" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <LetterNumberingForm v-else :format="detailData.data" :is-pending="isPending" @submit="onSubmit" />
  </div>
</template>
