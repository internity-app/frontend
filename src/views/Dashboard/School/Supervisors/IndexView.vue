<script setup lang="ts">
import { ref, computed, toRef, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { usePagination } from '@/composables/Common/usePagination';
import { useBulkSelection } from '@/composables/Common/useBulkSelection';
import { useAuthStore } from '@/lib/stores/auth';
import PageHeader from '@/components/shared/PageHeader.vue';
import BulkActionBar from '@/components/shared/BulkActionBar.vue';
import BulkResultDialog from '@/components/shared/BulkResultDialog.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useSupervisorsQuery } from '@/hooks/School/Supervisors/supervisor.queries';
import { useAssignableRolesQuery } from '@/hooks/System/Users/user.queries';
import { useDeleteSupervisorMutation } from '@/hooks/School/Supervisors/supervisor.mutations';
import ImportSupervisorModal from './_components/ImportSupervisorModal.vue';
import AssignRolesDialog from './_components/AssignRolesDialog.vue';
import { UsersRound, Plus, Edit, Trash2, Upload, ShieldCheck } from '@lucide/vue';
import { confirmThen } from '@/lib/confirm';
import type { BulkResult } from '@/types/api';
import type { Supervisor, SupervisorFilters } from '@/types/School/Supervisors/supervisor';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('school-users:create'));
const canUpdate = computed(() => authStore.hasPermission('school-users:update'));
const canDelete = computed(() => authStore.hasPermission('school-users:delete'));
const canAssignRoles = computed(() => canUpdate.value || authStore.hasPermission('rbac:create'));
const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset: resetPagination } = usePagination();
const showImportModal = ref(false);

const filters = ref<SupervisorFilters>({
  search: ''
});

const filterRoleId = ref<'all' | number>('all');
const filterHasRole = ref<'all' | 'with' | 'without'>('all');

const { data: rolesData } = useAssignableRolesQuery(ref(true));
const roleOptions = computed(() => (rolesData.value?.data ?? []).filter((role) => role.role_type === 'school'));

const debouncedSearch = useDebounce(toRef(() => filters.value.search ?? ''), 400);

watch(debouncedSearch, resetPage);

const queryFilters = computed<SupervisorFilters>(() => {
  const f: SupervisorFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filterRoleId.value !== 'all') f.role_id = filterRoleId.value;
  if (filterHasRole.value === 'with') f.has_role = true;
  else if (filterHasRole.value === 'without') f.has_role = false;
  return f;
});

const { data, isLoading } = useSupervisorsQuery(queryFilters);
const { mutate: deleteSupervisor, isPending: isDeleting } = useDeleteSupervisorMutation();

const supervisors = computed<Supervisor[]>(() => data.value?.data?.data ?? []);
const selection = useBulkSelection();
const { selectedIds } = selection;
const selectableIds = computed(() => supervisors.value.map((s) => s.user_id));
const allSelected = computed(() => selectableIds.value.length > 0 && selectableIds.value.every(selection.isSelected));
const someSelected = computed(() => !allSelected.value && selectableIds.value.some(selection.isSelected));
const showAssignRoles = ref(false);
const bulkResult = ref<BulkResult | null>(null);
const showResult = ref(false);

watch(queryFilters, selection.clear);

const handleAssigned = (result: BulkResult) => {
  selection.clear();
  if (result.skipped.length > 0) {
    bulkResult.value = result;
    showResult.value = true;
  }
};

const hasActiveFilters = computed(() => {
  return (filters.value.search !== undefined && filters.value.search.trim() !== '')
    || filterRoleId.value !== 'all'
    || filterHasRole.value !== 'all';
});

const handleResetFilters = () => {
  filters.value = { search: '' };
  filterRoleId.value = 'all';
  filterHasRole.value = 'all';
  resetPagination();
};

const handleRoleChange = (value: unknown) => {
  filterRoleId.value = value === 'all' ? 'all' : Number(value);
  if (filterRoleId.value !== 'all' && filterHasRole.value === 'without') {
    filterHasRole.value = 'all';
  }
  resetPage();
};

const handleHasRoleChange = (value: unknown) => {
  filterHasRole.value = value === 'with' || value === 'without' ? value : 'all';
  if (filterHasRole.value === 'without') {
    filterRoleId.value = 'all';
  }
  resetPage();
};

const handleEdit = (id: number) => {
  router.push({ name: 'school.supervisors.edit', params: { id } });
};

const handleDelete = (id: number) => {
  confirmThen({
    title: t('schoolPeople.supervisors.index.deleteConfirm.title'),
    message: t('schoolPeople.supervisors.index.deleteConfirm.message')
  }, () => deleteSupervisor(id));
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolPeople.supervisors.index.title')"
      :subtitle="t('schoolPeople.supervisors.index.subtitle')"
      :icon="UsersRound"
    >
      <template #action>
        <div class="flex flex-wrap gap-2">
          <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'school.supervisors.create' })">
            <Plus class="w-4 h-4 " /> {{ t('schoolPeople.supervisors.index.add') }}
          </Button>
          <Button v-if="canCreate" variant="gradientNavy" @click="showImportModal = true">
            <Upload class="w-4 h-4 " /> {{ t('schoolPeople.supervisors.index.import') }}
          </Button>
        </div>
      </template>
    </PageHeader>

    <BulkActionBar v-if="canAssignRoles" :count="selectedIds.length" :limit-reached="selection.limitReached.value" @clear="selection.clear">
      <Button variant="navy" @click="showAssignRoles = true">
        <ShieldCheck class="w-4 h-4" /> {{ t('schoolPeople.supervisors.index.assignRoles') }}
      </Button>
    </BulkActionBar>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Input
            v-model="filters.search"
            :placeholder="t('schoolPeople.supervisors.index.searchPlaceholder')"
          />
          <Select :model-value="String(filterRoleId)" :disabled="filterHasRole === 'without'" @update:model-value="handleRoleChange">
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolPeople.supervisors.index.rolePlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPeople.supervisors.index.allRoles') }}</SelectItem>
              <SelectItem v-for="role in roleOptions" :key="role.id" :value="String(role.id)">{{ role.name }}</SelectItem>
            </SelectContent>
          </Select>
          <Select :model-value="filterHasRole" @update:model-value="handleHasRoleChange">
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolPeople.supervisors.index.roleStatusPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPeople.supervisors.index.allRoleStatuses') }}</SelectItem>
              <SelectItem value="with">{{ t('schoolPeople.supervisors.index.withRole') }}</SelectItem>
              <SelectItem value="without">{{ t('schoolPeople.supervisors.index.withoutRole') }}</SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead v-if="canAssignRoles" class="w-10 text-center">
                <Checkbox
                  :model-value="allSelected"
                  :indeterminate="someSelected"
                  :disabled="selectableIds.length === 0"
                  :title="t('schoolPeople.supervisors.index.selectAll')"
                  @update:model-value="selection.toggleAll(selectableIds)"
                />
              </TableHead>
              <TableHead class="text-center">{{ t('schoolPeople.shared.no') }}</TableHead>
              <TableHead>{{ t('schoolPeople.shared.nip') }}</TableHead>
              <TableHead>{{ t('schoolPeople.supervisors.index.columns.name') }}</TableHead>
              <TableHead>{{ t('schoolPeople.shared.phone') }}</TableHead>
              <TableHead>{{ t('schoolPeople.supervisors.index.columns.accountStatus') }}</TableHead>
              <TableHead>{{ t('schoolPeople.shared.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="supervisors.length">
              <TableRow v-for="(row, idx) in supervisors" :key="row.id">
                <TableCell v-if="canAssignRoles" class="text-center">
                  <Checkbox
                    :model-value="selection.isSelected(row.user_id)"
                    :disabled="!selection.canSelect(row.user_id)"
                    @update:model-value="selection.toggle(row.user_id)"
                  />
                </TableCell>
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <span class="font-semibold text-slate-700">{{ row.employee_number }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="font-bold text-navy-internity">{{ row.full_name || '-' }}</span>
                    <span class="text-xs text-slate-500">{{ row.email || '-' }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <span class="text-sm">{{ row.phone_number || '-' }}</span>
                </TableCell>
                <TableCell>
                  <Badge :variant="row.is_active ? 'success' : 'destructive'">
                    {{ row.is_active ? t('schoolPeople.shared.active') : t('schoolPeople.shared.inactive') }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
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
                      v-if="canDelete"
                      variant="destructive"
                      size="icon"
                      :title="t('schoolPeople.shared.delete')"
                      :disabled="isDeleting"
                      @click="handleDelete(row.id)"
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

    <ImportSupervisorModal v-if="canCreate" v-model:open="showImportModal" />
    <AssignRolesDialog v-if="canAssignRoles" v-model:open="showAssignRoles" :user-ids="selectedIds" @assigned="handleAssigned" />
    <BulkResultDialog
      v-model:open="showResult"
      :title="t('schoolPeople.supervisors.assignRoles.resultTitle')"
      :result="bulkResult"
    />
  </div>
</template>
