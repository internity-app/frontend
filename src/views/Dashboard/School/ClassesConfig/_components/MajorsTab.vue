<script setup lang="ts">
import { confirmThen } from '@/lib/confirm';
import { ref, computed, toRef, watch, watchEffect } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import { Badge } from '@/components/ui/badge';
import InfoNote from '@/components/shared/InfoNote.vue';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import FilterContainer from '@/components/shared/FilterContainer.vue';
import SearchInput from '@/components/shared/SearchInput.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '@/components/ui/dialog';
import {
  Table, TableBody, TableCell, TableEmpty, TableHead, TableHeader, TablePagination, TableRow
} from '@/components/ui/table';
import { Plus, Trash2, Edit, Loader2, Save, X } from '@lucide/vue';
import { useSchoolMajorsQuery, useMajorDetailQuery } from '@/hooks/School/Majors/major.queries';
import {
  useCreateMajorMutation,
  useUpdateMajorMutation,
  useDeleteMajorMutation
} from '@/hooks/School/Majors/major.mutations';
import { useSkillProgramOptionsQuery } from '@/hooks/School/SkillPrograms/skillProgram.queries';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { useSupervisorsQuery } from '@/hooks/School/Supervisors/supervisor.queries';
import type { SupervisorFilters } from '@/types/School/Supervisors/supervisor';
import type { Major, CreateMajorPayload } from '@/types/School/Majors/major';

const emit = defineEmits<{
  (e: 'go-to-skill-programs'): void;
}>();

const { t } = useI18n();
const authStore = useAuthStore();
const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination();

const canCreate = computed(() => authStore.hasPermission('classes:create'));
const canUpdate = computed(() => authStore.hasPermission('classes:update'));
const canDelete = computed(() => authStore.hasPermission('classes:delete'));
const filters = ref<{ search: string }>({ search: '' });
const debouncedSearch = useDebounce(toRef(() => String(filters.value.search ?? '')), 400);
watch(debouncedSearch, resetPage);
const queryFilters = computed(() => {
  const f: Record<string, string | number> = { page: pageIndex.value, per_page: perPage.value };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  return f;
});

const hasActiveFilters = computed(() => !!filters.value.search);
const handleResetFilters = () => {
  filters.value = { search: '' };
  resetPage();
};

const { data, isLoading } = useSchoolMajorsQuery(queryFilters);
const items = computed<Major[]>(() => data.value?.data?.data ?? []);
const canReadSkillPrograms = computed(() => authStore.hasPermission('classes:read'));
const { data: skillProgramsData, isLoading: isLoadingSkillPrograms } = useSkillProgramOptionsQuery(canReadSkillPrograms);
const skillProgramOptions = computed(() => skillProgramsData.value?.data ?? []);

const supervisorSearch = ref('');
const supervisorFilters = computed<SupervisorFilters>(() => ({
  per_page: 20,
  permission: 'school-assessments:create',
  search: supervisorSearch.value || undefined
}));
const { data: supervisorsData, isFetching: isFetchingSupervisors } = authStore.hasPermission('school-users:read') ? useSupervisorsQuery(supervisorFilters) : { data: ref(undefined), isFetching: ref(false) };
const { mutate: createMajor, isPending: isCreating } = useCreateMajorMutation();
const { mutate: updateMajor, isPending: isUpdating } = useUpdateMajorMutation();
const { mutate: deleteMajor } = useDeleteMajorMutation();

const supervisorOptions = computed(() => (supervisorsData.value?.data?.data ?? []).map((sv) => ({
  value: sv.id,
  label: `${sv.full_name ?? ''} (${sv.employee_number})`
})));

const isModalOpen = ref(false);
const editingId = ref<number | null>(null);

const schema = computed(() =>
  z.object({
    skill_program_id: z.string().min(1, t('schoolAcademic.classesConfig.majors.validation.skillProgramRequired')),
    code: z.string().trim().min(1, t('schoolAcademic.classesConfig.majors.validation.codeRequired')).max(20, t('schoolAcademic.classesConfig.majors.validation.codeMax')),
    name: z.string().trim().min(1, t('schoolAcademic.classesConfig.majors.validation.nameRequired')).max(100, t('schoolAcademic.classesConfig.majors.validation.nameMax')),
    description: z.string().optional(),
    head_of_major_id: z.string().optional(),
  })
);

const { handleSubmit: submitForm, resetForm, values } = useZodForm({
  schema,
  initialValues: { skill_program_id: '', code: '', name: '', description: '', head_of_major_id: 'none' },
});

const openCreate = () => {
  editingId.value = null;
  resetForm({ values: { skill_program_id: '', code: '', name: '', description: '', head_of_major_id: 'none' } });
  isModalOpen.value = true;
};

const openEdit = (item: Major) => {
  if (editingId.value === item.id && isDetailError.value) refetchDetail();
  editingId.value = item.id;
  isPrefilled.value = false;
  isModalOpen.value = true;
};

const isPrefilled = ref(false);
const { data: detailData, isFetching: isFetchingDetail, isError: isDetailError, refetch: refetchDetail } = useMajorDetailQuery(editingId);
const isLoadingDetail = computed(() => editingId.value !== null && !isPrefilled.value);
watch(() => isDetailError.value && !isFetchingDetail.value, (failed) => {
  if (failed && isLoadingDetail.value) isModalOpen.value = false;
});
watchEffect(() => {
  const item = detailData.value?.data;
  if (isPrefilled.value || isFetchingDetail.value || !item || item.id !== editingId.value) return;
  const resolvedSkillProgramId = item.skill_program_id ?? item.skill_program?.id ?? null;
  resetForm({ values: {
    skill_program_id: resolvedSkillProgramId ? String(resolvedSkillProgramId) : '',
    code: item.code,
    name: item.name,
    description: item.description ?? '',
    head_of_major_id: item.head_of_major ? String(item.head_of_major.id) : 'none',
  } });
  isPrefilled.value = true;
});

const headLabel = computed(() => {
  const head = detailData.value?.data?.head_of_major;
  return head ? `${head.full_name ?? ''} (${head.employee_number})` : '';
});

const goToSkillPrograms = () => {
  isModalOpen.value = false;
  emit('go-to-skill-programs');
};

const handleSubmit = submitForm((formValues) => {
  const headId = formValues.head_of_major_id;
  const payload: CreateMajorPayload = {
    skill_program_id: Number(formValues.skill_program_id),
    code: formValues.code,
    name: formValues.name,
    description: formValues.description?.trim() || null,
    head_of_major_id: headId && headId !== 'none' ? Number(headId) : null,
  };

  if (editingId.value) {
    updateMajor({ id: editingId.value, payload }, {
      onSuccess: () => { isModalOpen.value = false; }
    });
  } else {
    createMajor(payload, {
      onSuccess: () => { isModalOpen.value = false; }
    });
  }
});

const handleDelete = (id: number) => {
  confirmThen({ title: t('ui.confirm.title'), message: t('schoolAcademic.classesConfig.majors.confirmDelete') }, () => deleteMajor(id));
};
</script>

<template>
  <div>
    <div class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div class="mb-4 flex flex-col gap-4">
        <h3 class="text-lg font-bold text-navy-internity">{{ t('schoolAcademic.classesConfig.majors.heading') }}</h3>
        <div class="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div class="min-w-0 flex-1">
            <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
              <SearchInput v-model="filters.search" :placeholder="t('schoolAcademic.classesConfig.majors.searchPlaceholder')" />
            </FilterContainer>
          </div>
          <div v-if="canCreate" class="flex shrink-0 items-center justify-end gap-2">
            <Button variant="navy" @click="openCreate">
              <Plus class="w-4 h-4" />
              {{ t('schoolAcademic.classesConfig.majors.add') }}
            </Button>
          </div>
        </div>
      </div>

      <div class="overflow-hidden rounded-xl border border-slate-200">
        <Table :loading="isLoading">
          <TableHeader>
            <TableRow>
              <TableHead class="text-center">{{ t('schoolAcademic.classesConfig.majors.columns.no') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.classesConfig.majors.columns.code') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.classesConfig.majors.columns.name') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.classesConfig.majors.columns.skillProgram') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.classesConfig.majors.columns.headOfMajor') }}</TableHead>
              <TableHead>{{ t('schoolAcademic.classesConfig.majors.columns.actions') }}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="items.length">
              <TableRow v-for="(row, idx) in items" :key="row.id">
                <TableCell class="text-center">{{ (pageIndex - 1) * perPage + idx + 1 }}</TableCell>
                <TableCell>
                  <Badge variant="neutralSoft" class="font-semibold text-navy-internity">{{ row.code }}</Badge>
                </TableCell>
                <TableCell>
                  <span class="font-semibold text-navy-internity">{{ row.name }}</span>
                </TableCell>
                <TableCell>
                  <span class="text-slate-700">{{ row.skill_program ? `${row.skill_program.code} — ${row.skill_program.name}` : '—' }}</span>
                </TableCell>
                <TableCell>
                  <span class="text-slate-700">{{ row.head_of_major?.full_name || '—' }}</span>
                </TableCell>
                <TableCell>
                  <div class="flex gap-2">
                    <Button
                      v-if="canUpdate"
                      variant="outline"
                      size="icon-sm"
                      :title="t('schoolAcademic.classesConfig.majors.editTitle')"
                      @click="openEdit(row)"
                    >
                      <Edit class="w-4 h-4 text-amber-600" />
                    </Button>
                    <Button
                      v-if="canDelete"
                      variant="destructive"
                      size="icon-sm"
                      :title="t('schoolAcademic.classesConfig.majors.deleteTitle')"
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

    <Dialog :open="isModalOpen" @update:open="isModalOpen = $event">
      <DialogContent class="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{{ editingId ? t('schoolAcademic.classesConfig.majors.editTitle') : t('schoolAcademic.classesConfig.majors.add') }}</DialogTitle>
          <DialogDescription>
            {{ editingId ? t('schoolAcademic.classesConfig.majors.dialog.editDesc') : t('schoolAcademic.classesConfig.majors.dialog.addDesc') }}
          </DialogDescription>
        </DialogHeader>

        <div v-if="isLoadingDetail" class="flex justify-center py-8"><Loader2 class="w-6 h-6 animate-spin text-teal-internity" /></div>
        <form v-else @submit.prevent="handleSubmit" class="space-y-4">
          <InfoNote v-if="!isLoadingSkillPrograms && skillProgramOptions.length === 0" variant="warning">
            <div class="flex flex-col gap-2 items-start">
              <span>{{ t('schoolAcademic.classesConfig.majors.form.skillProgramEmptyHint') }}</span>
              <Button type="button" variant="outline" size="sm" @click="goToSkillPrograms">
                {{ t('schoolAcademic.classesConfig.majors.form.openSkillPrograms') }}
              </Button>
            </div>
          </InfoNote>

          <div class="space-y-2">
            <Label for="mj-skill-program">{{ t('schoolAcademic.classesConfig.majors.form.skillProgram') }} <span class="text-red-500">*</span></Label>
            <Select
              :model-value="values.skill_program_id"
              @update:model-value="(val) => (values.skill_program_id = String(val ?? ''))"
            >
              <SelectTrigger id="mj-skill-program" class="w-full">
                <SelectValue :placeholder="t('schoolAcademic.classesConfig.majors.form.skillProgramPlaceholder')" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem v-for="sp in skillProgramOptions" :key="sp.id" :value="String(sp.id)">
                  {{ sp.code }} — {{ sp.name }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label for="mj-code">{{ t('schoolAcademic.classesConfig.majors.form.code') }} <span class="text-red-500">*</span></Label>
              <Input id="mj-code" :model-value="values.code" @update:model-value="(val) => (values.code = String(val ?? ''))" :placeholder="t('schoolAcademic.classesConfig.majors.form.codePlaceholder')" />
            </div>
            <div class="space-y-2">
              <Label for="mj-name">{{ t('schoolAcademic.classesConfig.majors.form.name') }} <span class="text-red-500">*</span></Label>
              <Input id="mj-name" :model-value="values.name" @update:model-value="(val) => (values.name = String(val ?? ''))" :placeholder="t('schoolAcademic.classesConfig.majors.form.namePlaceholder')" />
            </div>
          </div>

          <div class="space-y-2">
            <Label for="mj-desc">{{ t('schoolAcademic.classesConfig.majors.form.description') }}</Label>
            <Textarea id="mj-desc" :model-value="values.description ?? ''" @update:model-value="(val) => (values.description = String(val ?? ''))" :placeholder="t('schoolAcademic.classesConfig.majors.form.descriptionPlaceholder')" />
          </div>

          <div class="space-y-2">
            <Label for="mj-head">{{ t('schoolAcademic.classesConfig.majors.form.headOfMajor') }}</Label>
            <AsyncSelect
              v-model:search="supervisorSearch"
              :model-value="values.head_of_major_id && values.head_of_major_id !== 'none' ? Number(values.head_of_major_id) : null"
              :options="supervisorOptions"
              :selected-label="headLabel"
              :loading="isFetchingSupervisors"
              :placeholder="t('schoolAcademic.classesConfig.majors.form.headPlaceholder')"
              clearable
              @update:model-value="(val) => (values.head_of_major_id = val === null ? 'none' : String(val))"
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" @click="isModalOpen = false">
              <X class="w-4 h-4" />
              {{ t('common.actions.cancel') }}
            </Button>
            <Button type="submit" variant="navy" :disabled="isCreating || isUpdating">
              <Loader2 v-if="isCreating || isUpdating" class="w-4 h-4 animate-spin" />
              <Save v-else class="w-4 h-4" />
              {{ editingId ? t('common.actions.save') : t('schoolAcademic.classesConfig.majors.submitAdd') }}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  </div>
</template>
