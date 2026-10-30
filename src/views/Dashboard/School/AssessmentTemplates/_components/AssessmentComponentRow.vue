<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useFieldArray, useFieldValue } from 'vee-validate';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { MAX_COMPONENT_DEPTH, sumWeights } from '@/lib/assessment';
import { Plus, Trash2 } from 'lucide-vue-next';
import { ASSESSOR_SIDES, type AssessorMode } from '@/types/School/AssessmentTemplates/assessmentTemplate';
import WeightMeter from './WeightMeter.vue';

const props = defineProps<{
  /** Lokasi simpul pada form, misalnya `components[0]` atau `components[0].children[1]`. */
  path: string;
  /** Tingkat simpul; komponen utama = 1. */
  depth: number;
  mode: AssessorMode;
}>();

const emit = defineEmits<{ (e: 'remove'): void }>();

const { t } = useI18n();

const childrenPath = () => `${props.path}.children`;
const { fields, push, remove } = useFieldArray(childrenPath);
const children = useFieldValue<Array<{ weight?: number }>>(childrenPath);

const isRoot = computed(() => props.depth === 1);
const showAssessor = computed(() => isRoot.value && props.mode === 'all');
const childTotal = computed(() => sumWeights(children.value ?? []));
const hasChildren = computed(() => fields.value.length > 0);
const canAddChild = computed(() => props.depth < MAX_COMPONENT_DEPTH);

const addChild = () => push({ name: '', weight: 0, children: [] });
const onWeightInput = (onInput: (value: number | undefined) => void, value: string | number) =>
  onInput(value === '' ? undefined : Number(value));
</script>

<template>
  <div class="space-y-3" :class="isRoot ? 'rounded-lg border border-slate-200 bg-slate-50 p-3' : ''">
    <div class="grid grid-cols-12 gap-2 items-start">
      <div class="col-span-12" :class="showAssessor ? 'md:col-span-5' : 'md:col-span-7'">
        <FormField v-slot="{ componentField }" :name="`${path}.name`">
          <FormItem>
            <FormLabel class="sr-only">{{ t(isRoot ? 'assessment.templates.form.componentName' : 'assessment.templates.form.subComponentName') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t(isRoot ? 'assessment.templates.form.componentPlaceholder' : 'assessment.templates.form.subComponentPlaceholder')" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <div class="col-span-6" :class="showAssessor ? 'md:col-span-2' : 'md:col-span-3'">
        <FormField v-slot="{ componentField }" :name="`${path}.weight`">
          <FormItem>
            <FormLabel class="sr-only">{{ t('assessment.templates.form.weight') }}</FormLabel>
            <FormControl>
              <div class="relative">
                <Input type="number" min="0" max="100" step="0.01" class="pr-8" :placeholder="t('assessment.templates.form.weight')" v-bind="componentField" @update:model-value="(value) => onWeightInput(componentField.onInput, value)" />
                <span class="pointer-events-none absolute inset-y-0 right-3 flex items-center text-sm text-slate-400">%</span>
              </div>
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <div v-if="showAssessor" class="col-span-6 md:col-span-3">
        <FormField v-slot="{ value, handleChange }" :name="`${path}.assessor`">
          <FormItem>
            <FormLabel class="sr-only">{{ t('assessment.templates.form.assessor') }}</FormLabel>
            <Select :model-value="value" @update:model-value="handleChange">
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue :placeholder="t('assessment.templates.form.assessorPlaceholder')" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="side in ASSESSOR_SIDES" :key="side" :value="side">{{ t(`assessment.assessor.${side}`) }}</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <div class="col-span-12 flex justify-end gap-1 md:col-span-2">
        <Button v-if="canAddChild" type="button" variant="ghost" size="icon" :title="t('assessment.templates.form.addSubComponent')" @click="addChild">
          <Plus class="w-4 h-4 text-teal-internity" />
        </Button>
        <Button type="button" variant="ghost" size="icon" :title="t(isRoot ? 'assessment.templates.form.removeComponent' : 'assessment.templates.form.removeSubComponent')" @click="emit('remove')">
          <Trash2 class="w-4 h-4 text-destructive" />
        </Button>
      </div>
    </div>

    <div v-if="hasChildren" class="ml-2 space-y-3 border-l-2 border-slate-300 pl-3">
      <WeightMeter :total="childTotal" :label="t('assessment.templates.form.subTotalWeight')" compact />

      <AssessmentComponentRow
        v-for="(field, childIndex) in fields"
        :key="field.key"
        :path="`${path}.children[${childIndex}]`"
        :depth="depth + 1"
        :mode="mode"
        @remove="remove(childIndex)"
      />

      <Button v-if="canAddChild" type="button" variant="ghost" size="sm" class="text-teal-internity" @click="addChild">
        <Plus class="w-4 h-4" /> {{ t('assessment.templates.form.addSubComponent') }}
      </Button>
    </div>
  </div>
</template>
