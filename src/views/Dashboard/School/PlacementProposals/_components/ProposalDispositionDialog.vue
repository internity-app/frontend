<script setup lang="ts">
import { computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { DateInput } from '@/components/ui/date-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { usePlacementFormOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { useUpdateProposalDispositionMutation } from '@/hooks/School/PlacementProposals/placementProposal.mutations';
import { useAuthStore } from '@/stores/auth';
import { toStr } from '@/lib/utils';
import { Check, Loader2, X } from 'lucide-vue-next';
import type { ProposalDecision, ProposalStudent } from '@/types/School/PlacementProposals/placementProposal';

const props = defineProps<{
  open: boolean;
  decision: ProposalDecision;
  entry: ProposalStudent | null;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const { t } = useI18n();
const authStore = useAuthStore();

const isAccept = computed(() => props.decision === 'Accepted');
const AUTO = 'auto';

const schema = computed(() => toTypedSchema(z.object({
  notes: z.string().max(2000, t('schoolPlacement.proposals.disposition.validation.notesMax')),
  school_supervisor_id: z.number().nullable(),
  school_assessment_template_id: z.number().nullable(),
  default_work_schedule_id: z.number().nullable(),
  start_date: z.string(),
  end_date: z.string(),
}).refine(
  (v) => !v.start_date || !v.end_date || v.end_date >= v.start_date,
  { message: t('schoolPlacement.proposals.disposition.validation.endBeforeStart'), path: ['end_date'] },
)));

interface DispositionFormValues {
  notes: string;
  school_supervisor_id: number | null;
  school_assessment_template_id: number | null;
  default_work_schedule_id: number | null;
  start_date: string;
  end_date: string;
}

const { handleSubmit, setFieldValue, resetForm, values } = useForm<DispositionFormValues>({
  validationSchema: schema,
  initialValues: { notes: '', school_supervisor_id: null, school_assessment_template_id: null, default_work_schedule_id: null, start_date: '', end_date: '' },
});

watch(() => props.open, (isOpen) => {
  if (isOpen) resetForm();
});

/**
 * Endpoint form-options hanya untuk izin placements:create, jadi hanya dimuat saat dialog terima dibuka oleh pemilik izin itu.
 */
const optionsEnabled = computed(() => props.open && isAccept.value && authStore.hasPermission('placements:create'));
const { data: formOptions } = usePlacementFormOptionsQuery(optionsEnabled);

const supervisorOptions = computed(() => (formOptions.value?.data?.supervisors ?? []).map((o) => ({
  id: o.id,
  label: [o.employee_number, o.name].filter(Boolean).join(' - '),
})));

const studentMajorId = computed(() => props.entry?.student?.class?.major_id ?? null);
const templateOptions = computed(() => (formOptions.value?.data?.assessment_templates ?? [])
  .filter((o) => studentMajorId.value === null || o.major_id === studentMajorId.value));

const workScheduleOptions = computed(() => (formOptions.value?.data?.work_schedules ?? []).map((o) => ({
  id: o.id,
  label: `${o.name} (${o.work_start_time.slice(0, 5)} - ${o.work_end_time.slice(0, 5)})`,
})));

const { mutate: updateDisposition, isPending } = useUpdateProposalDispositionMutation();

const onSubmit = handleSubmit((formValues) => {
  if (!props.entry) return;
  const notes = formValues.notes.trim() || null;
  const payload = isAccept.value
    ? {
        status: props.decision,
        notes,
        school_supervisor_id: formValues.school_supervisor_id,
        school_assessment_template_id: formValues.school_assessment_template_id,
        default_work_schedule_id: formValues.default_work_schedule_id,
        start_date: formValues.start_date || null,
        end_date: formValues.end_date || null,
      }
    : { status: props.decision, notes };

  updateDisposition({ studentEntryId: props.entry.id, payload }, { onSuccess: () => emit('update:open', false) });
});
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{{ isAccept ? t('schoolPlacement.proposals.disposition.acceptTitle') : t('schoolPlacement.proposals.disposition.rejectTitle') }}</DialogTitle>
        <DialogDescription>
          {{ entry?.student?.user?.full_name || '-' }}<template v-if="entry?.student?.student_number"> &middot; {{ entry.student.student_number }}</template>
        </DialogDescription>
      </DialogHeader>

      <form id="proposal-disposition-form" class="space-y-4" @submit.prevent="onSubmit">
        <template v-if="isAccept">
          <FormField name="school_supervisor_id">
            <FormItem>
              <FormLabel>{{ t('schoolPlacement.proposals.disposition.supervisor') }}</FormLabel>
              <Select
                :model-value="values.school_supervisor_id ? toStr(values.school_supervisor_id) : AUTO"
                @update:model-value="(val) => setFieldValue('school_supervisor_id', val === AUTO ? null : Number(val))"
              >
                <FormControl>
                  <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem :value="AUTO">{{ t('schoolPlacement.proposals.disposition.supervisorAuto') }}</SelectItem>
                  <SelectItem v-for="opt in supervisorOptions" :key="opt.id" :value="String(opt.id)">{{ opt.label }}</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField name="school_assessment_template_id">
            <FormItem>
              <FormLabel>{{ t('schoolPlacement.proposals.disposition.template') }}</FormLabel>
              <Select
                :model-value="values.school_assessment_template_id ? toStr(values.school_assessment_template_id) : AUTO"
                @update:model-value="(val) => setFieldValue('school_assessment_template_id', val === AUTO ? null : Number(val))"
              >
                <FormControl>
                  <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem :value="AUTO">{{ t('schoolPlacement.proposals.disposition.templateNone') }}</SelectItem>
                  <SelectItem v-for="opt in templateOptions" :key="opt.id" :value="String(opt.id)">{{ opt.name }}</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField name="default_work_schedule_id">
            <FormItem>
              <FormLabel>{{ t('schoolPlacement.proposals.disposition.workSchedule') }}</FormLabel>
              <Select
                :model-value="values.default_work_schedule_id ? toStr(values.default_work_schedule_id) : AUTO"
                @update:model-value="(val) => setFieldValue('default_work_schedule_id', val === AUTO ? null : Number(val))"
              >
                <FormControl>
                  <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem :value="AUTO">{{ t('schoolPlacement.proposals.disposition.workScheduleNone') }}</SelectItem>
                  <SelectItem v-for="opt in workScheduleOptions" :key="opt.id" :value="String(opt.id)">{{ opt.label }}</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          </FormField>

          <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField v-slot="{ componentField }" name="start_date">
              <FormItem>
                <FormLabel>{{ t('schoolPlacement.proposals.disposition.startDate') }}</FormLabel>
                <FormControl>
                  <DateInput v-bind="componentField" />
                </FormControl>
                <FormMessage />
              </FormItem>
            </FormField>

            <FormField v-slot="{ componentField }" name="end_date">
              <FormItem>
                <FormLabel>{{ t('schoolPlacement.proposals.disposition.endDate') }}</FormLabel>
                <FormControl>
                  <DateInput v-bind="componentField" />
                </FormControl>
                <FormMessage />
              </FormItem>
            </FormField>
          </div>
          <p class="text-xs text-slate-500">{{ t('schoolPlacement.proposals.disposition.autoHint') }}</p>
        </template>

        <FormField v-slot="{ componentField }" name="notes">
          <FormItem>
            <FormLabel>{{ t('schoolPlacement.proposals.disposition.notes') }}</FormLabel>
            <FormControl>
              <Textarea v-bind="componentField" rows="3" :placeholder="t('schoolPlacement.proposals.disposition.notesPlaceholder')" />
            </FormControl>
            <FormDescription v-if="!isAccept">{{ t('schoolPlacement.proposals.disposition.rejectHint') }}</FormDescription>
            <FormMessage />
          </FormItem>
        </FormField>
      </form>

      <DialogFooter>
        <Button type="button" variant="outline" @click="emit('update:open', false)">
          <X class="w-4 h-4" />
          {{ t('common.actions.cancel') }}
        </Button>
        <Button type="submit" form="proposal-disposition-form" :variant="isAccept ? 'success' : 'destructive'" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <Check v-else class="w-4 h-4" />
          {{ isAccept ? t('schoolPlacement.proposals.disposition.acceptSubmit') : t('schoolPlacement.proposals.disposition.rejectSubmit') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
