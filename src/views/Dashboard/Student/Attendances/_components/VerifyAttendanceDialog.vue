<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useMasterSignatureQuery } from '@/hooks/Authentication/settings.queries';
import { useAuthStore } from '@/lib/stores/auth';
import { useBulkVerifyAttendanceMutation, useVerifyAttendanceMutation } from '@/hooks/Student/Attendances/attendance.mutations';
import { CheckCheck, Loader2, TriangleAlert, X } from '@lucide/vue';
import type { BulkResult } from '@/types/api';
import type { Attendance, AttendanceVerificationStatus } from '@/types/Student/Attendances/attendance';
import { formatDateWithWeekday } from '@/lib/date';

const props = withDefaults(defineProps<{
  open: boolean;
  attendance: Attendance | null;
  bulkIds?: number[];
}>(), { bulkIds: () => [] });

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
  (e: 'verified', result: BulkResult | null): void;
}>();

const { t } = useI18n();

const isBulk = computed(() => props.bulkIds.length > 0);

const decisions = computed<Array<{ value: AttendanceVerificationStatus; label: string; description: string }>>(() => [
  { value: 'Approved', label: t('studentAttendance.attendances.verifyDialog.approve'), description: t('studentAttendance.attendances.verifyDialog.approveDescription') },
  { value: 'Rejected', label: t('studentAttendance.attendances.verifyDialog.reject'), description: t('studentAttendance.attendances.verifyDialog.rejectDescription') },
]);

const needsCheckout = computed(() => !!props.attendance?.check_in_at && !props.attendance?.check_out_at);

const schema = computed(() => z.object({
  verification_status: z.enum(['Approved', 'Rejected'], {
    error: (issue) => (issue.input === undefined
      ? t('studentAttendance.attendances.verifyDialog.validation.decisionRequired')
      : t('studentAttendance.attendances.verifyDialog.validation.decisionRequired')),
  }),
  is_overtime: z.enum(['yes', 'no']),
  check_out_time: z.string().regex(/^(\d{2}:\d{2})?$/, t('studentAttendance.attendances.verifyDialog.validation.timeInvalid')),
  notes: z.string().max(2000, t('studentAttendance.attendances.verifyDialog.validation.notesMax')),
}).superRefine((val, ctx) => {
  if (!isBulk.value && needsCheckout.value && val.verification_status === 'Approved' && val.check_out_time.trim() === '') {
    ctx.addIssue({
      code: 'custom',
      path: ['check_out_time'],
      message: t('studentAttendance.attendances.verifyDialog.validation.checkOutRequired'),
    });
  }
}));

interface VerifyFormValues {
  verification_status: 'Approved' | 'Rejected' | undefined;
  is_overtime: 'yes' | 'no';
  check_out_time: string;
  notes: string;
}

const { handleSubmit, resetForm, values } = useZodForm<VerifyFormValues>({
  schema,
  initialValues: { verification_status: undefined, is_overtime: 'no', check_out_time: '', notes: '' },
});

const canReadSignature = useAuthStore().hasPermission('auth:read');
const { data: signatureUrl } = canReadSignature ? useMasterSignatureQuery() : { data: ref(undefined) };
const missingSignature = computed(() => canReadSignature && values.verification_status === 'Approved' && !signatureUrl.value);

const { mutate: verifyAttendance, isPending: isVerifying } = useVerifyAttendanceMutation();
const { mutate: bulkVerify, isPending: isBulkVerifying } = useBulkVerifyAttendanceMutation();
const isPending = computed(() => isVerifying.value || isBulkVerifying.value);

watch(() => props.open, (isOpen) => {
  if (!isOpen) return;
  resetForm({
    values: {
      verification_status: undefined,
      is_overtime: props.attendance?.is_overtime || props.attendance?.is_overtime_candidate ? 'yes' : 'no',
      check_out_time: '',
      notes: props.attendance?.notes ?? '',
    },
  });
});

const onSubmit = handleSubmit((formValues) => {
  if (!formValues.verification_status) return;

  if (isBulk.value) {
    const notes = formValues.notes.trim() || null;
    bulkVerify(
      { attendance_ids: props.bulkIds, verification_status: formValues.verification_status, notes },
      { onSuccess: (res) => { emit('update:open', false); emit('verified', res.data); } }
    );
    return;
  }

  if (!props.attendance) return;
  const approved = formValues.verification_status === 'Approved';

  verifyAttendance(
    {
      id: props.attendance.id,
      payload: {
        verification_status: formValues.verification_status,
        is_overtime: approved && formValues.is_overtime === 'yes',
        notes: formValues.notes.trim() || null,
        check_out_time: approved && needsCheckout.value && formValues.check_out_time ? formValues.check_out_time : null,
      },
    },
    { onSuccess: () => emit('update:open', false) }
  );
});
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{{ t('studentAttendance.attendances.verifyDialog.title') }}</DialogTitle>
        <DialogDescription v-if="isBulk">
          {{ t('studentAttendance.attendances.verifyDialog.bulkDescription', { count: bulkIds.length }) }}
        </DialogDescription>
        <DialogDescription v-else>
          {{ attendance?.internship_placement?.student?.full_name || t('studentAttendance.attendances.verifyDialog.studentFallback') }} &middot; {{ formatDateWithWeekday(attendance?.attendance_date ?? attendance?.created_at) }}
        </DialogDescription>
      </DialogHeader>

      <form id="verify-attendance-form" class="space-y-4" @submit.prevent="onSubmit">
        <div class="space-y-2">
          <Label>{{ t('studentAttendance.attendances.verifyDialog.decision') }}</Label>
          <RadioGroup
            :model-value="values.verification_status"
            class="grid grid-cols-1 gap-2"
            @update:model-value="(val) => { values.verification_status = val === 'Approved' ? 'Approved' : 'Rejected'; }"
          >
            <label
              v-for="option in decisions"
              :key="option.value"
              class="flex cursor-pointer items-start gap-3 rounded-md border p-3 transition-colors"
              :class="values.verification_status === option.value ? 'border-teal-internity bg-teal-50' : 'border-slate-200 bg-white hover:bg-slate-50'"
            >
              <RadioGroupItem :value="option.value" class="mt-1" />
              <div>
                <p class="text-sm font-bold text-navy-internity">{{ option.label }}</p>
                <p class="text-xs text-slate-500">{{ option.description }}</p>
              </div>
            </label>
          </RadioGroup>
        </div>

        <template v-if="values.verification_status === 'Approved'">
          <div v-if="missingSignature" class="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <TriangleAlert class="w-4 h-4 mt-0.5 shrink-0" />
            <p>
              {{ t('studentAttendance.attendances.verifyDialog.missingSignature') }}
              <RouterLink :to="{ name: 'settings' }" class="font-semibold underline">{{ t('studentAttendance.attendances.verifyDialog.setSignature') }}</RouterLink>
            </p>
          </div>

          <div v-if="!isBulk && needsCheckout" class="space-y-2">
            <Label>
              {{ t('studentAttendance.attendances.verifyDialog.checkOutTime') }}
              <span class="text-red-500">*</span>
            </Label>
            <Input v-model="values.check_out_time" type="time" class="w-full" />
            <p class="text-sm text-muted-foreground">{{ t('studentAttendance.attendances.verifyDialog.checkOutTimeHint') }}</p>
          </div>

          <div v-if="!isBulk" class="space-y-2">
            <Label>{{ t('studentAttendance.attendances.verifyDialog.overtime') }}</Label>
            <Select :model-value="values.is_overtime" @update:model-value="(val) => { values.is_overtime = val === 'yes' ? 'yes' : 'no'; }">
              <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="no">{{ t('studentAttendance.attendances.verifyDialog.noOvertime') }}</SelectItem>
                <SelectItem value="yes">{{ t('studentAttendance.attendances.verifyDialog.approveOvertime') }}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </template>

        <div class="space-y-2">
          <Label>{{ t('studentAttendance.attendances.verifyDialog.notes') }}</Label>
          <Textarea v-model="values.notes" rows="3" :placeholder="t('studentAttendance.attendances.verifyDialog.notesPlaceholder')" />
        </div>
      </form>

      <DialogFooter>
        <Button type="button" variant="outline" @click="emit('update:open', false)">
          <X class="w-4 h-4" />
          {{ t('common.actions.cancel') }}
        </Button>
        <Button type="submit" form="verify-attendance-form" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <CheckCheck v-else class="w-4 h-4" />
          {{ t('studentAttendance.attendances.verifyDialog.submit') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
