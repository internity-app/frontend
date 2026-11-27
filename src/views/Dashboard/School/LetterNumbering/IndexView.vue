<script setup lang="ts">
import { confirmThen } from '@/lib/confirm';
import { ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { formatDate } from '@/lib/date';
import { useAuthStore } from '@/lib/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { useLetterNumberingFormatsQuery } from '@/hooks/School/LetterNumbering/letterNumbering.queries';
import { useDeleteLetterNumberingFormatMutation } from '@/hooks/School/LetterNumbering/letterNumbering.mutations';
import { LETTER_DOCUMENT_TYPES } from '@/types/School/LetterNumbering/letterNumbering';
import { Hash, Plus, Trash2, Edit } from '@lucide/vue';
import type { LetterDocumentType, LetterNumberingFormat, LetterNumberingFormatFilters } from '@/types/School/LetterNumbering/letterNumbering';

const { t, te } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('letter-numbering-formats:create'));
const canUpdate = computed(() => authStore.hasPermission('letter-numbering-formats:update'));
const canDelete = computed(() => authStore.hasPermission('letter-numbering-formats:delete'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const search = ref('');
const filterType = ref<'all' | LetterDocumentType>('all');
const filterStatus = ref<'all' | 'active' | 'inactive'>('all');
const debouncedSearch = useDebounce(search, 400);

const typeLabel = (type: string) => (te(`schoolLetterNumbering.type.${type}`) ? t(`schoolLetterNumbering.type.${type}`) : type);
const periodLabel = (period: string) => (te(`schoolLetterNumbering.resetPeriod.${period}`) ? t(`schoolLetterNumbering.resetPeriod.${period}`) : period);

const queryFilters = computed<LetterNumberingFormatFilters>(() => {
  const f: LetterNumberingFormatFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filterType.value !== 'all') f.document_type = filterType.value;
  if (filterStatus.value !== 'all') f.is_active = filterStatus.value === 'active';
  return f;
});

watch([debouncedSearch, filterType, filterStatus], resetPage);

const { data, isLoading } = useLetterNumberingFormatsQuery(queryFilters);
const { mutate: deleteFormat } = useDeleteLetterNumberingFormatMutation();
const items = computed<LetterNumberingFormat[]>(() => data.value?.data?.data ?? []);

const hasActiveFilters = computed(() => search.value.trim() !== '' || filterType.value !== 'all' || filterStatus.value !== 'all');

const handleResetFilters = () => {
  search.value = '';
  filterType.value = 'all';
  filterStatus.value = 'all';
  resetPage();
};

const handleDelete = (id: number) => {
  confirmThen({ title: t('ui.confirm.title'), message: t('schoolLetterNumbering.index.deleteMessage') }, () => deleteFormat(id));
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolLetterNumbering.index.title')"
      :subtitle="t('schoolLetterNumbering.index.subtitle')"
      :icon="Hash"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'school.letter-numbering-formats.create' })">
          <Plus class="w-4 h-4" />
          {{ t('schoolLetterNumbering.index.add') }}
        </Button>
      </template>
    </PageHeader>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Input v-model="search" :placeholder="t('schoolLetterNumbering.index.searchPlaceholder')" />
          <Select v-model="filterType">
            <SelectTrigger>
              <SelectValue :placeholder="t('schoolLetterNumbering.index.typePlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolLetterNumbering.index.allTypes') }}</SelectItem>
              <SelectItem v-for="type in LETTER_DOCUMENT_TYPES" :key="type" :value="type">{{ typeLabel(type) }}</SelectItem>
            </SelectContent>
          </Select>
          <Select v-model="filterStatus">
            <SelectTrigger>
              <SelectValue :placeholder="t('schoolLetterNumbering.index.statusPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolLetterNumbering.index.allStatuses') }}</SelectItem>
              <SelectItem value="active">{{ t('schoolLetterNumbering.status.active') }}</SelectItem>
              <SelectItem value="inactive">{{ t('schoolLetterNumbering.status.inactive') }}</SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('schoolLetterNumbering.index.columns.number') }}</TableHead>
              <TableHead>{{ t('schoolLetterNumbering.index.columns.name') }}</TableHead>
              <TableHead>{{ t('schoolLetterNumbering.index.columns.type') }}</TableHead>
              <TableHead>{{ t('schoolLetterNumbering.index.columns.pattern') }}</TableHead>
              <TableHead>{{ t('schoolLetterNumbering.index.columns.resetPeriod') }}</TableHead>
              <TableHead>{{ t('schoolLetterNumbering.index.columns.counter') }}</TableHead>
              <TableHead>{{ t('schoolLetterNumbering.index.columns.lastIssued') }}</TableHead>
              <TableHead>{{ t('schoolLetterNumbering.index.columns.status') }}</TableHead>
              <TableHead>{{ t('schoolLetterNumbering.index.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <span class="font-medium">{{ row.name }}</span>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary">{{ typeLabel(row.document_type) }}</Badge>
                </TableCell>
                <TableCell>
                  <code class="text-xs">{{ row.format_pattern }}</code>
                </TableCell>
                <TableCell>{{ periodLabel(row.counter_reset_period) }}</TableCell>
                <TableCell>{{ row.current_counter }}</TableCell>
                <TableCell>{{ row.last_issued_date ? formatDate(row.last_issued_date) : '-' }}</TableCell>
                <TableCell>
                  <Badge :variant="row.is_active ? 'success' : 'secondary'">
                    {{ t(`schoolLetterNumbering.status.${row.is_active ? 'active' : 'inactive'}`) }}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      v-if="canUpdate"
                      variant="outline"
                      size="icon"
                      :title="t('schoolLetterNumbering.index.edit')"
                      @click="router.push({ name: 'school.letter-numbering-formats.edit', params: { id: row.id } })"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canDelete"
                      variant="destructive"
                      size="icon"
                      :title="t('schoolLetterNumbering.index.delete')"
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
  </div>
</template>
