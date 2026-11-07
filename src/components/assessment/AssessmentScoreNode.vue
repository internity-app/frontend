<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form';
import { componentScore, type ScoreMap } from '@/lib/assessment';
import { getScoreVariant } from '@/lib/display';
import { ASSESSOR_SIDE_VARIANTS, type AssessmentComponent } from '@/types/School/AssessmentTemplates/assessmentTemplate';

defineProps<{
  component: AssessmentComponent;
  /** Tingkat simpul; komponen utama = 1. */
  depth: number;
  /** Posisi input pada larik `scores` formulir, berdasarkan id daun yang bisa diisi. */
  fieldIndex: Map<number, number>;
  effective: ScoreMap;
  stored: ScoreMap;
  hasEditableSides: boolean;
  showOriginal?: boolean;
  originals?: ScoreMap;
}>();

const { t } = useI18n();

const formatScore = (value: number | null | undefined) => (value === null || value === undefined ? '-' : value.toFixed(2));
const onInput = (onChange: (value: number | undefined) => void, value: string | number) =>
  onChange(value === '' ? undefined : Number(value));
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
        :field-index="fieldIndex"
        :effective="effective"
        :stored="stored"
        :has-editable-sides="hasEditableSides"
        :show-original="showOriginal"
        :originals="originals"
      />
    </div>

    <div v-else class="space-y-1">
      <template v-if="fieldIndex.has(component.id)">
        <FormField v-slot="{ componentField }" :name="`scores[${fieldIndex.get(component.id)}].score`">
          <FormItem>
            <FormControl>
              <Input
                type="number"
                min="0"
                max="100"
                step="0.01"
                :placeholder="showOriginal ? t('assessment.score.correctionPlaceholder') : t('assessment.score.placeholder')"
                v-bind="componentField"
                @update:model-value="(value) => onInput(componentField.onInput, value)"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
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
