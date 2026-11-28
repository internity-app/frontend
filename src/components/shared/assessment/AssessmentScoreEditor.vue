<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Badge } from '@/components/ui/badge';
import AssessmentScoreNode from '@/components/shared/assessment/AssessmentScoreNode.vue';
import { editableLeafIds, sideScore, type ScoreMap } from '@/lib/domain/assessment';
import { formatScore, getScoreVariant } from '@/lib/display';
import type { AssessmentComponent, AssessorSide } from '@/types/School/AssessmentTemplates/assessmentTemplate';

const props = defineProps<{
  components: AssessmentComponent[];
  editableSides: AssessorSide[];
  entered: ScoreMap;
  stored: ScoreMap;
  showOriginal?: boolean;
  originals?: ScoreMap;
  lockedIds?: number[];
  summary?: { school: number | null; company: number | null; total: number | null };
}>();

const emit = defineEmits<{
  (e: 'updateScore', componentId: number, value: number | undefined): void;
}>();

const { t } = useI18n();

const editableIds = computed(() => new Set(
  editableLeafIds(props.components, props.editableSides).filter((id) => !props.lockedIds?.includes(id))
));

const effective = computed<ScoreMap>(() => {
  const result: ScoreMap = { ...props.stored };
  for (const [id, value] of Object.entries(props.entered)) {
    if (value !== null && value !== undefined) result[Number(id)] = value;
  }
  return result;
});

const totalScore = computed(() => (props.summary ? props.summary.total : sideScore(props.components, effective.value)));
const sideScores = computed(() => (['school', 'company'] as AssessorSide[])
  .filter((side) => props.components.some((component) => component.assessor === side))
  .map((side) => ({ side, score: props.summary ? props.summary[side] : sideScore(props.components, effective.value, side) })));
</script>

<template>
  <div class="space-y-4">
    <AssessmentScoreNode
      v-for="component in components"
      :key="component.id"
      :component="component"
      :depth="1"
      :editable-ids="editableIds"
      :entered="entered"
      :effective="effective"
      :stored="stored"
      :has-editable-sides="editableSides.length > 0"
      :show-original="showOriginal"
      :originals="originals"
      @update-score="(id, value) => emit('updateScore', id, value)"
    />

    <div class="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 px-4 py-3">
      <div class="flex flex-wrap items-center gap-4 text-sm text-slate-600">
        <span v-for="item in sideScores" :key="item.side">
          {{ t(`assessment.score.side.${item.side}`) }}
          <span class="font-bold text-navy-internity">{{ formatScore(item.score) }}</span>
        </span>
      </div>
      <div class="flex items-center gap-2">
        <span class="text-sm text-slate-500">{{ t('assessment.score.total') }}</span>
        <Badge :variant="getScoreVariant(totalScore)">{{ formatScore(totalScore) }}</Badge>
      </div>
    </div>
  </div>
</template>
