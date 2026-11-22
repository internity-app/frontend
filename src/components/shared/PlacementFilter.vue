<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { ActivePlacementOption } from '@/hooks/Student/Placements/ownPlacement.queries';

const { t } = useI18n();

defineProps<{
  options: ActivePlacementOption[];
  placementId?: number;
}>();

const emit = defineEmits<{
  (e: 'update:placementId', value: number | undefined): void;
}>();

const onChange = (val: unknown) => {
  emit('update:placementId', val === 'all' ? undefined : Number(val));
};
</script>

<template>
  <div class="w-full">
    <Select :model-value="placementId ? String(placementId) : 'all'" @update:model-value="onChange">
      <SelectTrigger class="w-full"><SelectValue :placeholder="t('ui.filters.placement')" /></SelectTrigger>
      <SelectContent class="w-(--reka-select-trigger-width)">
        <SelectItem value="all">{{ t('ui.filters.allPlacements') }}</SelectItem>
        <SelectItem v-for="option in options" :key="option.placementId" :value="String(option.placementId)">{{ option.label }}</SelectItem>
      </SelectContent>
    </Select>
  </div>
</template>
