<script setup lang="ts">
import { useI18n } from 'vue-i18n';

defineProps<{
  isRoot: boolean;
  showAssessor: boolean;
}>();

const { t } = useI18n();
</script>

<template>
  <div class="hidden grid-cols-12 gap-2 px-0.5 text-xs font-semibold text-slate-500 md:grid">
    <span :class="showAssessor ? 'col-span-5' : 'col-span-7'">{{ t(isRoot ? 'assessment.templates.form.componentName' : 'assessment.templates.form.subComponentName') }}</span>
    <span :class="showAssessor ? 'col-span-2' : 'col-span-3'">{{ t('assessment.templates.form.weight') }}</span>
    <span v-if="showAssessor" class="col-span-3">{{ t('assessment.templates.form.assessor') }}</span>
  </div>
</template>
