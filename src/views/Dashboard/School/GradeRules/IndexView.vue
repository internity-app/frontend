<script setup lang="ts">
import { h, ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useDebounce } from '@vueuse/core';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useGradeRulesQuery } from '@/hooks/School/GradeRules/gradeRule.queries';
import { useDeleteGradeRuleMutation } from '@/hooks/School/GradeRules/gradeRule.mutations';
import { FileSignature, Plus, Edit, Trash2 } from 'lucide-vue-next';
import { confirmDialog } from '@/lib/confirm';
import type { ColumnDef } from '@tanstack/vue-table';
import type { GradeRule } from '@/types/School/GradeRules/gradeRule';

const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('grade-rules:create'));
const canUpdate = computed(() => authStore.hasPermission('grade-rules:update'));
const canDelete = computed(() => authStore.hasPermission('grade-rules:delete'));
const search = ref('');
const debouncedSearch = useDebounce(search, 400);

// Backend mengembalikan seluruh aturan tanpa paginasi → tanpa paginasi, cari di klien
const { data, isLoading } = useGradeRulesQuery();
const { mutate: deleteGradeRule, isPending: isDeleting } = useDeleteGradeRuleMutation();

const filteredRules = computed(() => {
  const rules = data.value?.data ?? [];
  const q = debouncedSearch.value.trim().toLowerCase();
  if (!q) return rules;
  return rules.filter((r) => r.predicate.toLowerCase().includes(q) || (r.description ?? '').toLowerCase().includes(q));
});

const hasActiveFilters = computed(() => search.value.trim() !== '');

const handleResetFilters = () => {
  search.value = '';
};

const handleEdit = (id: number) => {
  router.push({ name: 'school.grade-rules.edit', params: { id } });
};

const handleDelete = async (id: number) => {
  const confirmed = await confirmDialog({
    title: 'Hapus Aturan Nilai',
    message: 'Apakah Anda yakin ingin menghapus aturan nilai ini?'
  });
  if (confirmed) {
    deleteGradeRule(id);
  }
};

const columns: ColumnDef<GradeRule>[] = [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, 'No'),
    cell: ({ row }) => {
      const index = row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    accessorKey: 'predicate',
    header: 'Predikat',
    cell: ({ row }) => h('span', { class: 'font-bold text-navy-internity' }, row.original.predicate)
  },
  {
    id: 'score_range',
    header: 'Rentang Skor',
    cell: ({ row }) => h(Badge, { variant: 'outline' }, () => `${row.original.min_score} - ${row.original.max_score}`)
  },
  {
    accessorKey: 'description',
    header: 'Keterangan',
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-500' }, row.original.description || '-')
  },
  {
    id: 'actions',
    header: 'Aksi',
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: 'Edit',
          onClick: () => handleEdit(row.original.id)
        }, () => h(Edit, { class: 'w-4 h-4 text-teal-600' })),
        canDelete.value && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: 'Hapus',
          disabled: isDeleting.value,
          onClick: () => handleDelete(row.original.id)
        }, () => h(Trash2, { class: 'w-4 h-4' }))
      ]);
    }
  }
];
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      title="Aturan Nilai"
      subtitle="Kelola konversi rentang skor ke predikat nilai huruf."
      :icon="FileSignature"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'school.grade-rules.create' })">
          <Plus class="w-4 h-4 " /> Tambah Aturan
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          v-model="search"
          placeholder="Cari predikat atau keterangan..."
          class="w-full"
        />
      </div>
    </FilterContainer>

    <BaseTable
      :columns="columns"
      :data="filteredRules"
      :is-loading="isLoading"
    />
  </div>
</template>
