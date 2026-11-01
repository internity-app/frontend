<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { toStr } from '@/lib/utils';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { usePlacementFormOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { useBranchesQuery } from '@/hooks/Company/Branches/branch.queries';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import { useAuthStore } from '@/stores/auth';
import { useCreatePlacementProposalMutation } from '@/hooks/School/PlacementProposals/placementProposal.mutations';
import { FileText, Loader2, Paperclip, Save, X } from 'lucide-vue-next';
import type { CreatePlacementProposalPayload } from '@/types/School/PlacementProposals/placementProposal';

/** Mengikuti StorePlacementProposalRequest di backend: mimes:pdf,jpg,jpeg,png, max:10240 (KB). */
const MAX_LETTER_SIZE = 10 * 1024 * 1024;

const router = useRouter();
const { t } = useI18n();

const schema = computed(() => toTypedSchema(z.object({
  internship_period_id: z.number({ message: t('schoolPlacement.proposals.form.validation.periodRequired') }).min(1, t('schoolPlacement.proposals.form.validation.periodRequired')),
  company_id: z.number({ message: t('schoolPlacement.proposals.form.validation.companyRequired') }).min(1, t('schoolPlacement.proposals.form.validation.companyRequired')),
  company_branch_id: z.number().nullable(),
  major_id: z.number().nullable(),
  student_ids: z.array(z.number()).min(1, t('schoolPlacement.proposals.form.validation.studentsRequired')),
  proposal_number: z.string().max(100, t('schoolPlacement.proposals.form.validation.numberMax')).nullable().optional(),
  notes: z.string().nullable().optional(),
})));

interface ProposalFormValues {
  internship_period_id: number;
  company_id: number;
  company_branch_id: number | null;
  major_id: number | null;
  student_ids: number[];
  proposal_number: string | null;
  notes: string | null;
}

const { handleSubmit, setFieldValue, values } = useForm<ProposalFormValues>({
  validationSchema: schema,
  initialValues: { internship_period_id: 0, company_id: 0, company_branch_id: null, major_id: null, student_ids: [], proposal_number: null, notes: null },
});

const NONE = 'none';
const authStore = useAuthStore();

/**
 * Cabang dari `company/branches` (company-branches:read) dan jurusan dari daftar jurusan (classes:read).
 */
const canReadBranches = computed(() => authStore.hasPermission('company-branches:read'));
const branchFilters = computed(() => ({ company_id: values.company_id, per_page: 100 }));
const hasCompany = computed(() => values.company_id > 0);
const { data: branchesData } = canReadBranches.value ? useBranchesQuery(branchFilters, hasCompany) : { data: ref(undefined) };
const branchOptions = computed(() => branchesData.value?.data?.data ?? []);
const { data: majorsData } = authStore.hasPermission('classes:read') ? useSchoolMajorsListQuery() : { data: ref(undefined) };
const majorOptions = computed(() => majorsData.value?.data?.data ?? []);

const onCompanyChange = (val: unknown) => {
  setFieldValue('company_id', Number(val));
  setFieldValue('company_branch_id', null);
};

const studentSearch = ref('');
const companySearch = ref('');
const optionParams = computed(() => ({
  student_search: studentSearch.value || undefined,
  company_search: companySearch.value || undefined,
}));
const { data: formOptions, isLoading: isLoadingOptions, isFetching: isFetchingOptions } = usePlacementFormOptionsQuery(undefined, optionParams);
const { mutate: createProposal, isPending } = useCreatePlacementProposalMutation();

watch(formOptions, (options) => {
  if (values.internship_period_id) return;
  const activePeriod = options?.data?.internship_periods.find((o) => o.is_active);
  if (activePeriod) setFieldValue('internship_period_id', activePeriod.id);
}, { immediate: true });

const companyOptions = computed(() => (formOptions.value?.data?.companies ?? []).map((o) => ({ value: o.id, label: o.name })));
const companyLabel = ref('');

interface PickedStudent {
  id: number;
  label: string;
}

const pickedStudents = ref<PickedStudent[]>([]);
const studentOptions = computed(() => (formOptions.value?.data?.available_students ?? [])
  .filter((o) => !values.student_ids.includes(o.id))
  .map((o) => ({
    value: o.id,
    label: [o.student_number, o.name].filter(Boolean).join(' - ') + (o.class_name ? ` (${o.class_name})` : ''),
  })));

const addStudent = (val: string | number | null) => {
  const picked = studentOptions.value.find((o) => o.value === val);
  if (!picked) return;
  pickedStudents.value = [...pickedStudents.value, { id: Number(picked.value), label: picked.label ?? '' }];
  setFieldValue('student_ids', pickedStudents.value.map((s) => s.id));
};

const removeStudent = (id: number) => {
  pickedStudents.value = pickedStudents.value.filter((s) => s.id !== id);
  setFieldValue('student_ids', pickedStudents.value.map((s) => s.id));
};

const letterFile = ref<File | null>(null);
const letterError = ref<string | null>(null);

const onLetterPicked = (event: Event) => {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0] ?? null;
  target.value = '';
  if (!file) return;
  if (!/\.(pdf|jpe?g|png)$/i.test(file.name)) {
    letterError.value = t('schoolPlacement.proposals.detail.letterInvalidFormat');
    return;
  }
  if (file.size > MAX_LETTER_SIZE) {
    letterError.value = t('schoolPlacement.proposals.detail.letterTooLarge');
    return;
  }
  letterError.value = null;
  letterFile.value = file;
};

const onSubmit = handleSubmit((formValues) => {
  const payload: CreatePlacementProposalPayload = {
    internship_period_id: formValues.internship_period_id,
    company_id: formValues.company_id,
    company_branch_id: formValues.company_branch_id,
    major_id: formValues.major_id,
    student_ids: formValues.student_ids,
    proposal_number: formValues.proposal_number?.trim() || null,
    notes: formValues.notes?.trim() || null,
    letter_file: letterFile.value,
  };
  createProposal(payload, {
    onSuccess: (res) => router.push({ name: 'school.placement-proposals.detail', params: { id: res.data.id } }),
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolPlacement.proposals.create.title')"
      :subtitle="t('schoolPlacement.proposals.create.subtitle')"
      backUrl="/dashboard/school/placement-proposals"
      :icon="FileText"
    />

    <div v-if="isLoadingOptions" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <form v-else class="bg-white rounded-md border shadow-sm p-6 space-y-6" @submit.prevent="onSubmit">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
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

        <FormField name="company_id">
          <FormItem>
            <FormLabel>{{ t('schoolPlacement.proposals.form.company') }} <span class="text-red-500">*</span></FormLabel>
            <AsyncSelect
              v-model:search="companySearch"
              :model-value="values.company_id || null"
              :options="companyOptions"
              :selected-label="companyLabel"
              :loading="isFetchingOptions"
              :placeholder="t('schoolPlacement.proposals.form.companyPlaceholder')"
              @update:model-value="(val) => { companyLabel = companyOptions.find((o) => o.value === val)?.label ?? ''; onCompanyChange(val ?? 0); }"
            />
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-if="canReadBranches" name="company_branch_id">
          <FormItem>
            <FormLabel>{{ t('schoolPlacement.proposals.form.branch') }}</FormLabel>
            <Select
              :model-value="values.company_branch_id ? toStr(values.company_branch_id) : NONE"
              :disabled="branchOptions.length === 0"
              @update:model-value="(val) => setFieldValue('company_branch_id', val === NONE ? null : Number(val))"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem :value="NONE">{{ t('schoolPlacement.proposals.form.branchNone') }}</SelectItem>
                <SelectItem v-for="opt in branchOptions" :key="opt.id" :value="String(opt.id)">{{ opt.name }}</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-if="authStore.hasPermission('classes:read')" name="major_id">
          <FormItem>
            <FormLabel>{{ t('schoolPlacement.proposals.form.major') }}</FormLabel>
            <Select
              :model-value="values.major_id ? toStr(values.major_id) : NONE"
              @update:model-value="(val) => setFieldValue('major_id', val === NONE ? null : Number(val))"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem :value="NONE">{{ t('schoolPlacement.proposals.form.majorNone') }}</SelectItem>
                <SelectItem v-for="opt in majorOptions" :key="opt.id" :value="String(opt.id)">{{ opt.name }}</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="proposal_number">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('schoolPlacement.proposals.form.number') }}</FormLabel>
            <FormControl>
              <Input v-bind="componentField" :placeholder="t('schoolPlacement.proposals.form.numberPlaceholder')" />
            </FormControl>
            <p class="text-xs text-slate-500">{{ t('schoolPlacement.proposals.form.numberHint') }}</p>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="student_ids">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('schoolPlacement.proposals.form.students') }} <span class="text-red-500">*</span></FormLabel>
            <AsyncSelect
              v-model:search="studentSearch"
              :model-value="null"
              :options="studentOptions"
              :loading="isFetchingOptions"
              :placeholder="t('schoolPlacement.proposals.form.studentSearch')"
              @update:model-value="addStudent"
            />
            <div v-if="pickedStudents.length > 0" class="flex flex-wrap gap-2">
              <Badge v-for="student in pickedStudents" :key="student.id" variant="tealOutline" class="gap-2 py-1">
                {{ student.label }}
                <button type="button" :aria-label="t('common.actions.delete')" @click="removeStudent(student.id)">
                  <X class="w-3 h-3" />
                </button>
              </Badge>
            </div>
            <p class="text-xs text-slate-500">{{ t('schoolPlacement.proposals.form.studentsSelected', { count: values.student_ids.length }) }}</p>
            <FormMessage />
          </FormItem>
        </FormField>

        <div class="md:col-span-2 space-y-2">
          <Label>{{ t('schoolPlacement.proposals.form.letter') }}</Label>
          <div class="flex flex-wrap items-center gap-3">
            <input id="proposal-letter" type="file" accept=".pdf,.jpg,.jpeg,.png" class="hidden" @change="onLetterPicked" />
            <Button type="button" variant="outline" size="sm" as-child>
              <label for="proposal-letter" class="cursor-pointer">
                <Paperclip class="w-4 h-4" />
                {{ letterFile ? t('schoolPlacement.proposals.form.letterChange') : t('schoolPlacement.proposals.form.letterChoose') }}
              </label>
            </Button>
            <span v-if="letterFile" class="text-sm text-slate-600">{{ letterFile.name }}</span>
          </div>
          <p class="text-xs text-slate-500">{{ t('schoolPlacement.proposals.form.letterHint') }}</p>
          <p v-if="letterError" class="text-sm text-destructive">{{ letterError }}</p>
        </div>

        <FormField v-slot="{ componentField }" name="notes">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('schoolPlacement.proposals.form.notes') }}</FormLabel>
            <FormControl>
              <Textarea v-bind="componentField" rows="3" :placeholder="t('schoolPlacement.proposals.form.notesPlaceholder')" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <div class="pt-4 flex justify-end gap-3 border-t border-slate-100">
        <Button type="button" variant="outline" @click="router.push('/dashboard/school/placement-proposals')">
          <X class="w-4 h-4" />
          {{ t('common.actions.cancel') }}
        </Button>
        <Button type="submit" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <Save v-else class="w-4 h-4" />
          {{ t('schoolPlacement.proposals.create.submit') }}
        </Button>
      </div>
    </form>
  </div>
</template>
