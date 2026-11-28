<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { useAuthStore } from '@/lib/stores/auth';
import { confirmThen } from '@/lib/confirm';
import { formatDate } from '@/lib/date';
import { Button } from '@/components/ui/button';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import InfoNote from '@/components/shared/InfoNote.vue';
import { useBranchesQuery } from '@/hooks/Company/Branches/branch.queries';
import { useAllocationAttendanceLocationsQuery } from '@/hooks/Company/Allocations/allocation.queries';
import {
  useAddAllocationAttendanceLocationMutation,
  useRemoveAllocationAttendanceLocationMutation,
} from '@/hooks/Company/Allocations/allocation.mutations';
import type { BranchFilters } from '@/types/Company/Branches/branch';
import type { PlacementAttendanceLocation } from '@/types/Company/Allocations/allocation';
import type { PlacementStatus } from '@/types/School/Placements/placement';
import { Loader2, MapPin, Plus, Trash2 } from '@lucide/vue';

const props = defineProps<{
  placementId: number;
  primaryBranchId: number | null;
  status: PlacementStatus;
}>();

const { t } = useI18n();
const authStore = useAuthStore();

const isPlacementActive = computed(() => props.status === 'Active');
const canReadLocations = computed(() => authStore.hasPermission('mentor-allocations:read'));
const canRemoveLocations = computed(() => authStore.hasPermission('mentor-allocations:update') && authStore.canManageCompanySettings);
const canManageLocations = computed(() =>
  canRemoveLocations.value && (!authStore.isCompanyUser || authStore.hasPermission('company-staffs:create'))
);
const canSearchBranches = computed(() => canManageLocations.value && authStore.hasPermission('company-branches:read'));
const canAddLocations = computed(() => canSearchBranches.value && isPlacementActive.value);

const placementIdRef = computed(() => props.placementId);
const { data: locationsData, isLoading } = useAllocationAttendanceLocationsQuery(placementIdRef, canReadLocations);
const locations = computed(() => locationsData.value?.data ?? []);

const branchSearch = ref('');
const debouncedSearch = useDebounce(branchSearch, 300);
const branchFilters = computed<BranchFilters>(() => ({
  per_page: 20,
  search: debouncedSearch.value.trim() || undefined,
}));
const { data: branchesData, isFetching: isFetchingBranches } = useBranchesQuery(branchFilters, canAddLocations);

const selectedBranchId = ref<number | null>(null);

const excludedBranchIds = computed(() => {
  const ids = new Set<number>(locations.value.map((loc) => loc.company_branch_id));
  if (props.primaryBranchId) ids.add(props.primaryBranchId);
  return ids;
});

const branchOptions = computed(() =>
  (branchesData.value?.data?.data ?? [])
    .filter((branch) => !excludedBranchIds.value.has(branch.id))
    .map((branch) => ({
      value: branch.id,
      label: !authStore.isCompanyUser && branch.company?.name
        ? t('companyOps.shared.branchWithCompany', { branch: branch.name, company: branch.company.name })
        : branch.name,
    })),
);

const { mutate: addLocation, isPending: isAdding } = useAddAllocationAttendanceLocationMutation();
const { mutate: removeLocation, isPending: isRemoving } = useRemoveAllocationAttendanceLocationMutation();

const handleAdd = () => {
  if (!selectedBranchId.value || !isPlacementActive.value) return;
  addLocation(
    { placementId: props.placementId, payload: { company_branch_id: selectedBranchId.value } },
    {
      onSuccess: () => {
        selectedBranchId.value = null;
        branchSearch.value = '';
      },
    },
  );
};

const handleRemove = (location: PlacementAttendanceLocation) => {
  const name = location.company_branch_name || `#${location.company_branch_id}`;
  confirmThen(
    {
      title: t('companyOps.allocations.additionalLocations.removeTitle'),
      message: t('companyOps.allocations.additionalLocations.removeMessage', { name }),
      variant: 'destructive',
    },
    () => {
      removeLocation({ placementId: props.placementId, locationId: location.id });
    },
  );
};
</script>

<template>
  <section v-if="canReadLocations" class="bg-white rounded-md border shadow-sm p-6 space-y-5">
    <div class="space-y-1 border-b pb-3">
      <h3 class="text-lg font-bold text-slate-800">{{ t('companyOps.allocations.additionalLocations.title') }}</h3>
      <p class="text-sm text-slate-500">{{ t('companyOps.allocations.additionalLocations.description') }}</p>
    </div>

    <div v-if="canAddLocations" class="flex flex-col md:flex-row gap-3">
      <div class="flex-1">
        <AsyncSelect
          v-model:search="branchSearch"
          :model-value="selectedBranchId"
          :options="branchOptions"
          :loading="isFetchingBranches"
          :placeholder="t('companyOps.allocations.additionalLocations.selectPlaceholder')"
          clearable
          @update:model-value="(val) => (selectedBranchId = val === null ? null : Number(val))"
        />
      </div>
      <Button
        type="button"
        variant="teal"
        :disabled="!selectedBranchId || isAdding"
        @click="handleAdd"
      >
        <Loader2 v-if="isAdding" class="w-4 h-4 animate-spin" />
        <Plus v-else class="w-4 h-4" />
        {{ t('companyOps.allocations.additionalLocations.add') }}
      </Button>
    </div>

    <InfoNote v-else-if="canManageLocations && !isPlacementActive" variant="info">
      {{ t('companyOps.allocations.additionalLocations.inactiveHint') }}
    </InfoNote>

    <InfoNote v-else-if="!canManageLocations" variant="info">
      {{ t('companyOps.allocations.additionalLocations.readOnlyHint') }}
    </InfoNote>

    <div v-if="isLoading" class="flex justify-center py-6">
      <Loader2 class="w-6 h-6 animate-spin text-teal-internity" />
    </div>

    <p v-else-if="locations.length === 0" class="text-sm text-slate-500 py-2">
      {{ t('companyOps.allocations.additionalLocations.empty') }}
    </p>

    <ul v-else class="divide-y divide-slate-100 rounded-md border">
      <li
        v-for="loc in locations"
        :key="loc.id"
        class="flex flex-col md:flex-row md:items-center justify-between gap-3 p-3"
      >
        <div class="flex items-start gap-2.5">
          <MapPin class="w-4 h-4 text-teal-internity mt-0.5 shrink-0" />
          <div class="flex flex-col">
            <span class="text-sm font-medium text-navy-internity">
              {{ loc.company_branch_name || `#${loc.company_branch_id}` }}
            </span>
            <span v-if="loc.created_at" class="text-xs text-slate-500">
              {{ t('companyOps.allocations.additionalLocations.addedAt', { date: formatDate(loc.created_at) }) }}
            </span>
          </div>
        </div>

        <Button
          v-if="canRemoveLocations"
          type="button"
          variant="destructive"
          size="icon"
          :disabled="isRemoving"
          :title="t('common.actions.delete')"
          @click="handleRemove(loc)"
        >
          <Trash2 class="w-4 h-4" />
        </Button>
      </li>
    </ul>
  </section>
</template>
