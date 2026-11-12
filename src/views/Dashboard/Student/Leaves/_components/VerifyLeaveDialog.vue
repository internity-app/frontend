<script setup lang="ts">
import { computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import * as z from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { FormField, FormItem, FormMessage } from '@/components/ui/form';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useBulkVerifyStudentLeavesMutation, useVerifyStudentLeaveMutation } from '@/hooks/Student/Leaves/leave.mutations';
import { Loader2, CheckCheck, X } from '@lucide/vue';
import type { BulkResult } from '@/types/api';
import type { Leave, LeaveApprovalStatus, LeaveType } from '@/types/Student/Leaves/leave';
import { formatLeavePeriod } from './leaveHelpers';

const { t, te } = useI18n();

const props = withDefaults(defineProps<{
  open: boolean;
  leave: Leave | null;
  bulkIds?: number[];
}>(), { bulkIds: () => [] });

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
  (e: 'verified', result: BulkResult | null): void;
}>();

const isBulk = computed(() => props.bulkIds.length > 0);

const decisions = computed<Array<{ value: LeaveApprovalStatus; label: string; description: string }>>(() => [
  { value: 'Approved', label: t('studentServices.leaves.verify.approve'), description: t('studentServices.leaves.verify.approveDescription') },
  { value: 'Rejected', label: t('studentServices.leaves.verify.reject'), description: t('studentServices.leaves.verify.rejectDescription') },
]);

const typeLabel = (type: LeaveType) => {
  const key = `studentServices.leaves.type.${type}`;
  return te(key) ? t(key) : type;
};

const formSchema = computed(() => z.object({
  status: z.enum(['Approved', 'Rejected'], {
    required_error: t('studentServices.leaves.verify.decisionRequired'),
    invalid_type_error: t('studentServices.leaves.verify.decisionRequired'),
  }),
}));

const form = useForm({
  validationSchema: formSchema,
});

const { mutate: verifyLeave, isPending: isVerifying } = useVerifyStudentLeaveMutation();
const { mutate: bulkVerify, isPending: isBulkVerifying } = useBulkVerifyStudentLeavesMutation();
const isPending = computed(() => isVerifying.value || isBulkVerifying.value);

watch(() => props.open, (isOpen) => {
  if (isOpen) form.resetForm();
});

const handleSubmit = form.handleSubmit((values) => {
  if (isBulk.value) {
    if (props.bulkIds.length === 1) {
      verifyLeave(
        { id: props.bulkIds[0], payload: { status: values.status } },
        { onSuccess: () => { emit('update:open', false); emit('verified', null); } }
      );
      return;
    }
    bulkVerify(
      { leave_ids: props.bulkIds, status: values.status },
      { onSuccess: (res) => { emit('update:open', false); emit('verified', res.data); } }
    );
    return;
  }

  if (!props.leave) return;
  verifyLeave(
    { id: props.leave.id, payload: { status: values.status } },
    { onSuccess: () => emit('update:open', false) }
  );
});
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{{ t('studentServices.leaves.verify.title') }}</DialogTitle>
        <DialogDescription v-if="isBulk">
          {{ t('studentServices.leaves.verify.bulkDescription', { count: bulkIds.length }) }}
        </DialogDescription>
        <DialogDescription v-else>
          {{ leave?.internship_placement?.student?.full_name || t('studentServices.leaves.verify.studentFallback') }}
          <template v-if="leave"> &middot; {{ typeLabel(leave.leave_type) }} &middot; {{ formatLeavePeriod(leave) }}</template>
        </DialogDescription>
      </DialogHeader>

      <form id="verify-leave-form" class="space-y-3" @submit="handleSubmit">
        <FormField name="status">
          <FormItem class="space-y-2">
            <RadioGroup
              :model-value="form.values.status"
              class="grid grid-cols-1 gap-2"
              @update:model-value="(val) => form.setFieldValue('status', String(val) as 'Approved' | 'Rejected')"
            >
              <label
                v-for="option in decisions"
                :key="option.value"
                class="flex cursor-pointer items-start gap-3 rounded-md border p-3 transition-colors"
                :class="form.values.status === option.value ? 'border-teal-internity bg-teal-50' : 'border-slate-200 bg-white hover:bg-slate-50'"
              >
                <RadioGroupItem :value="option.value" class="mt-1" />
                <div>
                  <p class="text-sm font-bold text-navy-internity">{{ option.label }}</p>
                  <p class="text-xs text-slate-500">{{ option.description }}</p>
                </div>
              </label>
            </RadioGroup>
            <FormMessage />
          </FormItem>
        </FormField>
        <p class="text-xs text-slate-500">
          {{ t('studentServices.leaves.verify.note') }}
        </p>      </form>

      <DialogFooter>
        <Button type="button" variant="outline" @click="emit('update:open', false)">
          <X class="w-4 h-4" />
          {{ t('common.actions.cancel') }}
        </Button>
        <Button type="submit" form="verify-leave-form" variant="navy" :disabled="!form.values.status || isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <CheckCheck v-else class="w-4 h-4" />
          {{ t('studentServices.leaves.verify.submit') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
