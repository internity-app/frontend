<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import NoPlacementState from '@/components/shared/NoPlacementState.vue';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TablePagination } from '@/components/ui/table';
import { useStudentPlacementsQuery } from '@/hooks/Student/Placements/studentPlacement.queries';
import { useMyStudentsQuery } from '@/hooks/Guardian/myStudent.queries';
import { formatDate } from '@/lib/date';
import { getPlacementLocation, getPlacementStatusLabel, getPlacementStatusVariant } from '@/lib/display';
import { PLACEMENT_STATUS_OPTIONS, type Placement, type PlacementStatus } from '@/types/School/Placements/placement';
import type { StudentPlacementFilters } from '@/types/Student/Placements/studentPlacement';
import { Building2, Calendar, ChevronRight, GraduationCap, Loader2, MapPin } from '@lucide/vue';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const isGuardian = computed(() => authStore.hasRoleType('Guardian'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const statusFilter = ref<PlacementStatus | 'all'>('all');
const selectedStudentId = ref<number | undefined>(undefined);

const { data: myStudentsData } = useMyStudentsQuery(isGuardian);
const linkedStudents = computed(() => myStudentsData.value?.data ?? []);

const queryFilters = computed<StudentPlacementFilters>(() => {
  const f: StudentPlacementFilters = { page: pageIndex.value, per_page: perPage.value };
  if (statusFilter.value !== 'all') f.status = statusFilter.value;
  if (isGuardian.value && selectedStudentId.value) f.student_id = selectedStudentId.value;
  return f;
});

const { data, isLoading } = useStudentPlacementsQuery(queryFilters);
const placements = computed<Placement[]>(() => data.value?.data?.data ?? []);
const meta = computed(() => data.value?.data?.meta);

const statusOptions = computed(() =>
  PLACEMENT_STATUS_OPTIONS.filter((st) => st !== 'Draft').map((value) => ({
    value,
    label: getPlacementStatusLabel(value),
  })),
);

const hasActiveFilters = computed(() =>
  statusFilter.value !== 'all' || (isGuardian.value && selectedStudentId.value !== undefined),
);

const handleResetFilters = () => {
  statusFilter.value = 'all';
  selectedStudentId.value = undefined;
  resetPage();
};

const dateRangeOf = (item: Placement) => {
  if (item.start_date && item.end_date) return `${formatDate(item.start_date)} - ${formatDate(item.end_date)}`;
  if (item.start_date) return formatDate(item.start_date);
  return '-';
};

const openDetail = (item: Placement) => {
  router.push({ name: 'student.placements.detail', params: { id: item.id } });
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('studentPlacement.index.title')"
      :subtitle="isGuardian ? t('studentPlacement.index.subtitleGuardian') : t('studentPlacement.index.subtitleStudent')"
      :icon="Building2"
    />

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Select
            v-if="isGuardian && linkedStudents.length > 1"
            :model-value="selectedStudentId ? String(selectedStudentId) : 'all'"
            @update:model-value="(v) => { selectedStudentId = v === 'all' ? undefined : Number(v); resetPage(); }"
          >
            <SelectTrigger>
              <SelectValue :placeholder="t('studentPlacement.index.studentPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('studentPlacement.index.allStudents') }}</SelectItem>
              <SelectItem v-for="student in linkedStudents" :key="student.id" :value="String(student.id)">
                {{ student.full_name || student.student_number || `#${student.id}` }}
              </SelectItem>
            </SelectContent>
          </Select>

          <Select v-model="statusFilter" @update:model-value="resetPage">
            <SelectTrigger>
              <SelectValue :placeholder="t('studentPlacement.index.statusPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('studentPlacement.index.allStatuses') }}</SelectItem>
              <SelectItem v-for="option in statusOptions" :key="option.value" :value="option.value">
                {{ option.label }}
              </SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </div>

      <div v-if="isLoading" class="flex justify-center py-12">
        <Loader2 class="size-8 animate-spin text-teal-internity" />
      </div>

      <NoPlacementState
        v-else-if="!placements.length"
        :description="t('studentPlacement.empty.historyDescription')"
      />

      <div v-else class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <button
          v-for="item in placements"
          :key="item.id"
          type="button"
          class="group flex flex-col rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition-all hover:border-teal-internity/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-internity"
          @click="openDetail(item)"
        >
          <div class="flex items-center justify-between gap-2">
            <Badge variant="tealSoft">
              {{ t(`schoolPlacement.placements.type.${item.placement_type}.label`) }}
            </Badge>
            <Badge :variant="getPlacementStatusVariant(item.status)">
              {{ getPlacementStatusLabel(item.status) }}
            </Badge>
          </div>

          <h3 class="mt-3 text-base font-bold text-navy-internity transition-colors group-hover:text-teal-internity">
            {{ getPlacementLocation(item).title }}
          </h3>

          <p
            v-if="getPlacementLocation(item).subtitle"
            class="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-500"
          >
            <MapPin class="size-3.5 shrink-0 text-slate-400" />
            <span class="truncate">{{ getPlacementLocation(item).subtitle }}</span>
          </p>

          <p
            v-if="isGuardian && item.student?.full_name"
            class="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-600"
          >
            <GraduationCap class="size-3.5 shrink-0 text-teal-internity" />
            <span class="truncate">{{ item.student.full_name }}</span>
          </p>

          <div class="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
            <span class="flex items-center gap-1.5 text-xs font-medium text-slate-600">
              <Calendar class="size-3.5 shrink-0 text-slate-400" />
              {{ dateRangeOf(item) }}
            </span>
            <ChevronRight class="size-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-teal-internity" />
          </div>
        </button>
      </div>

      <TablePagination
        v-if="placements.length"
        :page-index="pageIndex"
        :page-count="meta?.last_page || 1"
        :total-data="meta?.total"
        :per-page="perPage"
        :is-loading="isLoading"
        :can-previous-page="pageIndex > 1"
        :can-next-page="pageIndex < (meta?.last_page || 1)"
        @update:page-index="handlePageChange"
        @update:per-page="handlePerPageChange"
      />
    </div>
  </div>
</template>
