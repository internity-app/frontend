<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Badge } from '@/components/ui/badge';
import AssessmentScoreNode from '@/components/assessment/AssessmentScoreNode.vue';
import { editableLeafIds, sideScore, type ScoreMap } from '@/lib/assessment';
import { getScoreVariant } from '@/lib/display';
import type { AssessmentComponent, AssessorSide } from '@/types/School/AssessmentTemplates/assessmentTemplate';

const props = defineProps<{
  components: AssessmentComponent[];
  editableSides: AssessorSide[];
  /** Nilai yang sedang diisi pada formulir, berdasarkan id komponen. */
  entered: ScoreMap;
  /** Nilai yang sudah tersimpan: ditampilkan pada kolom baca saja, atau sebagai nilai asli saat koreksi. */
  stored: ScoreMap;
  showOriginal?: boolean;
  /** Nilai asli komponen yang sudah dikoreksi, berdasarkan id komponen. */
  originals?: ScoreMap;
}>();

const { t } = useI18n();

/** Urutan nilai yang bisa diisi harus sama dengan urutan larik `scores` pada formulir. */
const fieldIndex = computed(() => {
  const map = new Map<number, number>();
  editableLeafIds(props.components, props.editableSides).forEach((id, index) => map.set(id, index));
  return map;
});

const effective = computed<ScoreMap>(() => {
  const result: ScoreMap = { ...props.stored };
  for (const [id, value] of Object.entries(props.entered)) {
    if (value !== null && value !== undefined) result[Number(id)] = value;
  }
  return result;
});

const formatScore = (value: number | null | undefined) => (value === null || value === undefined ? '-' : value.toFixed(2));

const totalScore = computed(() => sideScore(props.components, effective.value));
const sideScores = computed(() => (['school', 'company'] as AssessorSide[])
  .filter((side) => props.components.some((component) => component.assessor === side))
  .map((side) => ({ side, score: sideScore(props.components, effective.value, side) })));
</script>

<template>
  <div class="space-y-4">
    <AssessmentScoreNode
      v-for="component in components"
      :key="component.id"
      :component="component"
      :depth="1"
      :field-index="fieldIndex"
      :effective="effective"
      :stored="stored"
      :has-editable-sides="editableSides.length > 0"
      :show-original="showOriginal"
      :originals="originals"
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
