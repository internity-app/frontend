<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import GradeRuleForm from './_components/GradeRuleForm.vue';
import { useCreateGradeRuleMutation } from '@/hooks/School/GradeRules/gradeRule.mutations';
import { FileSignature } from '@lucide/vue';
import type { GradeRulePayload } from '@/types/School/GradeRules/gradeRule';

const { t } = useI18n();
const router = useRouter();
const { mutate: createGradeRule, isPending } = useCreateGradeRuleMutation();

const handleSubmit = (payload: GradeRulePayload) => {
  createGradeRule(payload, {
    onSuccess: () => {
      router.push({ name: 'school.grade-rules' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolAcademic.gradeRules.create.title')"
      :subtitle="t('schoolAcademic.gradeRules.create.subtitle')"
      backUrl="/dashboard/school/grade-rules"
      :icon="FileSignature"
    />

    <GradeRuleForm :is-pending="isPending" @submit="handleSubmit" />
  </div>
</template>
