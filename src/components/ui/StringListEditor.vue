<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Plus, Trash2 } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const props = withDefaults(defineProps<{
  modelValue?: string[];
  placeholder?: string;
  addLabel?: string;
  maxLength?: number;
  minRows?: number;
}>(), {
  placeholder: undefined,
  addLabel: undefined,
  minRows: 1,
});

const { t } = useI18n();

const emit = defineEmits<{
  (e: 'update:modelValue', value: string[]): void;
}>();

const rows = computed<string[]>(() => {
  const current = props.modelValue ?? [];
  const padding = Math.max(0, props.minRows - current.length);
  return [...current, ...Array<string>(padding).fill('')];
});

const updateAt = (index: number, value: string | number) => {
  const next = [...rows.value];
  next[index] = String(value);
  emit('update:modelValue', next);
};

const addRow = () => emit('update:modelValue', [...rows.value, '']);

const removeAt = (index: number) => {
  emit('update:modelValue', rows.value.filter((_, i) => i !== index));
};
</script>

<template>
  <div class="space-y-2">
    <div v-for="(row, index) in rows" :key="index" class="flex items-center gap-2">
      <span class="flex items-center justify-center w-7 h-7 shrink-0 rounded-full bg-slate-100 text-xs font-bold text-slate-600">
        {{ index + 1 }}
      </span>
      <Input
        :model-value="row"
        :placeholder="placeholder || t('ui.stringList.placeholder')"
        :maxlength="maxLength"
        class="w-full"
        @update:model-value="(val) => updateAt(index, val)"
      />
      <Button
        type="button"
        variant="outline"
        size="icon"
        :title="t('ui.stringList.remove')"
        :disabled="rows.length <= minRows"
        @click="removeAt(index)"
      >
        <Trash2 class="w-4 h-4" />
      </Button>
    </div>

    <Button type="button" variant="outline" size="sm" @click="addRow">
      <Plus class="w-4 h-4" /> {{ addLabel || t('ui.stringList.add') }}
    </Button>
  </div>
</template>
