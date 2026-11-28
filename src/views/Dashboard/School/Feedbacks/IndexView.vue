<script setup lang="ts">
import { ref, computed, toRef, watch } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDate } from '@/lib/date';
import { usePagination } from '@/composables/Common/usePagination';
import { useAuthStore } from '@/lib/stores/auth';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/shared/AcademicPeriodFilter.vue';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { confirmThen } from '@/lib/confirm';
import { useFeedbacksQuery } from '@/hooks/School/Feedbacks/feedback.queries';
import { useDeleteFeedbackMutation } from '@/hooks/School/Feedbacks/feedback.mutations';
import { usePlacementFilterOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { ClipboardList, Plus, Edit, Eye, Trash2 } from '@lucide/vue';
import { FEEDBACK_TARGET_ROLE_OPTIONS } from '@/types/School/Feedbacks/feedback';
import type { Feedback, FeedbackFilters, FeedbackTargetRole } from '@/types/School/Feedbacks/feedback';

const { t, te } = useI18n();
const router = useRouter();

const targetRoleLabel = (role: string) => (te(`schoolFeedback.feedbacks.targetRole.${role}`) ? t(`schoolFeedback.feedbacks.targetRole.${role}`) : role);
const authStore = useAuthStore();

const canManage = computed(() => authStore.hasPermission('feedbacks:create'));
const canRead = computed(() => authStore.hasPermission('feedbacks:read'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset: resetPagination } = usePagination();

const filters = ref<FeedbackFilters>({
  search: '',
  target_role: undefined,
  is_active: undefined,
  internship_period_id: undefined,
});
const academicYearId = ref<number | undefined>(undefined);
const debouncedSearch = useDebounce(toRef(() => filters.value.search ?? ''), 400);
watch(debouncedSearch, resetPage);

const queryFilters = computed(() => {
  const f: FeedbackFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filters.value.target_role) f.target_role = filters.value.target_role;
  if (filters.value.is_active !== undefined) f.is_active = filters.value.is_active;
  if (filters.value.internship_period_id) f.internship_period_id = filters.value.internship_period_id;
  return f;
});

const { data, isLoading } = useFeedbacksQuery(queryFilters);
const items = computed<Feedback[]>(() => data.value?.data?.data ?? []);
const { data: filterOptions } = authStore.hasPermission('placements:read') ? usePlacementFilterOptionsQuery() : { data: ref(undefined) };
const { mutate: deleteFeedback, isPending: isDeleting } = useDeleteFeedbackMutation();

const hasActiveFilters = computed(() => {
  return (
    (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
    filters.value.target_role !== undefined ||
    filters.value.is_active !== undefined
  );
});

const handleResetFilters = () => {
  filters.value = { search: '', target_role: undefined, is_active: undefined, internship_period_id: undefined };
  academicYearId.value = undefined;
  resetPagination();
};

const handleDelete = (feedback: Feedback) => {
  confirmThen({
    title: t('schoolFeedback.feedbacks.index.deleteTitle'),
    message: t('schoolFeedback.feedbacks.index.deleteMessage', { title: feedback.title }),
  }, () => deleteFeedback(feedback.id));
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolFeedback.feedbacks.index.title')"
      :subtitle="t('schoolFeedback.feedbacks.index.subtitle')"
      :icon="ClipboardList"
    >
      <template #action>
        <div class="flex gap-2">
          <Button v-if="canManage" variant="navy" @click="router.push({ name: 'school.feedbacks.create' })">
            <Plus class="w-4 h-4 " /> {{ t('schoolFeedback.feedbacks.index.create') }}
          </Button>
        </div>
      </template>
    </PageHeader>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <AcademicPeriodFilter
            :academic-years="filterOptions?.data?.academic_years || []"
            :periods="filterOptions?.data?.internship_periods || []"
            v-model:academic-year-id="academicYearId"
            v-model:period-id="filters.internship_period_id"
            @update:period-id="resetPage"
          />

          <Input
            v-model="filters.search"
            :placeholder="t('schoolFeedback.feedbacks.index.searchPlaceholder')"
          />

          <Select
            :model-value="filters.target_role ?? 'all'"
            @update:model-value="(v) => { filters.target_role = v === 'all' ? undefined : (String(v) as FeedbackTargetRole); resetPage(); }"
          >
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolFeedback.feedbacks.index.targetPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolFeedback.feedbacks.index.allTargets') }}</SelectItem>
              <SelectItem v-for="role in FEEDBACK_TARGET_ROLE_OPTIONS" :key="role" :value="role">
                {{ targetRoleLabel(role) }}
              </SelectItem>
            </SelectContent>
          </Select>

          <Select
            :model-value="filters.is_active === undefined ? 'all' : String(filters.is_active)"
            @update:model-value="(v) => { filters.is_active = v === 'all' ? undefined : (Number(v) === 1 ? 1 : 0); resetPage(); }"
          >
            <SelectTrigger class="w-full">
              <SelectValue :placeholder="t('schoolFeedback.feedbacks.index.statusPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolFeedback.feedbacks.index.allStatuses') }}</SelectItem>
              <SelectItem value="1">{{ t('schoolFeedback.common.active') }}</SelectItem>
              <SelectItem value="0">{{ t('schoolFeedback.common.inactive') }}</SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('schoolFeedback.common.number') }}</TableHead>
              <TableHead>{{ t('schoolFeedback.feedbacks.index.columns.title') }}</TableHead>
              <TableHead>{{ t('schoolFeedback.feedbacks.index.columns.period') }}</TableHead>
              <TableHead>{{ t('schoolFeedback.feedbacks.index.columns.target') }}</TableHead>
              <TableHead>{{ t('schoolFeedback.feedbacks.index.columns.questions') }}</TableHead>
              <TableHead>{{ t('schoolFeedback.feedbacks.index.columns.status') }}</TableHead>
              <TableHead>{{ t('schoolFeedback.feedbacks.index.columns.created') }}</TableHead>
              <TableHead>{{ t('schoolFeedback.common.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <span class="font-bold text-navy-internity">{{ row.title }}</span>
                </TableCell>
                <TableCell>
                  <span class="text-xs text-slate-600">{{ row.internship_period?.name || '-' }}</span>
                </TableCell>
                <TableCell>
                  <Badge variant="tealSoft">{{ targetRoleLabel(row.target_role) }}</Badge>
                </TableCell>
                <TableCell>
                  <span class="text-sm">{{ t('schoolFeedback.feedbacks.index.questionsCount', { count: row.questions?.length ?? 0 }) }}</span>
                </TableCell>
                <TableCell>
                  <Badge :variant="row.is_active ? 'success' : 'outline'">
                    {{ row.is_active ? t('schoolFeedback.common.active') : t('schoolFeedback.common.inactive') }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <span class="text-xs text-slate-600">{{ formatDate(row.created_at) }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      v-if="canRead"
                      variant="outline"
                      size="icon"
                      :title="t('schoolFeedback.feedbacks.index.detailResponse')"
                      @click="router.push({ name: 'school.feedbacks.detail', params: { id: row.id } })"
                    >
                      <Eye class="w-4 h-4 text-slate-600" />
                    </Button>
                    <Button
                      v-if="canManage"
                      variant="outline"
                      size="icon"
                      :title="t('schoolFeedback.common.edit')"
                      @click="router.push({ name: 'school.feedbacks.edit', params: { id: row.id } })"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canManage"
                      variant="destructive"
                      size="icon"
                      :title="t('schoolFeedback.common.delete')"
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
