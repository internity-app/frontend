import { computed, ref } from 'vue';

export const BULK_MAX_ITEMS = 100;

export const useBulkSelection = () => {
  const selectedIds = ref<number[]>([]);
  const limitReached = computed(() => selectedIds.value.length >= BULK_MAX_ITEMS);

  const isSelected = (id: number) => selectedIds.value.includes(id);

  const canSelect = (id: number) => isSelected(id) || !limitReached.value;

  const toggle = (id: number) => {
    if (isSelected(id)) {
      selectedIds.value = selectedIds.value.filter((item) => item !== id);
    } else if (!limitReached.value) {
      selectedIds.value = [...selectedIds.value, id];
    }
  };

  const toggleMany = (ids: number[]) => {
    if (ids.length > 0 && ids.every(isSelected)) {
      selectedIds.value = selectedIds.value.filter((id) => !ids.includes(id));
      return;
    }
    selectedIds.value = Array.from(new Set([...selectedIds.value, ...ids])).slice(0, BULK_MAX_ITEMS);
  };

  const clear = () => {
    selectedIds.value = [];
  };

  return { selectedIds, limitReached, isSelected, canSelect, toggle, toggleMany, toggleAll: toggleMany, clear };
};
