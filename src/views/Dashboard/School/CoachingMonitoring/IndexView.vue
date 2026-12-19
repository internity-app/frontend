<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { usePagination } from '@/composables/Common/usePagination';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { useAuthStore } from '@/lib/stores/auth';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/shared/AcademicPeriodFilter.vue';
import ImagePreviewDialog from '@/components/shared/ImagePreviewDialog.vue';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCoachingMonitoringQuery, useCoachingMonitoringFilterOptionsQuery } from '@/hooks/School/CoachingMonitoring/coachingMonitoring.queries';
import { useDeleteCoachingMonitoringMutation } from '@/hooks/School/CoachingMonitoring/coachingMonitoring.mutations';
import { useImagePreview } from '@/composables/Common/useImagePreview';
import { MessageSquareText, Plus, Edit, Eye, Trash2, Images } from '@lucide/vue';
import { confirmThen } from '@/lib/confirm';
import { COACHING_MONITORING_CATEGORY_BADGE, getCoachingCategoryLabel } from '@/lib/display';
import type { CoachingMonitoring, CoachingMonitoringFilters } from '@/types/School/CoachingMonitoring/coachingMonitoring';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('coaching-monitoring:create'));
const canUpdate = computed(() => authStore.hasPermission('coaching-monitoring:update'));
const canDelete = computed(() => authStore.hasPermission('coaching-monitoring:delete'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange, reset: resetPagination } = usePagination();

const NOTE_CELL_CLASS = 'min-w-48 max-w-xs md:max-w-sm text-sm whitespace-normal wrap-break-word line-clamp-3';

const filters = ref<CoachingMonitoringFilters>({
  search: '',
  category: undefined,
  internship_period_id: undefined
});

const academicYearId = ref<number | undefined>(undefined);

const debouncedSearch = useDebounce(computed(() => filters.value.search ?? ''), 400);

watch([debouncedSearch, () => filters.value.category, () => filters.value.internship_period_id], resetPage);

const queryFilters = computed(() => {
  const f: CoachingMonitoringFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filters.value.category) f.category = filters.value.category;
  if (filters.value.internship_period_id) f.internship_period_id = filters.value.internship_period_id;
  return f;
});

const { data, isLoading } = useCoachingMonitoringQuery(queryFilters);
const { data: filterOptions } = useCoachingMonitoringFilterOptionsQuery();
const { mutate: deleteCoachingMonitoring, isPending: isDeleting } = useDeleteCoachingMonitoringMutation();
const { open: previewOpen, images: previewImages, startIndex: previewStart, show: showPreview } = useImagePreview();

const rows = computed(() => data.value?.data?.data ?? []);

const hasActiveFilters = computed(() => {
  return (
    (filters.value.search !== undefined && filters.value.search.trim() !== '') ||
    filters.value.category !== undefined
  );
});

const handleResetFilters = () => {
  filters.value = { search: '', category: undefined, internship_period_id: undefined };
  academicYearId.value = undefined;
  resetPagination();
};

const handleEdit = (id: number) => {
  router.push({ name: 'school.coaching-monitoring.edit', params: { id } });
};

const openDetail = (id: number) => {
  router.push({ name: 'school.coaching-monitoring.detail', params: { id } });
};

const handleDelete = (id: number) => {
  confirmThen({
    title: t('schoolFeedback.coachingMonitoring.index.deleteTitle'),
    message: t('schoolFeedback.coachingMonitoring.index.deleteMessage')
  }, () => deleteCoachingMonitoring(id));
};

const openPhotos = (record: CoachingMonitoring) => {
  showPreview(record.attachments.map((attachment) => ({
    url: attachment.file_path,
    title: attachment.file_name || t('schoolFeedback.coachingMonitoring.index.photoAlt'),
  })));
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolFeedback.coachingMonitoring.index.title')"
      :subtitle="t('schoolFeedback.coachingMonitoring.index.subtitle')"
      :icon="MessageSquareText"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'school.coaching-monitoring.create' })">
          <Plus class="w-4 h-4 " /> {{ t('schoolFeedback.coachingMonitoring.index.create') }}
        </Button>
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
          />

          <Input
            v-model="filters.search"
            :placeholder="t('schoolFeedback.coachingMonitoring.index.searchPlaceholder')"
          />

          <Select
            :model-value="filters.category ?? 'all'"
            @update:model-value="(v) => { filters.category = v === 'all' ? undefined : String(v); }"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolFeedback.coachingMonitoring.index.categoryPlaceholder')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolFeedback.coachingMonitoring.index.allCategories') }}</SelectItem>
              <SelectItem v-for="cat in filterOptions?.data?.categories || []" :key="cat.value" :value="cat.value">
                {{ getCoachingCategoryLabel(cat.value) }}
              </SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('schoolFeedback.common.number') }}</TableHead>
              <TableHead>{{ t('schoolFeedback.coachingMonitoring.index.columns.placement') }}</TableHead>
              <TableHead>{{ t('schoolFeedback.coachingMonitoring.index.columns.category') }}</TableHead>
              <TableHead>{{ t('schoolFeedback.coachingMonitoring.index.columns.content') }}</TableHead>
              <TableHead>{{ t('schoolFeedback.coachingMonitoring.index.columns.followUp') }}</TableHead>
              <TableHead>{{ t('schoolFeedback.coachingMonitoring.index.columns.photos') }}</TableHead>
              <TableHead>{{ t('schoolFeedback.common.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="rows.length">
              <TableRow v-for="(row, idx) in rows" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <div class="flex flex-col">
                    <span class="font-bold text-navy-internity">{{ row.student_name || '-' }}</span>
                    <span class="text-xs text-slate-500">{{ row.company_name || '-' }}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge :variant="COACHING_MONITORING_CATEGORY_BADGE[row.category]?.variant ?? 'secondary'" class="gap-1.5 px-2.5 py-1">
                    <component
                      :is="COACHING_MONITORING_CATEGORY_BADGE[row.category].icon"
                      v-if="COACHING_MONITORING_CATEGORY_BADGE[row.category]"
                      class="w-3.5 h-3.5"
                    />
                    {{ getCoachingCategoryLabel(row.category) }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <p :class="NOTE_CELL_CLASS" :title="row.content">{{ row.content }}</p>
                </TableCell>
                <TableCell>
                  <p v-if="row.follow_up" :class="NOTE_CELL_CLASS" :title="row.follow_up">{{ row.follow_up }}</p>
                  <span v-else class="text-slate-400">-</span>
                </TableCell>
                <TableCell>
                  <Button
                    v-if="row.attachments.length"
                    variant="outline"
                    size="sm"
                    @click="openPhotos(row)"
                  >
                    <Images class="w-4 h-4" />
                    {{ t('schoolFeedback.coachingMonitoring.index.photoCount', { count: row.attachments.length }) }}
                  </Button>
                  <span v-else class="text-slate-400">-</span>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      :title="t('schoolFeedback.coachingMonitoring.index.view')"
                      @click="openDetail(row.id)"
                    >
                      <Eye class="w-4 h-4" />
                    </Button>
                    <Button
                      v-if="canUpdate"
                      variant="outline"
                      size="icon"
                      :title="t('schoolFeedback.common.edit')"
                      @click="handleEdit(row.id)"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canDelete"
                      variant="destructive"
                      size="icon"
                      :title="t('schoolFeedback.common.delete')"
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

    <ImagePreviewDialog v-model:open="previewOpen" :images="previewImages" :start-index="previewStart" />
  </div>
</template>
