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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { usePlacementFormOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { useCreatePlacementProposalMutation } from '@/hooks/School/PlacementProposals/placementProposal.mutations';
import { FileText, Loader2, Save, X } from 'lucide-vue-next';
import type { CreatePlacementProposalPayload } from '@/types/School/PlacementProposals/placementProposal';

const router = useRouter();
const { t } = useI18n();

const schema = computed(() => toTypedSchema(z.object({
  internship_period_id: z.number({ message: t('schoolPlacement.proposals.form.validation.periodRequired') }).min(1, t('schoolPlacement.proposals.form.validation.periodRequired')),
  company_id: z.number({ message: t('schoolPlacement.proposals.form.validation.companyRequired') }).min(1, t('schoolPlacement.proposals.form.validation.companyRequired')),
  student_ids: z.array(z.number()).min(1, t('schoolPlacement.proposals.form.validation.studentsRequired')),
  proposal_number: z.string().max(100, t('schoolPlacement.proposals.form.validation.numberMax')).nullable().optional(),
  notes: z.string().nullable().optional(),
})));

interface ProposalFormValues {
  internship_period_id: number;
  company_id: number;
  student_ids: number[];
  proposal_number: string | null;
  notes: string | null;
}

const { handleSubmit, setFieldValue, values } = useForm<ProposalFormValues>({
  validationSchema: schema,
  initialValues: { internship_period_id: 0, company_id: 0, student_ids: [], proposal_number: null, notes: null },
});

const { data: formOptions, isLoading: isLoadingOptions } = usePlacementFormOptionsQuery();
const { mutate: createProposal, isPending } = useCreatePlacementProposalMutation();

watch(formOptions, (options) => {
  if (values.internship_period_id) return;
  const activePeriod = options?.data?.internship_periods.find((o) => o.is_active);
  if (activePeriod) setFieldValue('internship_period_id', activePeriod.id);
}, { immediate: true });

const studentSearch = ref('');
const studentOptions = computed(() => (formOptions.value?.data?.available_students ?? []).map((o) => ({
  id: o.id,
  label: [o.student_number, o.name].filter(Boolean).join(' - ') + (o.class_name ? ` (${o.class_name})` : ''),
})));
const visibleStudents = computed(() => {
  const keyword = studentSearch.value.trim().toLowerCase();
  return keyword ? studentOptions.value.filter((o) => o.label.toLowerCase().includes(keyword)) : studentOptions.value;
});

const toggleStudent = (id: number, checked: boolean) => {
  const next = checked ? [...values.student_ids, id] : values.student_ids.filter((x) => x !== id);
  setFieldValue('student_ids', next);
};

const onSubmit = handleSubmit((formValues) => {
  const payload: CreatePlacementProposalPayload = {
    internship_period_id: formValues.internship_period_id,
    company_id: formValues.company_id,
    student_ids: formValues.student_ids,
    proposal_number: formValues.proposal_number?.trim() || null,
    notes: formValues.notes?.trim() || null,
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
            <Select :model-value="toStr(values.company_id)" @update:model-value="(val) => setFieldValue('company_id', Number(val))">
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolPlacement.proposals.form.companyPlaceholder')" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="opt in formOptions?.data?.companies ?? []" :key="opt.id" :value="String(opt.id)">{{ opt.name }}</SelectItem>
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
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="student_ids">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('schoolPlacement.proposals.form.students') }} <span class="text-red-500">*</span></FormLabel>
            <Input v-model="studentSearch" :placeholder="t('schoolPlacement.proposals.form.studentSearch')" />
            <div class="max-h-64 overflow-y-auto rounded-md border divide-y">
              <label v-for="opt in visibleStudents" :key="opt.id" class="flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-slate-50">
                <input
                  type="checkbox"
                  class="size-4 accent-teal-600"
                  :checked="values.student_ids.includes(opt.id)"
                  @change="toggleStudent(opt.id, ($event.target as HTMLInputElement).checked)"
                />
                <span class="text-sm text-slate-700">{{ opt.label }}</span>
              </label>
              <p v-if="visibleStudents.length === 0" class="px-3 py-4 text-sm text-slate-500">{{ t('schoolPlacement.proposals.form.studentsEmpty') }}</p>
            </div>
            <p class="text-xs text-slate-500">{{ t('schoolPlacement.proposals.form.studentsSelected', { count: values.student_ids.length }) }}</p>
            <FormMessage />
          </FormItem>
        </FormField>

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
