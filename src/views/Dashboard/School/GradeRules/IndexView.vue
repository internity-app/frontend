<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useDebounce } from '@vueuse/core';
import { useAuthStore } from '@/lib/stores/auth';
import PageHeader from '@/components/shared/PageHeader.vue';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TableRow
} from '@/components/ui/table';
import { useGradeRulesQuery } from '@/hooks/School/GradeRules/gradeRule.queries';
import { useDeleteGradeRuleMutation } from '@/hooks/School/GradeRules/gradeRule.mutations';
import { FileSignature, Plus, Edit, Trash2 } from '@lucide/vue';
import { confirmThen } from '@/lib/confirm';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const canCreate = computed(() => authStore.hasPermission('grade-rules:create'));
const canUpdate = computed(() => authStore.hasPermission('grade-rules:update'));
const canDelete = computed(() => authStore.hasPermission('grade-rules:delete'));
const search = ref('');
const debouncedSearch = useDebounce(search, 400);

const { data, isLoading } = useGradeRulesQuery();
const { mutate: deleteGradeRule, isPending: isDeleting } = useDeleteGradeRuleMutation();

const filteredRules = computed(() => {
  const rules = data.value?.data ?? [];
  const q = debouncedSearch.value.trim().toLowerCase();
  if (!q) return rules;
  return rules.filter((r) => r.predicate.toLowerCase().includes(q) || (r.description ?? '').toLowerCase().includes(q));
});

const hasActiveFilters = computed(() => search.value.trim() !== '');

const handleResetFilters = () => {
  search.value = '';
};

const handleEdit = (id: number) => {
  router.push({ name: 'school.grade-rules.edit', params: { id } });
};

const handleDelete = (id: number) => {
  confirmThen({
    title: t('schoolAcademic.gradeRules.index.confirmTitle'),
    message: t('schoolAcademic.gradeRules.index.confirmDelete')
  }, () => deleteGradeRule(id));
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolAcademic.gradeRules.index.title')"
      :subtitle="t('schoolAcademic.gradeRules.index.subtitle')"
      :icon="FileSignature"
    >
      <template #action>
        <Button v-if="canCreate" variant="navy" @click="router.push({ name: 'school.grade-rules.create' })">
          <Plus class="w-4 h-4 " /> {{ t('schoolAcademic.gradeRules.index.add') }}
        </Button>
      </template>
    </PageHeader>

    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4">
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Input
            v-model="search"
            :placeholder="t('schoolAcademic.gradeRules.index.searchPlaceholder')"
          />
        </FilterContainer>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('schoolAcademic.gradeRules.index.columns.no') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.gradeRules.index.columns.predicate') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.gradeRules.index.columns.scoreRange') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.gradeRules.index.columns.description') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.gradeRules.index.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="filteredRules.length">
              <TableRow v-for="(row, idx) in filteredRules" :key="row.id">
                <TableCell class="text-center">{{ idx + 1 }}</TableCell>
                <TableCell>
                  <span class="font-bold text-navy-internity">{{ row.predicate }}</span>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary">{{ row.min_score }} - {{ row.max_score }}</Badge>
                </TableCell>
                <TableCell>
                  <span class="text-sm text-slate-500">{{ row.description || '-' }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      v-if="canUpdate"
                      variant="outline"
                      size="icon"
                      :title="t('common.actions.edit')"
                      @click="handleEdit(row.id)"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canDelete"
                      variant="destructive"
                      size="icon"
                      :title="t('common.actions.delete')"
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
    </div>
  </div>
</template>
