<script setup lang="ts">
import { computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import GradeRuleForm from './_components/GradeRuleForm.vue';
import { useGradeRuleDetailQuery } from '@/hooks/School/GradeRules/gradeRule.queries';
import { useUpdateGradeRuleMutation } from '@/hooks/School/GradeRules/gradeRule.mutations';
import { FileSignature, Loader2 } from '@lucide/vue';
import type { GradeRulePayload } from '@/types/School/GradeRules/gradeRule';

const { t } = useI18n();
const router = useRouter();
const route = useRoute();
const ruleId = computed(() => Number(route.params.id));

const { data: detailData, isLoading } = useGradeRuleDetailQuery(ruleId);
const rule = computed(() => detailData.value?.data ?? null);
const { mutate: updateGradeRule, isPending } = useUpdateGradeRuleMutation();

const handleSubmit = (payload: GradeRulePayload) => {
  updateGradeRule({ id: ruleId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'school.grade-rules' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolAcademic.gradeRules.edit.title')"
      :subtitle="t('schoolAcademic.gradeRules.edit.subtitle')"
      backUrl="/dashboard/school/grade-rules"
      :icon="FileSignature"
    />

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <GradeRuleForm
      v-else-if="rule"
      :key="rule.id"
      :rule="rule"
      :is-pending="isPending"
      @submit="handleSubmit"
    />
  </div>
</template>
