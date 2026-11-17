<script setup lang="ts">
import { confirmThen } from '@/lib/confirm';
import { h, ref, computed, toRef, watch, watchEffect } from 'vue';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import { Badge } from '@/components/ui/badge';
import InfoNote from '@/components/ui/InfoNote.vue';
import { useForm } from 'vee-validate';
import * as z from 'zod';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import SearchInput from '@/components/ui/SearchInput.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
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
import type { ColumnDef } from '@tanstack/vue-table';
import type { Major, CreateMajorPayload } from '@/types/School/Majors/major';

const emit = defineEmits<{
  (e: 'go-to-skill-programs'): void;
}>();

const { t } = useI18n();
const authStore = useAuthStore();
const { pageIndex, perPage, resetPage, handlePageChange } = usePagination();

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
const canReadSkillPrograms = computed(() => authStore.hasPermission('classes:read'));
const { data: skillProgramsData, isLoading: isLoadingSkillPrograms } = useSkillProgramOptionsQuery(canReadSkillPrograms);
const skillProgramOptions = computed(() => skillProgramsData.value?.data ?? []);

/**
 * Store/UpdateMajorRequest: kepala program wajib punya izin school-assessments:create.
 */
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

const { handleSubmit: submitForm, errors, resetForm, values, setFieldValue } = useForm({
  validationSchema: schema,
  initialValues: { skill_program_id: '', code: '', name: '', description: '', head_of_major_id: 'none' },
});

const openCreate = () => {
  editingId.value = null;
  resetForm({ values: { skill_program_id: '', code: '', name: '', description: '', head_of_major_id: 'none' } });
  isModalOpen.value = true;
};

const openEdit = (item: Major) => {
  editingId.value = item.id;
  isPrefilled.value = false;
  isModalOpen.value = true;
};

const isPrefilled = ref(false);
const { data: detailData, isFetching: isFetchingDetail } = useMajorDetailQuery(editingId);
const isLoadingDetail = computed(() => editingId.value !== null && !isPrefilled.value);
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

const columns = computed<ColumnDef<Major>[]>(() => [
  {
    id: 'no',
    header: () => h('div', { class: 'text-center' }, t('schoolAcademic.classesConfig.majors.columns.no')),
    cell: ({ row }) => {
      const index = (pageIndex.value - 1) * perPage.value + row.index + 1;
      return h('div', { class: 'text-center' }, index);
    },
  },
  {
    accessorKey: 'code',
    header: t('schoolAcademic.classesConfig.majors.columns.code'),
    cell: ({ row }) => h(Badge, { variant: 'neutralSoft', class: 'font-semibold text-navy-internity' }, () => row.original.code)
  },
  {
    accessorKey: 'name',
    header: t('schoolAcademic.classesConfig.majors.columns.name'),
    cell: ({ row }) => h('span', { class: 'font-semibold text-navy-internity' }, row.original.name)
  },
  {
    id: 'skill_program',
    header: t('schoolAcademic.classesConfig.majors.columns.skillProgram'),
    cell: ({ row }) => {
      const sp = row.original.skill_program;
      return h('span', { class: 'text-slate-700' }, sp ? `${sp.code} — ${sp.name}` : '—');
    }
  },
  {
    id: 'head_of_major',
    header: t('schoolAcademic.classesConfig.majors.columns.headOfMajor'),
    cell: ({ row }) => h('span', { class: 'text-slate-700' },
      row.original.head_of_major?.full_name || '—'
    )
  },
  {
    id: 'actions',
    header: t('schoolAcademic.classesConfig.majors.columns.actions'),
    cell: ({ row }) => {
      return h('div', { class: 'flex gap-2' }, [
        canUpdate.value && h(Button, {
          variant: 'outline',
          size: 'icon-sm',
          title: t('schoolAcademic.classesConfig.majors.editTitle'),
          onClick: () => openEdit(row.original)
        }, () => h(Edit, { class: 'w-4 h-4 text-amber-600' })),
        canDelete.value && h(Button, {
          variant: 'destructive',
          size: 'icon-sm',
          title: t('schoolAcademic.classesConfig.majors.deleteTitle'),
          onClick: () => handleDelete(row.original.id)
        }, () => h(Trash2, { class: 'w-4 h-4' }))
      ]);
    }
  }
]);
</script>

<template>
  <div>
    <BaseTable
      :title="t('schoolAcademic.classesConfig.majors.heading')"
      :columns="columns"
      :data="data?.data?.data || []"
      :is-loading="isLoading"
      :page-index="pageIndex"
      :page-count="data?.data?.meta?.last_page || 1"
      :total-data="data?.data?.meta?.total"
      :per-page="perPage"
      :can-previous-page="pageIndex > 1"
      :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
      @update:page-index="handlePageChange"
    >
      <template #toolbar>
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <SearchInput v-model="filters.search" :placeholder="t('schoolAcademic.classesConfig.majors.searchPlaceholder')" />
        </FilterContainer>
      </template>
      <template v-if="canCreate" #actions>
        <Button variant="navy" @click="openCreate">
          <Plus class="w-4 h-4" />
          {{ t('schoolAcademic.classesConfig.majors.add') }}
        </Button>
      </template>
    </BaseTable>

    <Dialog :open="isModalOpen" @update:open="isModalOpen = $event">
      <DialogContent class="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{{ editingId ? t('schoolAcademic.classesConfig.majors.editTitle') : t('schoolAcademic.classesConfig.majors.add') }}</DialogTitle>
          <DialogDescription>
            {{ editingId ? t('schoolAcademic.classesConfig.majors.dialog.editDesc') : t('schoolAcademic.classesConfig.majors.dialog.addDesc') }}
          </DialogDescription>
        </DialogHeader>

        <div v-if="isLoadingDetail" class="flex justify-center py-8"><Loader2 class="w-6 h-6 animate-spin text-teal-600" /></div>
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
              @update:model-value="(val) => setFieldValue('skill_program_id', String(val ?? ''))"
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
            <p v-if="errors.skill_program_id" class="text-xs text-red-500">{{ errors.skill_program_id }}</p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="space-y-2">
              <Label for="mj-code">{{ t('schoolAcademic.classesConfig.majors.form.code') }} <span class="text-red-500">*</span></Label>
              <Input id="mj-code" :model-value="values.code" @update:model-value="(val) => setFieldValue('code', String(val ?? ''))" :placeholder="t('schoolAcademic.classesConfig.majors.form.codePlaceholder')" />
              <p v-if="errors.code" class="text-xs text-red-500">{{ errors.code }}</p>
            </div>
            <div class="space-y-2">
              <Label for="mj-name">{{ t('schoolAcademic.classesConfig.majors.form.name') }} <span class="text-red-500">*</span></Label>
              <Input id="mj-name" :model-value="values.name" @update:model-value="(val) => setFieldValue('name', String(val ?? ''))" :placeholder="t('schoolAcademic.classesConfig.majors.form.namePlaceholder')" />
              <p v-if="errors.name" class="text-xs text-red-500">{{ errors.name }}</p>
            </div>
          </div>

          <div class="space-y-2">
            <Label for="mj-desc">{{ t('schoolAcademic.classesConfig.majors.form.description') }}</Label>
            <Textarea id="mj-desc" :model-value="values.description ?? ''" @update:model-value="(val) => setFieldValue('description', String(val ?? ''))" :placeholder="t('schoolAcademic.classesConfig.majors.form.descriptionPlaceholder')" />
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
              @update:model-value="(val) => setFieldValue('head_of_major_id', val === null ? 'none' : String(val))"
            />
            <p v-if="errors.head_of_major_id" class="text-xs text-red-500">{{ errors.head_of_major_id }}</p>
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
