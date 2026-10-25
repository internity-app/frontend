<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import AcademicPeriodFilter from '@/components/ui/AcademicPeriodFilter.vue';
import { useSchoolClassesQuery } from '@/hooks/School/Classes/schoolClass.queries';
import { useExportAlumniArchiveMutation } from '@/hooks/School/TracerStudy/tracerStudy.mutations';
import { Archive, Loader2, X } from 'lucide-vue-next';
import type { FilterOptions } from '@/types/School/Placements/placement';
import type { AlumniArchiveExportPayload } from '@/types/School/TracerStudy/tracerStudy';

interface MajorOption {
  id: number;
  name: string;
}

const { t } = useI18n();

const props = defineProps<{
  open: boolean;
  filterOptions?: FilterOptions;
  majors: MajorOption[];
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const schema = computed(() => toTypedSchema(z.object({
  academic_year_id: z.number().optional(),
  internship_period_id: z.number().optional(),
  major_id: z.number().optional(),
  class_id: z.number().optional(),
  include_certificates: z.boolean(),
  include_reports: z.boolean(),
}).refine((v) => v.include_certificates || v.include_reports, {
  message: t('schoolPeople.tracerStudy.archive.minOne'),
  path: ['include_certificates'],
})));

const { handleSubmit, setFieldValue, values, errors, resetForm } = useForm({
  validationSchema: schema,
  initialValues: {
    academic_year_id: undefined,
    internship_period_id: undefined,
    major_id: undefined,
    class_id: undefined,
    include_certificates: true,
    include_reports: true,
  }
});

const classSearch = ref('');
const classFilters = computed<Record<string, string | number>>(() => {
  const f: Record<string, string | number> = { per_page: 20 };
  if (values.major_id) f.major_id = values.major_id;
  if (classSearch.value) f.search = classSearch.value;
  return f;
});
const { data: classesData, isFetching: isFetchingClasses } = useSchoolClassesQuery(classFilters);
const classOptions = computed(() => (classesData.value?.data?.data ?? []).map((c) => ({ value: c.id, label: c.name })));

const toModel = (id: number | undefined) => (id ? String(id) : 'all');

const onMajorChange = (val: unknown) => {
  setFieldValue('major_id', val === 'all' ? undefined : Number(val));
  setFieldValue('class_id', undefined);
};

const onClassChange = (val: string | number | null) => {
  setFieldValue('class_id', val === null ? undefined : Number(val));
};

const { mutate: exportArchive, isPending } = useExportAlumniArchiveMutation();

const onSubmit = handleSubmit((formValues) => {
  const payload: AlumniArchiveExportPayload = {
    include_certificates: formValues.include_certificates,
    include_reports: formValues.include_reports,
  };
  if (formValues.academic_year_id) payload.academic_year_id = formValues.academic_year_id;
  if (formValues.internship_period_id) payload.internship_period_id = formValues.internship_period_id;
  if (formValues.major_id) payload.major_id = formValues.major_id;
  if (formValues.class_id) payload.class_id = formValues.class_id;

  exportArchive(payload, {
    onSuccess: () => emit('update:open', false)
  });
});

watch(() => props.open, (isOpen) => {
  if (!isOpen) resetForm();
});
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-xl">
      <DialogHeader>
        <DialogTitle class="flex items-center gap-2">
          <Archive class="w-5 h-5 text-teal-600" />
          {{ t('schoolPeople.tracerStudy.archive.title') }}
        </DialogTitle>
        <DialogDescription>
          {{ t('schoolPeople.tracerStudy.archive.description') }}
        </DialogDescription>
      </DialogHeader>

      <form class="space-y-4 py-2" @submit.prevent="onSubmit">
        <AcademicPeriodFilter
          :academic-years="filterOptions?.academic_years || []"
          :periods="filterOptions?.internship_periods || []"
          :academic-year-id="values.academic_year_id"
          :period-id="values.internship_period_id"
          @update:academic-year-id="(v) => setFieldValue('academic_year_id', v)"
          @update:period-id="(v) => setFieldValue('internship_period_id', v)"
        />

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select :model-value="toModel(values.major_id)" @update:model-value="onMajorChange">
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolPeople.tracerStudy.archive.major')" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{{ t('schoolPeople.tracerStudy.archive.allMajors') }}</SelectItem>
              <SelectItem v-for="m in majors" :key="m.id" :value="String(m.id)">{{ m.name }}</SelectItem>
            </SelectContent>
          </Select>

          <AsyncSelect
            v-model:search="classSearch"
            :model-value="values.class_id ?? null"
            :options="classOptions"
            :loading="isFetchingClasses"
            :placeholder="t('schoolPeople.tracerStudy.archive.class')"
            clearable
            @update:model-value="onClassChange"
          />
        </div>

        <div class="space-y-3 rounded-md border border-slate-200 p-4">
          <div class="flex items-center gap-2">
            <input
              id="include_certificates"
              type="checkbox"
              class="size-4 accent-teal-600"
              :checked="values.include_certificates"
              @change="setFieldValue('include_certificates', ($event.target as HTMLInputElement).checked)"
            />
            <Label for="include_certificates">{{ t('schoolPeople.tracerStudy.archive.certificates') }}</Label>
          </div>
          <div class="flex items-center gap-2">
            <input
              id="include_reports"
              type="checkbox"
              class="size-4 accent-teal-600"
              :checked="values.include_reports"
              @change="setFieldValue('include_reports', ($event.target as HTMLInputElement).checked)"
            />
            <Label for="include_reports">{{ t('schoolPeople.tracerStudy.archive.reports') }}</Label>
          </div>
          <p v-if="errors.include_certificates" class="text-sm text-red-600">{{ errors.include_certificates }}</p>
        </div>

        <DialogFooter class="gap-2">
          <Button type="button" variant="outline" :disabled="isPending" @click="emit('update:open', false)">
            <X class="w-4 h-4" />
            {{ t('schoolPeople.shared.cancel') }}
          </Button>
          <Button type="submit" variant="navy" :disabled="isPending">
            <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
            <Archive v-else class="w-4 h-4 " />
            {{ t('schoolPeople.tracerStudy.archive.submit') }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
