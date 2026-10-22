<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Plus, Trash2 } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const MIN_OPTIONS = 2;

/**
 * Atribut dari vee-validate (onInput/onChange/onBlur) tidak boleh jatuh ke elemen akar:
 * event input native dari kolom teks akan menggelembung ke sana dan menimpa array opsi dengan string.
 */
defineOptions({ inheritAttrs: false });

const { t } = useI18n();

const props = defineProps<{
  modelValue?: string[];
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: string[]): void;
}>();

const rows = computed<string[]>(() => {
  const current = props.modelValue ?? [];
  const padding = Math.max(0, MIN_OPTIONS - current.length);
  return [...current, ...Array<string>(padding).fill('')];
});

const letter = (index: number) => String.fromCharCode(65 + (index % 26));

const updateAt = (index: number, value: string | number) => {
  const next = [...rows.value];
  next[index] = String(value);
  emit('update:modelValue', next);
};

const addOption = () => emit('update:modelValue', [...rows.value, '']);

const removeAt = (index: number) => {
  emit('update:modelValue', rows.value.filter((_, i) => i !== index));
};
</script>

<template>
  <div class="space-y-2">
    <div v-for="(option, index) in rows" :key="index" class="flex items-center gap-2">
      <span class="flex items-center justify-center w-8 h-8 shrink-0 rounded-full border border-slate-300 bg-slate-50 text-xs font-bold text-slate-600">
        {{ letter(index) }}
      </span>
      <Input
        :model-value="option"
        :placeholder="t('ui.question.optionPlaceholder', { letter: letter(index) })"
        class="w-full"
        @update:model-value="(val) => updateAt(index, val)"
      />
      <Button
        type="button"
        variant="outline"
        size="icon"
        :title="t('ui.question.removeOption')"
        :disabled="rows.length <= MIN_OPTIONS"
        @click="removeAt(index)"
      >
        <Trash2 class="w-4 h-4" />
      </Button>
    </div>

    <Button type="button" variant="outline" size="sm" @click="addOption">
      <Plus class="w-4 h-4" /> {{ t('ui.question.addOption') }}
    </Button>
  </div>
</template>
