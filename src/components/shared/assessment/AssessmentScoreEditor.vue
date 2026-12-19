<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Award, Building2, School } from '@lucide/vue';
import AssessmentScoreNode from '@/components/shared/assessment/AssessmentScoreNode.vue';
import { editableLeafIds, sideScore, type ScoreMap } from '@/lib/domain/assessment';
import { formatScore } from '@/lib/display';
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

const editableIdList = computed(() =>
  editableLeafIds(props.components, props.editableSides).filter((id) => !props.lockedIds?.includes(id)),
);
const editableIds = computed(() => new Set(editableIdList.value));
const isEditMode = computed(() => props.editableSides.length > 0);

const filledEditableCount = computed(() =>
  editableIdList.value.filter((id) => {
    const val = props.entered[id];
    return val !== null && val !== undefined && !Number.isNaN(val);
  }).length,
);

const effective = computed<ScoreMap>(() => {
  const result: ScoreMap = { ...props.stored };
  for (const [id, value] of Object.entries(props.entered)) {
    if (value !== null && value !== undefined) result[Number(id)] = value;
  }
  return result;
});

const totalScore = computed(() => (props.summary ? props.summary.total : sideScore(props.components, effective.value)));

const sideScores = computed(() =>
  (['school', 'company'] as AssessorSide[])
    .filter((side) => props.components.some((component) => component.assessor === side))
    .map((side) => ({
      side,
      score: props.summary ? props.summary[side] : sideScore(props.components, effective.value, side),
    })),
);
</script>

<template>
  <div class="space-y-4">
    <div
      class="grid grid-cols-1 gap-3"
      :class="sideScores.length > 1 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'"
    >
      <div
        v-for="item in sideScores"
        :key="item.side"
        class="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
      >
        <div class="space-y-1">
          <p class="text-xs font-medium text-slate-500">{{ t(`assessment.score.side.${item.side}`) }}</p>
          <div class="flex items-baseline gap-1">
            <span class="font-mono text-2xl font-bold tabular-nums text-navy-internity">{{ formatScore(item.score) }}</span>
            <span class="text-xs font-medium text-slate-400">/ 100</span>
          </div>
        </div>
        <span
          class="flex size-10 shrink-0 items-center justify-center rounded-xl"
          :class="item.side === 'school' ? 'bg-navy-internity/10 text-navy-internity' : 'bg-teal-soft-internity text-teal-internity'"
        >
          <School v-if="item.side === 'school'" class="size-5" />
          <Building2 v-else class="size-5" />
        </span>
      </div>

      <div class="flex items-center justify-between rounded-2xl bg-teal-internity p-4 text-white shadow-sm">
        <div class="space-y-1">
          <p class="text-xs font-medium text-white/85">{{ t('assessment.score.total') }}</p>
          <div class="flex items-baseline gap-1">
            <span class="font-mono text-2xl font-bold tabular-nums">{{ formatScore(totalScore) }}</span>
            <span class="text-xs font-medium text-white/75">/ 100</span>
          </div>
        </div>
        <span class="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white">
          <Award class="size-5" />
        </span>
      </div>
    </div>

    <div
      v-if="isEditMode && editableIdList.length > 0"
      class="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-semibold text-navy-internity"
    >
      <span>{{ t('assessment.score.progress', { filled: filledEditableCount, total: editableIdList.length }) }}</span>
      <div class="h-2 w-32 overflow-hidden rounded-full bg-slate-200">
        <div
          class="h-full rounded-full bg-teal-internity transition-all duration-300"
          :style="{ width: `${Math.round((filledEditableCount / editableIdList.length) * 100)}%` }"
        />
      </div>
    </div>

    <div class="space-y-3">
      <AssessmentScoreNode
        v-for="(component, idx) in components"
        :key="component.id"
        :component="component"
        :depth="1"
        :index-label="String(idx + 1)"
        :editable-ids="editableIds"
        :entered="entered"
        :effective="effective"
        :stored="stored"
        :has-editable-sides="isEditMode"
        :show-original="showOriginal"
        :originals="originals"
        @update-score="(id, value) => emit('updateScore', id, value)"
      />
    </div>
  </div>
</template>
