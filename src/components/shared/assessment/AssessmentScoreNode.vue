<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Lock } from '@lucide/vue';
import { componentScore, type ScoreMap } from '@/lib/domain/assessment';
import { formatScore, getScoreVariant } from '@/lib/display';
import { ASSESSOR_SIDE_VARIANTS, type AssessmentComponent } from '@/types/School/AssessmentTemplates/assessmentTemplate';

const props = defineProps<{
  component: AssessmentComponent;
  depth: number;
  indexLabel?: string;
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

const hasChildren = computed(() => props.component.children.length > 0);
const isRoot = computed(() => props.depth === 1);
const isEditable = computed(() => props.editableIds.has(props.component.id));

const displayScore = computed(() =>
  hasChildren.value
    ? componentScore(props.component, props.effective)
    : (props.stored[props.component.id] ?? null),
);

const sliderValue = computed(() => {
  const val = props.entered[props.component.id];
  if (val === null || val === undefined || Number.isNaN(val)) return 0;
  return Math.min(Math.max(val, 0), 100);
});

const scorePercent = computed(() => {
  const val = displayScore.value;
  if (val === null || val === undefined || Number.isNaN(val)) return 0;
  return Math.min(Math.max(val, 0), 100);
});

const handleInput = (componentId: number, value: string | number) => {
  emit('updateScore', componentId, value === '' ? undefined : Number(value));
};

const handleSlider = (componentId: number, event: Event) => {
  const target = event.target as HTMLInputElement;
  emit('updateScore', componentId, Number(target.value));
};
</script>

<template>
  <div
    class="rounded-2xl border border-slate-200 p-4 transition-colors"
    :class="isRoot ? 'bg-white shadow-xs space-y-3.5' : 'bg-slate-50/70 space-y-2.5'"
  >
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div class="min-w-0 flex-1 space-y-1">
        <div class="flex flex-wrap items-center gap-2">
          <span
            v-if="indexLabel"
            class="inline-flex size-6 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold"
            :class="isRoot ? 'bg-navy-internity text-white' : 'bg-white text-slate-500 border border-slate-200'"
          >
            {{ indexLabel }}
          </span>
          <span :class="isRoot ? 'text-sm font-bold text-navy-internity md:text-base' : 'text-sm font-semibold text-slate-800'">
            {{ component.name }}
          </span>
          <Badge v-if="isRoot" :variant="ASSESSOR_SIDE_VARIANTS[component.assessor]">
            {{ t(`assessment.assessor.${component.assessor}`) }}
          </Badge>
        </div>
      </div>

      <div class="flex shrink-0 items-center gap-2">
        <span class="rounded-full bg-teal-soft-internity px-2.5 py-0.5 text-xs font-bold text-teal-internity">
          {{ t('assessment.score.weight', { weight: component.weight }) }}
        </span>
        <Badge v-if="hasChildren" :variant="getScoreVariant(displayScore)" class="font-mono font-bold tabular-nums">
          {{ formatScore(displayScore) }}
        </Badge>
      </div>
    </div>

    <div v-if="hasChildren" class="space-y-2.5">
      <AssessmentScoreNode
        v-for="(child, childIdx) in component.children"
        :key="child.id"
        :component="child"
        :depth="depth + 1"
        :index-label="`${indexLabel}.${childIdx + 1}`"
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

    <div v-else class="space-y-1.5">
      <template v-if="isEditable">
        <div class="flex items-center gap-3">
          <input
            type="range"
            min="0"
            max="100"
            step="1"
            :value="sliderValue"
            :aria-label="component.name"
            class="h-2 flex-1 cursor-pointer appearance-none rounded-full bg-slate-200 accent-navy-internity"
            @input="handleSlider(component.id, $event)"
          />
          <Input
            type="number"
            min="0"
            max="100"
            step="0.01"
            class="w-20 shrink-0 text-center font-mono font-bold"
            placeholder="0"
            :model-value="entered[component.id] ?? ''"
            @update:model-value="(value) => handleInput(component.id, value)"
          />
        </div>
        <p v-if="showOriginal && stored[component.id] !== undefined" class="text-xs text-slate-500">
          {{ t('assessment.score.original', { score: formatScore(stored[component.id]) }) }}
        </p>
      </template>

      <div v-else class="space-y-1.5">
        <div class="flex items-center gap-3">
          <div class="h-2 flex-1 overflow-hidden rounded-full bg-slate-200/80">
            <div
              class="h-full rounded-full bg-teal-internity transition-all duration-300"
              :style="{ width: `${scorePercent}%` }"
            />
          </div>
          <Badge :variant="getScoreVariant(displayScore)" class="min-w-14 justify-center font-mono text-sm font-bold tabular-nums">
            {{ formatScore(displayScore) }}
          </Badge>
        </div>

        <div v-if="originals?.[component.id] !== undefined || hasEditableSides" class="flex flex-wrap items-center gap-2">
          <template v-if="originals?.[component.id] !== undefined">
            <Badge variant="warning">{{ t('assessment.score.corrected') }}</Badge>
            <span class="text-xs text-slate-500">
              {{ t('assessment.score.correctedFrom', { original: formatScore(originals[component.id]), corrected: formatScore(stored[component.id]) }) }}
            </span>
          </template>
          <span v-if="hasEditableSides" class="inline-flex items-center gap-1 text-xs text-slate-400">
            <Lock class="size-3" />
            {{ t('assessment.score.readOnly') }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>
