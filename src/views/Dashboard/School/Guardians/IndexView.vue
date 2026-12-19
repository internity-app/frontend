<script setup lang="ts">
import { ref, computed, toRef, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { usePagination } from '@/composables/Common/usePagination';
import { useAuthStore } from '@/lib/stores/auth';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { confirmThen } from '@/lib/confirm';
import { getGuardianRelationshipLabel } from '@/lib/display';
import { useGuardiansQuery } from '@/hooks/School/Guardians/guardian.queries';
import { useDeleteGuardianMutation } from '@/hooks/School/Guardians/guardian.mutations';
import { UserCheck, Plus, Edit, Eye, Trash2, Link2 } from '@lucide/vue';
import type { Guardian, GuardianFilters } from '@/types/School/Guardians/guardian';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('guardians:create'));
const canUpdate = computed(() => authStore.hasPermission('guardians:update'));
const canDelete = computed(() => authStore.hasPermission('guardians:delete'));
const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset: resetPagination } = usePagination();

const filters = ref<GuardianFilters>({
  search: ''
});

const debouncedSearch = useDebounce(toRef(() => filters.value.search ?? ''), 400);

watch(debouncedSearch, resetPage);

const queryFilters = computed<GuardianFilters>(() => {
  const f: GuardianFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  return f;
});

const { data, isLoading } = useGuardiansQuery(queryFilters);
const items = computed<Guardian[]>(() => data.value?.data?.data ?? []);
const { mutate: deleteGuardian, isPending: isDeleting } = useDeleteGuardianMutation();

const hasActiveFilters = computed(() => {
  return (filters.value.search !== undefined && filters.value.search.trim() !== '');
});

const handleResetFilters = () => {
  filters.value = { search: '' };
  resetPagination();
};

const handleEdit = (id: number) => {
  router.push({ name: 'school.guardians.edit', params: { id } });
};

const handleDelete = (guardian: Guardian) => {
  confirmThen({
    title: t('schoolPeople.guardians.index.deleteConfirm.title'),
    message: t('schoolPeople.guardians.index.deleteConfirm.message', {
      name: guardian.full_name ?? t('schoolPeople.guardians.index.deleteConfirm.fallbackName')
    })
  }, () => deleteGuardian(guardian.id));
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolPeople.guardians.index.title')"
      :subtitle="t('schoolPeople.guardians.index.subtitle')"
      :icon="UserCheck"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'school.guardians.create' })">
          <Plus class="w-4 h-4 " /> {{ t('schoolPeople.guardians.index.add') }}
        </Button>
        <Button v-if="authStore.hasPermission('classes:read')" variant="outline" @click="router.push({ name: 'school.guardians.pairing' })">
          <Link2 class="w-4 h-4 " /> {{ t('schoolPeople.guardians.index.pairingStatus') }}
        </Button>
      </template>
    </PageHeader>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Input
            v-model="filters.search"
            :placeholder="t('schoolPeople.guardians.index.searchPlaceholder')"
          />
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('schoolPeople.shared.no') }}</TableHead>
              <TableHead>{{ t('schoolPeople.guardians.index.columns.name') }}</TableHead>
              <TableHead>{{ t('schoolPeople.shared.relationship') }}</TableHead>
              <TableHead>{{ t('schoolPeople.shared.phone') }}</TableHead>
              <TableHead>{{ t('schoolPeople.guardians.index.columns.students') }}</TableHead>
              <TableHead>{{ t('schoolPeople.shared.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="font-bold text-navy-internity">{{ row.full_name || '-' }}</span>
                    <span class="text-xs text-slate-500">{{ row.email || '-' }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary">{{ row.relationship ? getGuardianRelationshipLabel(row.relationship) : t('schoolPeople.guardians.index.defaultRelationship') }}</Badge>
                </TableCell>
                <TableCell>
                  <span class="text-sm">{{ row.phone_number || '-' }}</span>
                </TableCell>
                <TableCell>
                  <span class="text-sm font-semibold text-teal-700">{{ t('schoolPeople.guardians.index.studentsCount', { count: row.students_count || 0 }) }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      :title="t('schoolPeople.shared.detail')"
                      @click="router.push({ name: 'school.guardians.detail', params: { id: row.id } })"
                    >
                      <Eye class="w-4 h-4 text-slate-600" />
                    </Button>
                    <Button
                      v-if="canUpdate"
                      variant="outline"
                      size="icon"
                      :title="t('schoolPeople.shared.edit')"
                      @click="handleEdit(row.id)"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canDelete && !row.students_count"
                      variant="destructive"
                      size="icon"
                      :title="t('schoolPeople.shared.delete')"
                      :disabled="isDeleting"
                      @click="handleDelete(row)"
                    >
                      <Trash2 class="w-4 h-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            </template>
            <TableEmpty v-else-if="!isLoading" />
          </TableBody>
        </Table>
      </div>

      <TablePagination
        :page-index="pageIndex"
        :page-count="data?.data?.meta?.last_page || 1"
        :total-data="data?.data?.meta?.total"
        :per-page="perPage"
        :is-loading="isLoading"
        :can-previous-page="pageIndex > 1"
        :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
        @update:page-index="handlePageChange"
        @update:per-page="handlePerPageChange"
      />
    </div>
  </div>
</template>
