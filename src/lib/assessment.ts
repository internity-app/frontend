import type { AssessmentComponent, AssessorSide } from '@/types/School/AssessmentTemplates/assessmentTemplate';

export type ScoreMap = Record<number, number | null | undefined>;

/** Kedalaman maksimal pohon komponen (komponen utama = tingkat 1). */
export const MAX_COMPONENT_DEPTH = 8;

interface WeightNode {
  weight?: number;
  children?: WeightNode[];
}

export const isTotalHundred = (total: number): boolean => Math.abs(total - 100) < 0.005;

export const sumWeights = (nodes: WeightNode[]): number => nodes.reduce((sum, node) => sum + (Number(node.weight) || 0), 0);

/** Bobot saudara sekandung pada setiap tingkat harus berjumlah 100. Kelompok kosong dianggap sah. */
export const groupWeightsValid = (nodes: WeightNode[]): boolean =>
  nodes.length === 0 || (isTotalHundred(sumWeights(nodes)) && nodes.every((node) => groupWeightsValid(node.children ?? [])));

export const leafIdsOf = (component: AssessmentComponent): number[] =>
  component.children.length > 0 ? component.children.flatMap(leafIdsOf) : [component.id];

export const editableLeafIds = (components: AssessmentComponent[], sides: AssessorSide[]): number[] =>
  components.filter((component) => sides.includes(component.assessor)).flatMap(leafIdsOf);

/** Nilai komponen: daun = nilainya sendiri; induk = jumlah nilai anak dikali bobotnya. Null bila masih ada daun kosong. */
export const componentScore = (component: AssessmentComponent, scores: ScoreMap): number | null => {
  if (component.children.length === 0) return scores[component.id] ?? null;
  let sum = 0;
  for (const child of component.children) {
    const score = componentScore(child, scores);
    if (score === null) return null;
    sum += (score * child.weight) / 100;
  }
  return sum;
};

/** Nilai gabungan komponen utama pada satu sisi (atau semua sisi bila `side` kosong). Null bila belum lengkap. */
export const sideScore = (components: AssessmentComponent[], scores: ScoreMap, side?: AssessorSide): number | null => {
  const roots = side ? components.filter((component) => component.assessor === side) : components;
  let sum = 0;
  let weights = 0;
  for (const root of roots) {
    const score = componentScore(root, scores);
    if (score === null) return null;
    sum += score * root.weight;
    weights += root.weight;
  }
  return weights > 0 ? sum / weights : null;
};
