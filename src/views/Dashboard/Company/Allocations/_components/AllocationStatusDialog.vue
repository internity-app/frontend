<script setup lang="ts">
import { computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import * as z from 'zod';
import { useZodForm } from '@/composables/Common/useZodForm';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useUpdateAllocationMutation } from '@/hooks/Company/Allocations/allocation.mutations';
import { getPlacementStatusLabel, getPlacementStatusVariant } from '@/lib/display';
import type { Placement } from '@/types/School/Placements/placement';
import { ArrowRight, Loader2, UserX, X } from '@lucide/vue';

const props = defineProps<{
  open: boolean;
  placement: Placement | null;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const { t } = useI18n();

const schema = computed(() => z.object({
  status_reason: z
    .string({ error: t('companyOps.allocations.form.validation.reasonRequired') })
    .trim()
    .min(1, t('companyOps.allocations.form.validation.reasonRequired'))
    .max(255, t('companyOps.allocations.form.validation.reasonMax')),
}));

const { handleSubmit, resetForm, values } = useZodForm<{ status_reason: string }>({
  schema,
  initialValues: { status_reason: '' },
});

const { mutate: updateAllocation, isPending } = useUpdateAllocationMutation();

watch(() => props.open, (isOpen) => {
  if (isOpen) resetForm({ values: { status_reason: '' } });
});

const onSubmit = handleSubmit((formValues) => {
  const p = props.placement;
  if (!p || !p.company_branch?.id || !p.company_supervisor?.id || !p.default_work_schedule_id) {
    return;
  }

  updateAllocation(
    {
      id: p.id,
      payload: {
        company_branch_id: p.company_branch.id,
        company_supervisor_id: p.company_supervisor.id,
        default_work_schedule_id: p.default_work_schedule_id,
        status: 'Dropped',
        status_reason: formValues.status_reason.trim(),
      },
    },
    { onSuccess: () => emit('update:open', false) },
  );
});
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{{ t('companyOps.allocations.statusAction.Dropped.title') }}</DialogTitle>
        <DialogDescription>
          {{ t('companyOps.allocations.statusAction.Dropped.description', { student: placement?.student?.full_name || '-' }) }}
        </DialogDescription>
      </DialogHeader>

      <div v-if="placement" class="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5">
        <Badge :variant="getPlacementStatusVariant(placement.status)">
          {{ getPlacementStatusLabel(placement.status) }}
        </Badge>
        <ArrowRight class="size-4 text-slate-400" />
        <Badge :variant="getPlacementStatusVariant('Dropped')">
          {{ getPlacementStatusLabel('Dropped') }}
        </Badge>
      </div>

      <form id="allocation-drop-form" class="space-y-3" @submit.prevent="onSubmit">
        <div class="space-y-2">
          <Label>{{ t('companyOps.allocations.form.reason') }}</Label>
          <Textarea
            v-model="values.status_reason"
            :placeholder="t('companyOps.allocations.form.reasonPlaceholder')"
            rows="3"
          />
        </div>
      </form>

      <DialogFooter>
        <Button type="button" variant="outline" @click="emit('update:open', false)">
          <X class="size-4" />
          {{ t('common.actions.cancel') }}
        </Button>
        <Button
          type="submit"
          form="allocation-drop-form"
          variant="destructive"
          :disabled="isPending"
        >
          <Loader2 v-if="isPending" class="size-4 animate-spin" />
          <UserX v-else class="size-4" />
          {{ t('companyOps.allocations.statusAction.Dropped.confirm') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
