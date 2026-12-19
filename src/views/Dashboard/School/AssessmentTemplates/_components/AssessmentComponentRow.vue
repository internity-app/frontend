<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MAX_COMPONENT_DEPTH, sumWeights } from '@/lib/domain/assessment';
import { Plus, Trash2 } from '@lucide/vue';
import { ASSESSOR_SIDES, type AssessorMode, type AssessorSide } from '@/types/School/AssessmentTemplates/assessmentTemplate';
import ComponentColumnHeader from './ComponentColumnHeader.vue';
import WeightMeter from './WeightMeter.vue';

export interface AssessmentComponentDraft {
  id?: number;
  name: string;
  assessor?: AssessorSide;
  weight?: number;
  children: AssessmentComponentDraft[];
}

const props = defineProps<{
  component: AssessmentComponentDraft;
  depth: number;
  indexLabel?: string;
  mode: AssessorMode;
}>();

const emit = defineEmits<{ (e: 'remove'): void }>();

const { t } = useI18n();

const isRoot = computed(() => props.depth === 1);
const showAssessor = computed(() => isRoot.value && props.mode === 'all');
const childTotal = computed(() => sumWeights(props.component.children));
const hasChildren = computed(() => props.component.children.length > 0);
const canAddChild = computed(() => props.depth < MAX_COMPONENT_DEPTH);

const addChild = () => props.component.children.push({ name: '', weight: 0, children: [] });
const removeChild = (index: number) => props.component.children.splice(index, 1);
</script>

<template>
  <div
    class="space-y-3"
    :class="isRoot ? 'rounded-2xl border border-slate-200 bg-white p-4 shadow-xs' : 'rounded-xl border border-slate-200/80 bg-white p-3'"
  >
    <div class="grid grid-cols-12 items-start gap-2.5">
      <div class="col-span-12 space-y-1.5" :class="showAssessor ? 'md:col-span-5' : 'md:col-span-7'">
        <Label class="md:sr-only">{{ t(isRoot ? 'assessment.templates.form.componentName' : 'assessment.templates.form.subComponentName') }}</Label>
        <div class="flex items-center gap-2">
          <span
            v-if="indexLabel"
            class="flex size-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold"
            :class="isRoot ? 'bg-navy-internity text-white' : 'bg-slate-100 text-slate-600'"
          >
            {{ indexLabel }}
          </span>
          <Input
            v-model="component.name"
            :placeholder="t(isRoot ? 'assessment.templates.form.componentPlaceholder' : 'assessment.templates.form.subComponentPlaceholder')"
          />
        </div>
      </div>

      <div class="col-span-6 space-y-1.5" :class="showAssessor ? 'md:col-span-2' : 'md:col-span-3'">
        <Label class="md:sr-only">{{ t('assessment.templates.form.weight') }}</Label>
        <div class="relative">
          <Input
            type="number"
            min="0"
            max="100"
            step="0.01"
            class="pr-8 text-right font-mono font-semibold"
            :placeholder="t('assessment.templates.form.weight')"
            :model-value="component.weight"
            @update:model-value="(val) => (component.weight = val === '' ? undefined : Number(val))"
          />
          <span class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-semibold text-slate-400">%</span>
        </div>
      </div>

      <div v-if="showAssessor" class="col-span-6 space-y-1.5 md:col-span-3">
        <Label class="md:sr-only">{{ t('assessment.templates.form.assessor') }}</Label>
        <Select :model-value="component.assessor" @update:model-value="(val) => (component.assessor = val as AssessorSide)">
          <SelectTrigger class="w-full"><SelectValue :placeholder="t('assessment.templates.form.assessorPlaceholder')" /></SelectTrigger>
          <SelectContent>
            <SelectItem v-for="side in ASSESSOR_SIDES" :key="side" :value="side">{{ t(`assessment.assessor.${side}`) }}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div class="col-span-12 flex justify-end md:col-span-2 md:mt-0.5">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          :title="t(isRoot ? 'assessment.templates.form.removeComponent' : 'assessment.templates.form.removeSubComponent')"
          @click="emit('remove')"
        >
          <Trash2 class="size-4 text-destructive" />
        </Button>
      </div>
    </div>

    <div v-if="hasChildren" class="space-y-3 rounded-xl bg-slate-50/80 p-3 md:ml-4">
      <WeightMeter :total="childTotal" :label="t('assessment.templates.form.subTotalWeight')" compact />
      <ComponentColumnHeader :is-root="false" :show-assessor="false" />

      <AssessmentComponentRow
        v-for="(child, childIndex) in component.children"
        :key="child.id ?? childIndex"
        :component="child"
        :depth="depth + 1"
        :index-label="indexLabel ? `${indexLabel}.${childIndex + 1}` : undefined"
        :mode="mode"
        @remove="removeChild(childIndex)"
      />
    </div>

    <div v-if="canAddChild" class="pt-0.5">
      <Button type="button" variant="ghost" size="sm" class="h-8 text-xs font-semibold text-teal-internity hover:bg-teal-soft-internity/50" @click="addChild">
        <Plus class="size-3.5" /> {{ t('assessment.templates.form.addSubComponent') }}
      </Button>
    </div>
  </div>
</template>
