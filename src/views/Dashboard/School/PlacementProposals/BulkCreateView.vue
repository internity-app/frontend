<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import * as z from 'zod';
import { toStr } from '@/lib/utils';
import { studentOptionDetails } from '@/lib/display';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import StudentMultiSelect from '@/components/ui/async-select/StudentMultiSelect.vue';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { usePlacementFormOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import { useCreateBulkPlacementProposalMutation } from '@/hooks/School/PlacementProposals/placementProposal.mutations';
import { useAuthStore } from '@/stores/auth';
import { Layers, Loader2, Plus, Save, Trash2, X } from '@lucide/vue';
import type { PickedStudent } from '@/types/School/Placements/placement';
import type { BulkPlacementProposalPayload } from '@/types/School/PlacementProposals/placementProposal';

interface MappingValues {
  company_id: number | null;
  company_label: string;
  major_id: number | null;
  notes: string | null;
  students: PickedStudent[];
}

interface BulkFormValues {
  internship_period_id: number;
  notes: string | null;
  mappings: MappingValues[];
}

const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();
const NONE = 'none';

const schema = computed(() => z.object({
  internship_period_id: z.number({ message: t('schoolPlacement.proposals.form.validation.periodRequired') }).min(1, t('schoolPlacement.proposals.form.validation.periodRequired')),
  notes: z.string().nullable().optional(),
  mappings: z.array(z.object({
    company_id: z.number({ message: t('schoolPlacement.proposals.form.validation.companyRequired') }),
    company_label: z.string(),
    major_id: z.number().nullable(),
    notes: z.string().nullable().optional(),
    students: z.array(z.object({ id: z.number(), label: z.string(), majorId: z.number().nullable().optional() })).min(1, t('schoolPlacement.proposals.form.validation.studentsRequired')),
  })).min(1, t('schoolPlacement.bulk.validation.mappingsMin')),
}));

const defaultMajorId = authStore.user?.profile?.major_id ?? null;
const emptyMapping = (): MappingValues => ({ company_id: null, company_label: '', major_id: defaultMajorId, notes: null, students: [] });

const { handleSubmit, setFieldValue, values, errors } = useForm<BulkFormValues>({
  validationSchema: schema,
  initialValues: { internship_period_id: 0, notes: null, mappings: [emptyMapping()] },
});

const canReadMajors = authStore.hasPermission('classes:read');
const { data: majorsData } = canReadMajors ? useSchoolMajorsListQuery() : { data: ref(undefined) };
const majorOptions = computed(() => majorsData.value?.data?.data ?? []);

const studentSearch = ref('');
const companySearch = ref('');
const optionParams = computed(() => ({
  student_search: studentSearch.value || undefined,
  company_search: companySearch.value || undefined,
}));
const { data: formOptions, isLoading: isLoadingOptions, isFetching: isFetchingOptions } = usePlacementFormOptionsQuery(undefined, optionParams);
const { mutate: createBulk, isPending } = useCreateBulkPlacementProposalMutation();

watch(formOptions, (options) => {
  if (values.internship_period_id) return;
  const activePeriod = options?.data?.internship_periods.find((o) => o.is_active);
  if (activePeriod) setFieldValue('internship_period_id', activePeriod.id);
}, { immediate: true });

const studentOptions = computed(() => (formOptions.value?.data?.available_students ?? []).map((o) => ({
  value: o.id,
  label: o.name || '-',
  details: studentOptionDetails({ nis: o.student_number, className: o.class_name }),
  majorId: o.major_id,
})));
const companyOptions = computed(() => (formOptions.value?.data?.companies ?? []).map((o) => ({ value: o.id, label: o.name })));

const updateMapping = (index: number, patch: Partial<MappingValues>) => {
  setFieldValue('mappings', values.mappings.map((m, i) => (i === index ? { ...m, ...patch } : m)));
};

const changeMajor = (index: number, val: unknown) => {
  const majorId = val === NONE ? null : Number(val);
  const mapping = values.mappings[index];
  const students = majorId === null ? mapping.students : mapping.students.filter((s) => s.majorId === majorId);
  updateMapping(index, { major_id: majorId, students });
};

const addMapping = () => setFieldValue('mappings', [...values.mappings, emptyMapping()]);
const removeMapping = (index: number) => setFieldValue('mappings', values.mappings.filter((_, i) => i !== index));

const usedStudentIds = (index: number) => values.mappings.flatMap((m, i) => (i === index ? [] : m.students.map((s) => s.id)));

const fieldError = (index: number, field: string) => (errors.value as Record<string, string | undefined>)[`mappings[${index}].${field}`];
const mappingsError = computed(() => (errors.value as Record<string, string | undefined>).mappings);

const onSubmit = handleSubmit((formValues) => {
  const payload: BulkPlacementProposalPayload = {
    internship_period_id: formValues.internship_period_id,
    notes: formValues.notes?.trim() || null,
    mappings: formValues.mappings.map((m) => ({
      company_id: m.company_id as number,
      major_id: m.major_id,
      notes: m.notes?.trim() || null,
      student_ids: m.students.map((s) => s.id),
    })),
  };
  createBulk(payload, { onSuccess: () => router.push({ name: 'school.placement-proposals' }) });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolPlacement.bulk.proposals.title')"
      :subtitle="t('schoolPlacement.bulk.proposals.subtitle')"
      backUrl="/dashboard/school/placement-proposals"
      :icon="Layers"
    />

    <div v-if="isLoadingOptions" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <form v-else class="space-y-6" @submit.prevent="onSubmit">
      <div class="bg-white rounded-md border shadow-sm p-6 grid grid-cols-1 gap-6">
        <FormField name="internship_period_id">
          <FormItem>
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

        <FormField v-slot="{ componentField }" name="notes">
          <FormItem>
            <FormLabel>{{ t('schoolPlacement.proposals.form.notes') }}</FormLabel>
            <FormControl>
              <Textarea v-bind="componentField" rows="3" :placeholder="t('schoolPlacement.proposals.form.notesPlaceholder')" />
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
            <Label>{{ t('schoolPlacement.proposals.form.company') }} <span class="text-red-500">*</span></Label>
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

          <div v-if="canReadMajors" class="space-y-2">
            <Label>{{ t('schoolPlacement.proposals.form.major') }}</Label>
            <Select :model-value="mapping.major_id ? toStr(mapping.major_id) : NONE" @update:model-value="(val) => changeMajor(index, val)">
              <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem :value="NONE">{{ t('schoolPlacement.proposals.form.majorNone') }}</SelectItem>
                <SelectItem v-for="opt in majorOptions" :key="opt.id" :value="String(opt.id)">{{ opt.name }}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div class="space-y-2 md:col-span-2">
            <Label>{{ t('schoolPlacement.proposals.form.students') }} <span class="text-red-500">*</span></Label>
            <StudentMultiSelect
              v-model:search="studentSearch"
              :model-value="mapping.students"
              :options="studentOptions"
              :exclude-ids="usedStudentIds(index)"
              :major-id="mapping.major_id"
              :loading="isFetchingOptions"
              :placeholder="t('schoolPlacement.proposals.form.studentSearch')"
              @update:model-value="(picked) => updateMapping(index, { students: picked })"
            />
            <p v-if="fieldError(index, 'students')" class="text-sm text-destructive">{{ fieldError(index, 'students') }}</p>
          </div>

          <div class="space-y-2 md:col-span-2">
            <Label>{{ t('schoolPlacement.bulk.mappingNotes') }}</Label>
            <Textarea :model-value="mapping.notes ?? ''" rows="2" :placeholder="t('schoolPlacement.proposals.form.notesPlaceholder')" @update:model-value="(val) => updateMapping(index, { notes: String(val) || null })" />
          </div>
        </div>
      </div>

      <p v-if="mappingsError" class="text-sm text-destructive">{{ mappingsError }}</p>

      <div class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <Button type="button" variant="outline" @click="addMapping">
          <Plus class="w-4 h-4" />
          {{ t('schoolPlacement.bulk.addCompany') }}
        </Button>
        <div class="flex justify-end gap-3">
          <Button type="button" variant="outline" @click="router.push({ name: 'school.placement-proposals' })">
            <X class="w-4 h-4" />
            {{ t('common.actions.cancel') }}
          </Button>
          <Button type="submit" variant="navy" :disabled="isPending">
            <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
            <Save v-else class="w-4 h-4" />
            {{ t('schoolPlacement.bulk.proposals.submit') }}
          </Button>
        </div>
      </div>
    </form>
  </div>
</template>
