<script setup lang="ts">
import { h, ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import ImagePreviewDialog from '@/components/ui/ImagePreviewDialog.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCoachingMonitoringQuery, useCoachingMonitoringFilterOptionsQuery } from '@/hooks/School/CoachingMonitoring/coachingMonitoring.queries';
import { useDeleteCoachingMonitoringMutation } from '@/hooks/School/CoachingMonitoring/coachingMonitoring.mutations';
import { useImagePreview } from '@/composables/Common/useImagePreview';
import { MessageSquareText, Plus, Edit, Eye, Trash2, Images } from '@lucide/vue';
import { confirmThen } from '@/lib/confirm';
import { COACHING_MONITORING_CATEGORY_BADGE } from './_components/coachingMonitoringHelpers';import type { ColumnDef } from '@tanstack/vue-table';
import type { CoachingMonitoring, CoachingMonitoringFilters } from '@/types/School/CoachingMonitoring/coachingMonitoring';

const { t, te } = useI18n();
const router = useRouter();

const categoryLabel = (value: string, fallback?: string) =>
  te(`schoolFeedback.coachingMonitoring.category.${value}`) ? t(`schoolFeedback.coachingMonitoring.category.${value}`) : (fallback ?? value);
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('coaching-monitoring:create'));
const canUpdate = computed(() => authStore.hasPermission('coaching-monitoring:update'));
const canDelete = computed(() => authStore.hasPermission('coaching-monitoring:delete'));

/**
 * CoachingMonitoringController::index membuang meta paginator, jadi tabel tanpa pagination
 * dan meminta 100 data sekaligus.
 */
const COACHING_MONITORING_LIMIT = 100;

/** Sel tabel bawaan whitespace-nowrap, jadi teks panjang harus dibungkus dan dipotong tiga baris agar baris tabel tidak melebar. */
const NOTE_CELL_CLASS = 'min-w-48 max-w-xs md:max-w-sm text-sm whitespace-normal wrap-break-word line-clamp-3';

const filters = ref<CoachingMonitoringFilters>({
  search: '',
  category: undefined,
  internship_period_id: undefined
});

const academicYearId = ref<number | undefined>(undefined);

const debouncedSearch = useDebounce(computed(() => filters.value.search ?? ''), 400);

const queryFilters = computed(() => {
  const f: CoachingMonitoringFilters = { per_page: COACHING_MONITORING_LIMIT };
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

const columns = computed<ColumnDef<CoachingMonitoring>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolFeedback.common.number')),
    cell: ({ row }) => h('div', { class: 'text-center' }, row.index + 1),
  },
  {
    id: 'placement',
    header: t('schoolFeedback.coachingMonitoring.index.columns.placement'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'font-bold text-navy-internity' }, row.original.student_name || '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.company_name || '-')
    ])
  },
  {
    accessorKey: 'category',
    header: t('schoolFeedback.coachingMonitoring.index.columns.category'),
    cell: ({ row }) => {
      const badge = COACHING_MONITORING_CATEGORY_BADGE[row.original.category];
      return h(Badge, { variant: badge?.variant ?? 'outline', class: 'gap-1.5 px-2.5 py-1' }, () => [
        badge ? h(badge.icon, { class: 'w-3.5 h-3.5' }) : null,
        categoryLabel(row.original.category),
      ]);
    }
  },
  {
    accessorKey: 'content',
    header: t('schoolFeedback.coachingMonitoring.index.columns.content'),
    cell: ({ row }) => h('p', { class: NOTE_CELL_CLASS, title: row.original.content }, row.original.content)
  },
  {
    accessorKey: 'follow_up',
    header: t('schoolFeedback.coachingMonitoring.index.columns.followUp'),
    cell: ({ row }) => row.original.follow_up
      ? h('p', { class: NOTE_CELL_CLASS, title: row.original.follow_up }, row.original.follow_up)
      : h('span', { class: 'text-slate-400' }, '-')
  },
  {
    id: 'photos',
    header: t('schoolFeedback.coachingMonitoring.index.columns.photos'),
    cell: ({ row }) => row.original.attachments.length
      ? h(Button, {
        variant: 'outline',
        size: 'sm',
        onClick: () => openPhotos(row.original)
      }, () => [h(Images, { class: 'w-4 h-4' }), t('schoolFeedback.coachingMonitoring.index.photoCount', { count: row.original.attachments.length })])
      : h('span', { class: 'text-slate-400' }, '-')
  },
  {
    id: 'actions',
    header: t('schoolFeedback.common.actions'),
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('schoolFeedback.coachingMonitoring.index.view'),
          onClick: () => openDetail(row.original.id)
        }, () => h(Eye, { class: 'w-4 h-4' })),
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon',
          title: t('schoolFeedback.common.edit'),
          onClick: () => handleEdit(row.original.id)
        }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })),
        canDelete.value && h(Button, {
          variant: 'destructive',
          size: 'icon',
          title: t('schoolFeedback.common.delete'),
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

    <BaseTable
      :columns="columns"
      :data="rows"
      :is-loading="isLoading"
    >
      <template #toolbar>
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
                {{ categoryLabel(cat.value, cat.label) }}
              </SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </template>
    </BaseTable>

    <ImagePreviewDialog v-model:open="previewOpen" :images="previewImages" :start-index="previewStart" />
  </div>
</template>
