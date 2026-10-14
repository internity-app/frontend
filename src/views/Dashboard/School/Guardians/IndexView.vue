<script setup lang="ts">
import { h, ref, computed, toRef, watch } from 'vue';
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
import { confirmDialog } from '@/lib/confirm';
import { useGuardiansQuery } from '@/hooks/School/Guardians/guardian.queries';
import { useDeleteGuardianMutation } from '@/hooks/School/Guardians/guardian.mutations';
import { UserCheck, Plus, Edit, Eye, Trash2, Link2 } from 'lucide-vue-next';
import type { ColumnDef } from '@tanstack/vue-table';
import type { Guardian, GuardianFilters } from '@/types/School/Guardians/guardian';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('guardians:create'));
const canUpdate = computed(() => authStore.hasPermission('guardians:update'));
const canDelete = computed(() => authStore.hasPermission('guardians:delete'));
const pageIndex = ref(1);

const filters = ref<GuardianFilters>({
  page: 1,
  per_page: 10,
  search: ''
});

const debouncedSearch = useDebounce(toRef(() => filters.value.search ?? ''), 400);

watch(debouncedSearch, () => {
  filters.value.page = 1;
  pageIndex.value = 1;
});

const queryFilters = computed<GuardianFilters>(() => {
  const f: GuardianFilters = { page: filters.value.page || 1, per_page: filters.value.per_page || 10 };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  return f;
});

const { data, isLoading } = useGuardiansQuery(queryFilters);
const { mutate: deleteGuardian, isPending: isDeleting } = useDeleteGuardianMutation();

const hasActiveFilters = computed(() => {
  return (filters.value.search !== undefined && filters.value.search.trim() !== '');
});

const handleResetFilters = () => {
  filters.value = { page: 1, per_page: 10, search: '' };
  pageIndex.value = 1;
};

const handlePageChange = (newPage: number) => {
  filters.value.page = newPage;
  pageIndex.value = newPage;
};

const handlePerPageChange = (newPerPage: number) => {
  filters.value.per_page = newPerPage;
  filters.value.page = 1;
  pageIndex.value = 1;
};

const handleEdit = (id: number) => {
  router.push({ name: 'school.guardians.edit', params: { id } });
};

const handleDelete = async (guardian: Guardian) => {
  const confirmed = await confirmDialog({
    title: t('schoolPeople.guardians.index.deleteConfirm.title'),
    message: t('schoolPeople.guardians.index.deleteConfirm.message', {
      name: guardian.full_name ?? t('schoolPeople.guardians.index.deleteConfirm.fallbackName')
    })
  });
  if (confirmed) deleteGuardian(guardian.id);
};

const columns = computed<ColumnDef<Guardian>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolPeople.shared.no')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * (filters.value.per_page || 10) + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    id: 'full_name',
    header: t('schoolPeople.guardians.index.columns.name'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.full_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.email || '-')
    ])
  },
  {
    accessorKey: 'relationship',
    header: t('schoolPeople.shared.relationship'),
    cell: ({ row }) => h(Badge, { variant: 'outline' }, () => row.original.relationship || t('schoolPeople.guardians.index.defaultRelationship'))
  },
  {
    id: 'phone',
    header: t('schoolPeople.shared.phone'),
    cell: ({ row }) => h('span', { class: 'text-sm' }, row.original.phone_number || '-')
  },
  {
    id: 'students',
    header: t('schoolPeople.guardians.index.columns.students'),
    cell: ({ row }) => {
      const count = row.original.students_count || 0;
      return h('span', { class: 'text-sm font-semibold text-teal-700' }, t('schoolPeople.guardians.index.studentsCount', { count }));
    }
  },
  {
    id: 'actions',
    header: t('schoolPeople.shared.actions'),
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('schoolPeople.shared.detail'),
          onClick: () => router.push({ name: 'school.guardians.detail', params: { id: row.original.id } })
        }, () => h(Eye, { class: 'w-4 h-4' })),
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('schoolPeople.shared.edit'),
          onClick: () => handleEdit(row.original.id)
        }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })),
        canDelete.value && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: t('schoolPeople.shared.delete'),
          disabled: isDeleting.value,
          onClick: () => handleDelete(row.original)
        }, () => h(Trash2, { class: 'w-4 h-4' }))
      ]);
    }
  }
]);
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolPeople.guardians.index.title')"
      :subtitle="t('schoolPeople.guardians.index.subtitle')"
      :icon="UserCheck"
    >
      <template #action>
        <Button variant="outline" @click="router.push({ name: 'school.guardians.pairing' })">
          <Link2 class="w-4 h-4 " /> {{ t('schoolPeople.guardians.index.pairingStatus') }}
        </Button>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'school.guardians.create' })">
          <Plus class="w-4 h-4 " /> {{ t('schoolPeople.guardians.index.add') }}
        </Button>
      </template>
    </PageHeader>

    <FilterContainer :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
      <div class="flex flex-col sm:flex-row gap-4">
        <div class="flex-1 max-w-md">
          <Input
            v-model="filters.search"
            :placeholder="t('schoolPeople.guardians.index.searchPlaceholder')"
            class="w-full"
          />
        </div>
      </div>
    </FilterContainer>

    <BaseTable
      :columns="columns"
      :data="data?.data?.data || []"
      :is-loading="isLoading"
      :page-index="pageIndex"
      :page-count="data?.data?.meta?.last_page || 1"
      :total-data="data?.data?.meta?.total"
      :per-page="filters.per_page || 10"
      :can-previous-page="pageIndex > 1"
      :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
      @update:page-index="handlePageChange"
      @update:per-page="handlePerPageChange"
    />
  </div>
</template>
