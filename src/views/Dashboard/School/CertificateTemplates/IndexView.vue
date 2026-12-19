<script setup lang="ts">
import { confirmThen } from '@/lib/confirm';
import { ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { formatDateTime } from '@/lib/date';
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
import { useCertificateTemplatesQuery } from '@/hooks/School/CertificateTemplates/certificateTemplate.queries';
import { useDeleteCertificateTemplateMutation, useActivateCertificateTemplateMutation, useDuplicateCertificateTemplateMutation } from '@/hooks/School/CertificateTemplates/certificateTemplate.mutations';
import { Award, CheckCircle2, CopyPlus, Edit, Plus, Trash2 } from '@lucide/vue';
import type { CertificateTemplate, CertificateTemplateFilters } from '@/types/School/CertificateTemplates/certificateTemplate';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('certificate-templates:create'));
const canUpdate = computed(() => authStore.hasPermission('certificate-templates:update'));
const canDelete = computed(() => authStore.hasPermission('certificate-templates:delete'));

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();
const search = ref('');
const filterStatus = ref<'all' | 'active' | 'inactive'>('all');
const debouncedSearch = useDebounce(search, 400);

const queryFilters = computed<CertificateTemplateFilters>(() => {
  const f: CertificateTemplateFilters = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  if (filterStatus.value !== 'all') f.is_active = filterStatus.value === 'active';
  return f;
});

watch([debouncedSearch, filterStatus], resetPage);

const { data, isLoading } = useCertificateTemplatesQuery(queryFilters);
const { mutate: deleteTemplate } = useDeleteCertificateTemplateMutation();
const { mutate: activateTemplate } = useActivateCertificateTemplateMutation();
const { mutate: duplicateTemplate } = useDuplicateCertificateTemplateMutation();
const items = computed<CertificateTemplate[]>(() => data.value?.data?.data ?? []);

const hasActiveFilters = computed(() => search.value.trim() !== '' || filterStatus.value !== 'all');

const handleResetFilters = () => {
  search.value = '';
  filterStatus.value = 'all';
  resetPage();
};

const handleDelete = (id: number) => {
  confirmThen({ title: t('ui.confirm.title'), message: t('schoolCertificateTemplates.index.deleteMessage') }, () => deleteTemplate(id));
};

const handleActivate = (id: number) => {
  confirmThen({ title: t('ui.confirm.title'), message: t('schoolCertificateTemplates.index.activateMessage'), confirmText: t('schoolCertificateTemplates.index.activate'), variant: 'navy' }, () => activateTemplate(id));
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolCertificateTemplates.index.title')"
      :subtitle="t('schoolCertificateTemplates.index.subtitle')"
      :icon="Award"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'school.certificate-templates.create' })">
          <Plus class="w-4 h-4" />
          {{ t('schoolCertificateTemplates.index.add') }}
        </Button>
      </template>
    </PageHeader>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Input v-model="search" :placeholder="t('schoolCertificateTemplates.index.searchPlaceholder')" />
          <Select v-model="filterStatus">
            <SelectTrigger>
              <SelectValue :placeholder="t('schoolCertificateTemplates.index.statusPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolCertificateTemplates.index.allStatuses') }}</SelectItem>
              <SelectItem value="active">{{ t('schoolCertificateTemplates.status.active') }}</SelectItem>
              <SelectItem value="inactive">{{ t('schoolCertificateTemplates.status.inactive') }}</SelectItem>
            </SelectContent>
          </Select>
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('schoolCertificateTemplates.index.columns.number') }}</TableHead>
              <TableHead>{{ t('schoolCertificateTemplates.index.columns.title') }}</TableHead>
              <TableHead>{{ t('schoolCertificateTemplates.index.columns.canvas') }}</TableHead>
              <TableHead>{{ t('schoolCertificateTemplates.index.columns.status') }}</TableHead>
              <TableHead>{{ t('schoolCertificateTemplates.index.columns.createdBy') }}</TableHead>
              <TableHead>{{ t('schoolCertificateTemplates.index.columns.updatedAt') }}</TableHead>
              <TableHead>{{ t('schoolCertificateTemplates.index.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <div>
                    <div class="font-medium">{{ row.title }}</div>
                    <div v-if="row.description" class="text-xs text-muted-foreground">{{ row.description }}</div>
                  </div>
                </TableCell>
                <TableCell>
                  <div>
                    <div>{{ row.paper_size }} &middot; {{ t(`schoolCertificateTemplates.form.orientations.${row.orientation}`) }}</div>
                    <div class="text-xs text-muted-foreground">{{ row.canvas_width }} x {{ row.canvas_height }}</div>
                  </div>
                </TableCell>
                <TableCell>
                  <Badge :variant="row.is_active ? 'success' : 'secondary'">
                    {{ t(`schoolCertificateTemplates.status.${row.is_active ? 'active' : 'inactive'}`) }}
                  </Badge>
                </TableCell>
                <TableCell>{{ row.created_by_user?.full_name ?? '-' }}</TableCell>
                <TableCell>{{ formatDateTime(row.updated_at) }}</TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      v-if="canUpdate && !row.is_active"
                      variant="outline"
                      size="icon"
                      :title="t('schoolCertificateTemplates.index.activate')"
                      @click="handleActivate(row.id)"
                    >
                      <CheckCircle2 class="w-4 h-4 text-teal-internity" />
                    </Button>
                    <Button
                      v-if="canCreate"
                      variant="outline"
                      size="icon"
                      :title="t('schoolCertificateTemplates.index.duplicate')"
                      @click="duplicateTemplate(row.id)"
                    >
                      <CopyPlus class="w-4 h-4 text-slate-600" />
                    </Button>
                    <Button
                      v-if="canUpdate"
                      variant="outline"
                      size="icon"
                      :title="t('schoolCertificateTemplates.index.edit')"
                      @click="router.push({ name: 'school.certificate-templates.edit', params: { id: row.id } })"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canDelete"
                      variant="destructive"
                      size="icon"
                      :title="t('schoolCertificateTemplates.index.delete')"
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
