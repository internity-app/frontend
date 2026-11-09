<script setup lang="ts">
import { computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import * as z from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useReceiveProposalMutation, useRejectProposalMutation } from '@/hooks/School/PlacementProposals/placementProposal.mutations';
import { Check, Loader2, X } from '@lucide/vue';

type ReviewDecision = 'receive' | 'reject';

const props = defineProps<{
  open: boolean;
  proposalId: number | null;
  currentNumber: string | null;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const { t } = useI18n();

const schema = computed(() => z.object({
  decision: z.enum(['receive', 'reject']),
  proposal_number: z.string().trim().max(100, t('schoolPlacement.proposals.form.validation.numberMax')),
  reason: z.string().trim().max(2000, t('schoolPlacement.proposals.review.validation.reasonMax')),
}).refine(
  (v) => v.decision === 'receive' || v.reason.length > 0,
  { message: t('schoolPlacement.proposals.review.validation.reasonRequired'), path: ['reason'] },
));

const { handleSubmit, resetForm, setFieldValue, values } = useForm<{ decision: ReviewDecision; proposal_number: string; reason: string }>({
  validationSchema: schema,
  initialValues: { decision: 'receive', proposal_number: '', reason: '' },
});

watch(() => props.open, (isOpen) => {
  if (!isOpen) return;
  resetForm({ values: { decision: 'receive', proposal_number: props.currentNumber ?? '', reason: '' } });
});

const { mutate: receiveProposal, isPending: isReceiving } = useReceiveProposalMutation();
const { mutate: rejectProposal, isPending: isRejecting } = useRejectProposalMutation();
const isBusy = computed(() => isReceiving.value || isRejecting.value);

const close = () => emit('update:open', false);

const onSubmit = handleSubmit((formValues) => {
  if (!props.proposalId) return;
  if (formValues.decision === 'receive') {
    receiveProposal({ id: props.proposalId, proposalNumber: formValues.proposal_number.trim() || null }, { onSuccess: close });
  } else {
    rejectProposal({ id: props.proposalId, reason: formValues.reason.trim() }, { onSuccess: close });
  }
});
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{{ t('schoolPlacement.proposals.review.title') }}</DialogTitle>
        <DialogDescription>{{ t('schoolPlacement.proposals.review.description') }}</DialogDescription>
      </DialogHeader>

      <form id="proposal-review-form" class="space-y-4" @submit.prevent="onSubmit">
        <div class="space-y-2">
          <Label>{{ t('schoolPlacement.proposals.review.decision') }}</Label>
          <RadioGroup :model-value="values.decision" class="grid grid-cols-1 gap-2 md:grid-cols-2" @update:model-value="(val) => setFieldValue('decision', val as ReviewDecision)">
            <label
              class="flex cursor-pointer items-center gap-3 rounded-md border p-3 transition-colors"
              :class="values.decision === 'receive' ? 'border-teal-internity bg-teal-50' : 'border-slate-200 bg-white hover:bg-slate-50'"
            >
              <RadioGroupItem value="receive" />
              <span class="text-sm font-bold text-navy-internity">{{ t('schoolPlacement.proposals.review.receive') }}</span>
            </label>
            <label
              class="flex cursor-pointer items-center gap-3 rounded-md border p-3 transition-colors"
              :class="values.decision === 'reject' ? 'border-destructive bg-red-50' : 'border-slate-200 bg-white hover:bg-slate-50'"
            >
              <RadioGroupItem value="reject" />
              <span class="text-sm font-bold text-navy-internity">{{ t('schoolPlacement.proposals.review.reject') }}</span>
            </label>
          </RadioGroup>
        </div>

        <FormField v-if="values.decision === 'receive'" v-slot="{ componentField }" name="proposal_number">
          <FormItem>
            <FormLabel>{{ t('schoolPlacement.proposals.form.number') }}</FormLabel>
            <FormControl>
              <Input v-bind="componentField" :placeholder="t('schoolPlacement.proposals.form.numberPlaceholder')" />
            </FormControl>
            <p class="text-xs text-slate-500">{{ t('schoolPlacement.proposals.form.numberHint') }}</p>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-if="values.decision === 'reject'" v-slot="{ componentField }" name="reason">
          <FormItem>
            <FormLabel>{{ t('schoolPlacement.proposals.review.reason') }}</FormLabel>
            <FormControl>
              <Textarea v-bind="componentField" rows="4" :placeholder="t('schoolPlacement.proposals.review.reasonPlaceholder')" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </form>

      <DialogFooter>
        <Button type="button" variant="outline" @click="close">
          <X class="w-4 h-4" />
          {{ t('common.actions.cancel') }}
        </Button>
        <Button type="submit" form="proposal-review-form" :variant="values.decision === 'receive' ? 'teal' : 'destructive'" :disabled="isBusy">
          <Loader2 v-if="isBusy" class="w-4 h-4 animate-spin" />
          <Check v-else-if="values.decision === 'receive'" class="w-4 h-4" />
          <X v-else class="w-4 h-4" />
          {{ values.decision === 'receive' ? t('schoolPlacement.proposals.review.submitReceive') : t('schoolPlacement.proposals.review.submitReject') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
