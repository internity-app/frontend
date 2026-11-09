<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import * as z from 'zod';
import { toStr } from '@/lib/utils';
import { studentOptionDetails } from '@/lib/display';
import { refinePlacementTarget } from '@/lib/placementRules';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { DateInput } from '@/components/ui/date-input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import StudentMultiSelect from '@/components/ui/async-select/StudentMultiSelect.vue';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { usePlacementFormOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { useCreateBulkPlacementMutation } from '@/hooks/School/Placements/placement.mutations';
import { FileText, Layers, Loader2, Plus, Save, Trash2, X } from '@lucide/vue';
import { PLACEMENT_TYPE_OPTIONS } from '@/types/School/Placements/placement';
import type { PickedStudent, PlacementBulkPayload, PlacementStatus, PlacementType } from '@/types/School/Placements/placement';

interface MappingValues {
  placement_type: PlacementType;
  company_id: number | null;
  company_label: string;
  school_supervisor_id: number | null;
  supervisor_label: string;
  default_work_schedule_id: number | null;
  students: PickedStudent[];
}

interface BulkFormValues {
  internship_period_id: number;
  start_date: string;
  end_date: string;
  notes: string | null;
  mappings: MappingValues[];
}

const router = useRouter();
const { t } = useI18n();

const mappingSchema = computed(() => z.object({
  placement_type: z.enum(['Industry', 'School']),
  company_id: z.number().nullable(),
  company_label: z.string(),
  school_supervisor_id: z.number({ message: t('schoolPlacement.placements.form.validation.supervisorRequired') }),
  supervisor_label: z.string(),
  default_work_schedule_id: z.number().nullable(),
  students: z.array(z.object({ id: z.number(), label: z.string() })).min(1, t('schoolPlacement.proposals.form.validation.studentsRequired')),
}).superRefine(refinePlacementTarget));

const schema = computed(() => z.object({
  internship_period_id: z.number({ message: t('schoolPlacement.placements.form.validation.periodRequired') }).min(1, t('schoolPlacement.placements.form.validation.periodRequired')),
  start_date: z.string().min(1, t('schoolPlacement.placements.form.validation.startDateRequired')),
  end_date: z.string().min(1, t('schoolPlacement.placements.form.validation.endDateRequired')),
  notes: z.string().nullable().optional(),
  mappings: z.array(mappingSchema.value).min(1, t('schoolPlacement.bulk.validation.mappingsMin')),
}).refine((data) => !data.start_date || !data.end_date || data.end_date >= data.start_date, {
  path: ['end_date'],
  message: t('schoolPlacement.placements.form.validation.endBeforeStart'),
}));

const emptyMapping = (): MappingValues => ({
  placement_type: 'Industry',
  company_id: null,
  company_label: '',
  school_supervisor_id: null,
  supervisor_label: '',
  default_work_schedule_id: null,
  students: [],
});

const { handleSubmit, setFieldValue, values, errors } = useForm<BulkFormValues>({
  validationSchema: schema,
  initialValues: { internship_period_id: 0, start_date: '', end_date: '', notes: null, mappings: [emptyMapping()] },
});

const studentSearch = ref('');
const companySearch = ref('');
const supervisorSearch = ref('');
const optionParams = computed(() => ({
  student_search: studentSearch.value || undefined,
  company_search: companySearch.value || undefined,
  supervisor_search: supervisorSearch.value || undefined,
}));
const { data: formOptions, isLoading: isLoadingOptions, isFetching: isFetchingOptions } = usePlacementFormOptionsQuery(undefined, optionParams);
const { mutate: createBulk, isPending } = useCreateBulkPlacementMutation();

watch(formOptions, (options) => {
  if (values.internship_period_id) return;
  const activePeriod = options?.data?.internship_periods.find((o) => o.is_active);
  if (activePeriod) setFieldValue('internship_period_id', activePeriod.id);
}, { immediate: true });

const studentOptions = computed(() => (formOptions.value?.data?.available_students ?? []).map((o) => ({
  value: o.id,
  label: o.name || '-',
  details: studentOptionDetails({ nis: o.student_number, className: o.class_name }),
})));
const companyOptions = computed(() => (formOptions.value?.data?.companies ?? []).map((o) => ({ value: o.id, label: o.name })));
const supervisorOptions = computed(() => (formOptions.value?.data?.supervisors ?? []).map((o) => ({
  value: o.id,
  label: [o.employee_number, o.name].filter(Boolean).join(' - '),
})));
const workScheduleOptions = computed(() => (formOptions.value?.data?.work_schedules ?? []).map((o) => ({
  id: o.id,
  label: `${o.name} (${o.work_start_time.slice(0, 5)} - ${o.work_end_time.slice(0, 5)})`,
})));

const updateMapping = (index: number, patch: Partial<MappingValues>) => {
  setFieldValue('mappings', values.mappings.map((m, i) => (i === index ? { ...m, ...patch } : m)));
};

const addMapping = () => setFieldValue('mappings', [...values.mappings, emptyMapping()]);
const removeMapping = (index: number) => setFieldValue('mappings', values.mappings.filter((_, i) => i !== index));

const onTypeChange = (index: number, type: PlacementType) => {
  updateMapping(index, type === 'Industry'
    ? { placement_type: type, default_work_schedule_id: null }
    : { placement_type: type, company_id: null, company_label: '' });
};

const usedStudentIds = (index: number) => values.mappings.flatMap((m, i) => (i === index ? [] : m.students.map((s) => s.id)));

const fieldError = (index: number, field: string) => (errors.value as Record<string, string | undefined>)[`mappings[${index}].${field}`];
const mappingsError = computed(() => (errors.value as Record<string, string | undefined>).mappings);

const submitForm = (status: PlacementStatus) => handleSubmit((formValues) => {
  const payload: PlacementBulkPayload = {
    status,
    internship_period_id: formValues.internship_period_id,
    start_date: formValues.start_date,
    end_date: formValues.end_date,
    notes: formValues.notes?.trim() || null,
    mappings: formValues.mappings.map((m) => ({
      placement_type: m.placement_type,
      company_id: m.placement_type === 'Industry' ? m.company_id : null,
      school_supervisor_id: m.school_supervisor_id as number,
      default_work_schedule_id: m.placement_type === 'School' ? m.default_work_schedule_id : null,
      student_ids: m.students.map((s) => s.id),
    })),
  };
  createBulk(payload, { onSuccess: () => router.push({ name: 'school.placements' }) });
})();
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolPlacement.bulk.placements.title')"
      :subtitle="t('schoolPlacement.bulk.placements.subtitle')"
      backUrl="/dashboard/school/placements"
      :icon="Layers"
    />

    <div v-if="isLoadingOptions" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <form v-else class="space-y-6" @submit.prevent="submitForm('Pending')">
      <div class="bg-white rounded-md border shadow-sm p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField name="internship_period_id">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('schoolPlacement.proposals.form.period') }} <span class="text-red-500">*</span></FormLabel>
            <Select :model-value="toStr(values.internship_period_id)" @update:model-value="(val) => setFieldValue('internship_period_id', Number(val))">
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolPlacement.proposals.form.periodPlaceholder')" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="opt in formOptions?.data?.internship_periods ?? []" :key="opt.id" :value="String(opt.id)">{{ opt.name }}</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="start_date">
          <FormItem>
            <FormLabel>{{ t('schoolPlacement.placements.form.startDate') }}</FormLabel>
            <FormControl>
              <DateInput v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="end_date">
          <FormItem>
            <FormLabel>{{ t('schoolPlacement.placements.form.endDate') }}</FormLabel>
            <FormControl>
              <DateInput v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="notes">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('schoolPlacement.placements.form.notes') }}</FormLabel>
            <FormControl>
              <Textarea v-bind="componentField" rows="3" :placeholder="t('schoolPlacement.placements.form.notesPlaceholder')" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <div
        v-for="(mapping, index) in values.mappings"
        :key="index"
        class="bg-white rounded-md border shadow-sm p-6 space-y-4"
      >
        <div class="flex items-center justify-between border-b pb-2">
          <h3 class="text-lg font-bold text-slate-800">{{ t('schoolPlacement.bulk.mappingTitle', { number: index + 1 }) }}</h3>
          <Button v-if="values.mappings.length > 1" type="button" variant="destructive" size="icon" :title="t('schoolPlacement.bulk.removeMapping')" @click="removeMapping(index)">
            <Trash2 class="w-4 h-4" />
          </Button>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="space-y-2">
            <Label>{{ t('schoolPlacement.placements.form.placementType') }}</Label>
            <Select :model-value="mapping.placement_type" @update:model-value="(val) => onTypeChange(index, String(val) as PlacementType)">
              <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem v-for="opt in PLACEMENT_TYPE_OPTIONS" :key="opt.value" :value="opt.value">
                  {{ t(`schoolPlacement.placements.type.${opt.value}.label`) }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div v-if="mapping.placement_type === 'Industry'" class="space-y-2">
            <Label>{{ t('schoolPlacement.placements.form.company') }}</Label>
            <AsyncSelect
              v-model:search="companySearch"
              :model-value="mapping.company_id"
              :options="companyOptions"
              :selected-label="mapping.company_label"
              :loading="isFetchingOptions"
              :placeholder="t('schoolPlacement.proposals.form.companyPlaceholder')"
              @update:model-value="(val) => updateMapping(index, { company_id: val === null ? null : Number(val), company_label: companyOptions.find((o) => o.value === val)?.label ?? '' })"
            />
            <p v-if="fieldError(index, 'company_id')" class="text-sm text-destructive">{{ fieldError(index, 'company_id') }}</p>
          </div>

          <div v-else class="space-y-2">
            <Label>{{ t('schoolPlacement.placements.form.workSchedule') }}</Label>
            <Select :model-value="toStr(mapping.default_work_schedule_id)" @update:model-value="(val) => updateMapping(index, { default_work_schedule_id: Number(val) })">
              <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolPlacement.placements.form.workSchedulePlaceholder')" /></SelectTrigger>
              <SelectContent>
                <SelectItem v-for="opt in workScheduleOptions" :key="opt.id" :value="String(opt.id)">{{ opt.label }}</SelectItem>
              </SelectContent>
            </Select>
            <p v-if="fieldError(index, 'default_work_schedule_id')" class="text-sm text-destructive">{{ fieldError(index, 'default_work_schedule_id') }}</p>
          </div>

          <div class="space-y-2 md:col-span-2">
            <Label>{{ t('schoolPlacement.placements.form.supervisor') }}</Label>
            <AsyncSelect
              v-model:search="supervisorSearch"
              :model-value="mapping.school_supervisor_id"
              :options="supervisorOptions"
              :selected-label="mapping.supervisor_label"
              :loading="isFetchingOptions"
              :placeholder="t('schoolPlacement.placements.form.supervisorPlaceholder')"
              @update:model-value="(val) => updateMapping(index, { school_supervisor_id: val === null ? null : Number(val), supervisor_label: supervisorOptions.find((o) => o.value === val)?.label ?? '' })"
            />
            <p v-if="fieldError(index, 'school_supervisor_id')" class="text-sm text-destructive">{{ fieldError(index, 'school_supervisor_id') }}</p>
          </div>

          <div class="space-y-2 md:col-span-2">
            <Label>{{ t('schoolPlacement.proposals.form.students') }} <span class="text-red-500">*</span></Label>
            <StudentMultiSelect
              v-model:search="studentSearch"
              :model-value="mapping.students"
              :options="studentOptions"
              :exclude-ids="usedStudentIds(index)"
              :loading="isFetchingOptions"
              :placeholder="t('schoolPlacement.proposals.form.studentSearch')"
              @update:model-value="(picked) => updateMapping(index, { students: picked })"
            />
            <p v-if="fieldError(index, 'students')" class="text-sm text-destructive">{{ fieldError(index, 'students') }}</p>
          </div>
        </div>
      </div>

      <p v-if="mappingsError" class="text-sm text-destructive">{{ mappingsError }}</p>

      <div class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <Button type="button" variant="outline" @click="addMapping">
          <Plus class="w-4 h-4" />
          {{ t('schoolPlacement.bulk.addMapping') }}
        </Button>
        <div class="flex flex-col gap-3 md:flex-row md:items-center md:justify-end">
          <p class="text-xs text-slate-500 md:mr-auto">{{ t('schoolPlacement.placements.form.statusHintCreate') }}</p>
          <Button type="button" variant="outline" @click="router.push({ name: 'school.placements' })">
            <X class="w-4 h-4" />
            {{ t('common.actions.cancel') }}
          </Button>
          <Button type="button" variant="outline" :disabled="isPending" @click="submitForm('Draft')">
            <FileText class="w-4 h-4" />
            {{ t('schoolPlacement.placements.form.saveAsDraft') }}
          </Button>
          <Button type="submit" variant="navy" :disabled="isPending">
            <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
            <Save v-else class="w-4 h-4" />
            {{ t('schoolPlacement.placements.form.submit') }}
          </Button>
        </div>
      </div>
    </form>
  </div>
</template>
