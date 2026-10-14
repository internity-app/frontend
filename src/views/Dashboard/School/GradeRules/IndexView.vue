<script setup lang="ts">
import { h, ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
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

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('grade-rules:create'));
const canUpdate = computed(() => authStore.hasPermission('grade-rules:update'));
const canDelete = computed(() => authStore.hasPermission('grade-rules:delete'));
const search = ref('');
const debouncedSearch = useDebounce(search, 400);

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
    title: t('schoolAcademic.gradeRules.index.confirmTitle'),
    message: t('schoolAcademic.gradeRules.index.confirmDelete')
  });
  if (confirmed) {
    deleteGradeRule(id);
  }
};

const columns = computed<ColumnDef<GradeRule>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolAcademic.gradeRules.index.columns.no')),
    cell: ({ row }) => {
      const index = row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    accessorKey: 'predicate',
    header: t('schoolAcademic.gradeRules.index.columns.predicate'),
    cell: ({ row }) => h('span', { class: 'font-bold text-navy-internity' }, row.original.predicate)
  },
  {
    id: 'score_range',
    header: t('schoolAcademic.gradeRules.index.columns.scoreRange'),
    cell: ({ row }) => h(Badge, { variant: 'outline' }, () => `${row.original.min_score} - ${row.original.max_score}`)
  },
  {
    accessorKey: 'description',
    header: t('schoolAcademic.gradeRules.index.columns.description'),
    cell: ({ row }) => h('span', { class: 'text-sm text-slate-500' }, row.original.description || '-')
  },
  {
    id: 'actions',
    header: t('schoolAcademic.gradeRules.index.columns.actions'),
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('common.actions.edit'),
          onClick: () => handleEdit(row.original.id)
        }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })),
        canDelete.value && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: t('common.actions.delete'),
          disabled: isDeleting.value,
          onClick: () => handleDelete(row.original.id)
        }, () => h(Trash2, { class: 'w-4 h-4' }))
      ]);
    }
  }
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolAcademic.gradeRules.index.title')"
      :subtitle="t('schoolAcademic.gradeRules.index.subtitle')"
      :icon="FileSignature"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'school.grade-rules.create' })">
          <Plus class="w-4 h-4 " /> {{ t('schoolAcademic.gradeRules.index.add') }}
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          v-model="search"
          :placeholder="t('schoolAcademic.gradeRules.index.searchPlaceholder')"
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
