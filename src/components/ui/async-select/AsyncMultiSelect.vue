<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { Badge } from '@/components/ui/badge';
import { BULK_MAX_ITEMS } from '@/composables/Common/useBulkSelection';
import { X } from '@lucide/vue';

export interface AsyncMultiSelectOption {
  value: number;
  label: string;
}

const props = defineProps<{
  options: AsyncMultiSelectOption[];
  loading?: boolean;
  disabled?: boolean;
  placeholder: string;
}>();

const picked = defineModel<AsyncMultiSelectOption[]>({ required: true });
const search = defineModel<string>('search', { default: '' });

const { t } = useI18n();

const limitReached = computed(() => picked.value.length >= BULK_MAX_ITEMS);
const availableOptions = computed(() => props.options.filter((option) => !picked.value.some((item) => item.value === option.value)));

const add = (value: string | number | null) => {
  const option = availableOptions.value.find((item) => item.value === value);
  if (option && !limitReached.value) picked.value = [...picked.value, option];
};

const remove = (value: number) => {
  picked.value = picked.value.filter((item) => item.value !== value);
};
</script>

<template>
  <div class="space-y-2">
    <AsyncSelect
      v-model:search="search"
      :model-value="null"
      :options="availableOptions"
      :loading="loading"
      :disabled="disabled || limitReached"
      :placeholder="placeholder"
      @update:model-value="add"
    />
    <div v-if="picked.length > 0" class="flex flex-wrap gap-2">
      <Badge v-for="item in picked" :key="item.value" variant="tealOutline" class="gap-2 py-1">
        {{ item.label }}
        <button type="button" :aria-label="t('common.actions.delete')" :disabled="disabled" @click="remove(item.value)">
          <X class="w-3 h-3" />
        </button>
      </Badge>
    </div>
    <p v-if="picked.length > 0" class="text-xs text-slate-500">
      {{ t('ui.bulk.selected', { count: picked.length }) }}
      <span v-if="limitReached">{{ t('ui.bulk.limitReached', { max: BULK_MAX_ITEMS }) }}</span>
    </p>
  </div>
</template>
