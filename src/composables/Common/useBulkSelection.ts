import { computed, h, ref } from 'vue';
import type { ColumnDef } from '@tanstack/vue-table';

/** Batas jumlah ID per permintaan bulk di backend (`config/bulk.php`); lebih dari ini dibalas 422. */
export const BULK_MAX_ITEMS = 100;

export const useBulkSelection = () => {
  const selectedIds = ref<number[]>([]);
  const limitReached = computed(() => selectedIds.value.length >= BULK_MAX_ITEMS);

  const isSelected = (id: number) => selectedIds.value.includes(id);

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

  return { selectedIds, limitReached, isSelected, toggle, toggleMany, clear };
};

export type BulkSelection = ReturnType<typeof useBulkSelection>;

interface BulkSelectColumnOptions<T extends { id: number | null }> {
  selection: BulkSelection;
  rows: () => T[];
  title: string;
  isSelectable?: (row: T) => boolean;
  isDisabled?: () => boolean;
  getId?: (row: T) => number | null;
}

export const bulkSelectColumn = <T extends { id: number | null }>({
  selection,
  rows,
  title,
  isSelectable = () => true,
  isDisabled = () => false,
  getId = (row) => row.id,
}: BulkSelectColumnOptions<T>): ColumnDef<T> => ({
  id: 'select',
  header: () => {
    const ids = rows()
      .filter(isSelectable)
      .map(getId)
      .filter((id): id is number => id !== null);
    const allSelected = ids.length > 0 && ids.every(selection.isSelected);
    return h('input', {
      type: 'checkbox',
      class: 'size-4 accent-teal-600 cursor-pointer',
      title,
      checked: allSelected,
      indeterminate: !allSelected && ids.some(selection.isSelected),
      disabled: ids.length === 0 || isDisabled(),
      onChange: () => selection.toggleMany(ids),
    });
  },
  cell: ({ row }) => {
    const id = getId(row.original);
    const selected = id !== null && selection.isSelected(id);
    return h('input', {
      type: 'checkbox',
      class: 'size-4 accent-teal-600 cursor-pointer',
      checked: selected,
      disabled: id === null || !isSelectable(row.original) || isDisabled() || (!selected && selection.limitReached.value),
      onChange: () => {
        if (id !== null) selection.toggle(id);
      },
    });
  },
});
