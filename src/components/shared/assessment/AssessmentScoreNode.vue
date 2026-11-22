<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { componentScore, type ScoreMap } from '@/lib/domain/assessment';
import { getScoreVariant } from '@/lib/display';
import { ASSESSOR_SIDE_VARIANTS, type AssessmentComponent } from '@/types/School/AssessmentTemplates/assessmentTemplate';

defineProps<{
  component: AssessmentComponent;
  depth: number;
  editableIds: Set<number>;
  entered: ScoreMap;
  effective: ScoreMap;
  stored: ScoreMap;
  hasEditableSides: boolean;
  showOriginal?: boolean;
  originals?: ScoreMap;
}>();

const emit = defineEmits<{
  (e: 'updateScore', componentId: number, value: number | undefined): void;
}>();

const { t } = useI18n();

const formatScore = (value: number | null | undefined) => (value === null || value === undefined ? '-' : value.toFixed(2));
const handleInput = (componentId: number, value: string | number) => {
  emit('updateScore', componentId, value === '' ? undefined : Number(value));
};
</script>

<template>
  <div class="rounded-lg border border-slate-200 p-4 space-y-3" :class="depth === 1 ? 'bg-slate-50' : 'bg-white'">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col">
        <span :class="depth === 1 ? 'font-bold text-navy-internity' : 'font-medium text-slate-700'">{{ component.name }}</span>
        <span class="text-xs text-slate-500">{{ t('assessment.score.weight', { weight: component.weight }) }}</span>
      </div>
      <div class="flex items-center gap-2">
        <Badge v-if="depth === 1" :variant="ASSESSOR_SIDE_VARIANTS[component.assessor]">{{ t(`assessment.assessor.${component.assessor}`) }}</Badge>
        <Badge v-if="component.children.length > 0" variant="secondary">
          {{ t('assessment.score.componentScore', { score: formatScore(componentScore(component, effective)) }) }}
        </Badge>
      </div>
    </div>

    <div v-if="component.children.length > 0" class="space-y-3 border-l-2 border-slate-200 pl-4">
      <AssessmentScoreNode
        v-for="child in component.children"
        :key="child.id"
        :component="child"
        :depth="depth + 1"
        :editable-ids="editableIds"
        :entered="entered"
        :effective="effective"
        :stored="stored"
        :has-editable-sides="hasEditableSides"
        :show-original="showOriginal"
        :originals="originals"
        @update-score="(id, value) => emit('updateScore', id, value)"
      />
    </div>

    <div v-else class="space-y-1">
      <template v-if="editableIds.has(component.id)">
        <Input
          type="number"
          min="0"
          max="100"
          step="0.01"
          :placeholder="showOriginal ? t('assessment.score.correctionPlaceholder') : t('assessment.score.placeholder')"
          :model-value="entered[component.id] ?? ''"
          @update:model-value="(value) => handleInput(component.id, value)"
        />
        <p v-if="showOriginal && stored[component.id] !== undefined" class="text-xs text-slate-500">
          {{ t('assessment.score.original', { score: formatScore(stored[component.id]) }) }}
        </p>
      </template>
      <div v-else class="flex items-center gap-2">
        <Badge :variant="getScoreVariant(stored[component.id] ?? null)">{{ formatScore(stored[component.id]) }}</Badge>
        <template v-if="originals?.[component.id] !== undefined">
          <Badge variant="warning">{{ t('assessment.score.corrected') }}</Badge>
          <span class="text-xs text-slate-500">
            {{ t('assessment.score.correctedFrom', { original: formatScore(originals[component.id]), corrected: formatScore(stored[component.id]) }) }}
          </span>
        </template>
        <span v-if="hasEditableSides" class="text-xs text-slate-500">{{ t('assessment.score.readOnly') }}</span>
      </div>
    </div>
  </div>
</template>
