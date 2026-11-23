<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { Badge } from '@/components/ui/badge';
import { X } from '@lucide/vue';
import type { PickedStudent } from '@/types/School/Placements/placement';

const props = defineProps<{
  options: Array<{ value: number; label: string; majorId?: number | null }>;
  excludeIds: number[];
  majorId?: number | null;
  loading?: boolean;
  placeholder: string;
}>();

const picked = defineModel<PickedStudent[]>({ required: true });
const search = defineModel<string>('search', { default: '' });

const { t } = useI18n();

const availableOptions = computed(() => props.options.filter((o) =>
  !props.excludeIds.includes(o.value) && (!props.majorId || o.majorId === props.majorId)
));

const selectedIds = computed(() => picked.value.map((s) => s.id));

const updateSelectedIds = (nextIds: Array<string | number>) => {
  const numericIds = nextIds.map((id) => Number(id));
  const nextPicked: PickedStudent[] = [];

  for (const id of numericIds) {
    const existing = picked.value.find((s) => s.id === id);
    if (existing) {
      nextPicked.push(existing);
      continue;
    }
    const option = availableOptions.value.find((o) => o.value === id);
    if (option) {
      nextPicked.push({ id: option.value, label: option.label, majorId: option.majorId ?? null });
    }
  }

  picked.value = nextPicked;
};

const remove = (id: number) => {
  picked.value = picked.value.filter((s) => s.id !== id);
};
</script>

<template>
  <div class="space-y-2">
    <AsyncSelect
      v-model:search="search"
      :selected-values="selectedIds"
      :options="availableOptions"
      :loading="loading"
      :placeholder="placeholder"
      multiple
      clearable
      @update:selected-values="updateSelectedIds"
    />
    <div v-if="picked.length > 0" class="flex flex-wrap gap-2">
      <Badge v-for="student in picked" :key="student.id" variant="tealOutline" class="gap-2 py-1">
        {{ student.label }}
        <button type="button" :aria-label="t('common.actions.delete')" @click="remove(student.id)">
          <X class="w-3 h-3" />
        </button>
      </Badge>
    </div>
    <p class="text-xs text-slate-500">{{ t('schoolPlacement.bulk.studentsSelected', { count: picked.length }) }}</p>
  </div>
</template>
