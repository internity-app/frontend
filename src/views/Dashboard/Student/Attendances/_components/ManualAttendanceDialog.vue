<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { useAuthStore } from '@/lib/stores/auth';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { DateInput } from '@/components/ui/date-input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { useAllocationsQuery } from '@/hooks/Company/Allocations/allocation.queries';
import { usePlacementsQuery } from '@/hooks/School/Placements/placement.queries';
import { useManualAttendanceMutation } from '@/hooks/Student/Attendances/attendance.mutations';
import { Loader2, Save, X } from '@lucide/vue';
import type { AllocationFilters } from '@/types/Company/Allocations/allocation';
import { toLocalDate } from '@/lib/date';
import { getPlacementLocation, studentOptionDetails } from '@/lib/display';
import type { PlacementFilters } from '@/types/School/Placements/placement';

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const { t } = useI18n();
const authStore = useAuthStore();

const studentSearch = ref('');
const allocationFilters = computed<AllocationFilters>(() => ({ page: 1, per_page: 20, status: 'Active', search: studentSearch.value || undefined }));
const placementFilters = computed<PlacementFilters>(() => ({ page: 1, per_page: 20, status: 'Active', search: studentSearch.value || undefined }));
const useAllocations = computed(() => props.open && authStore.isCompanyUser);
const usePlacements = computed(() => props.open && !authStore.isCompanyUser);
const { data: allocationsData, isFetching: isFetchingAllocations } = useAllocationsQuery(allocationFilters, useAllocations);
const { data: placementsData, isFetching: isFetchingPlacements } = usePlacementsQuery(placementFilters, usePlacements);

const studentChoices = computed(() => {
  const source = authStore.isCompanyUser ? allocationsData.value?.data?.data : placementsData.value?.data?.data;
  return (source ?? []).flatMap((pl) =>
    pl.student ? [{
      value: pl.student.id,
      label: pl.student.full_name || '-',
      details: [
        ...studentOptionDetails({ nis: pl.student.student_number, className: pl.student.class?.name, majorName: pl.student.class?.major?.name }),
        { label: t('studentAttendance.attendances.detail.placement'), value: getPlacementLocation(pl).title },
      ],
    }] : []
  );
});
const isLoadingChoices = computed(() => isFetchingAllocations.value || isFetchingPlacements.value);
const todayString = toLocalDate();

const schema = computed(() => z.object({
  student_id: z.number({
    required_error: t('studentAttendance.attendances.manualDialog.validation.studentRequired'),
    invalid_type_error: t('studentAttendance.attendances.manualDialog.validation.studentRequired'),
  }).int().min(1, t('studentAttendance.attendances.manualDialog.validation.studentRequired')),
  date: z.string({ required_error: t('studentAttendance.attendances.manualDialog.validation.dateRequired') }).min(1, t('studentAttendance.attendances.manualDialog.validation.dateRequired')),
  notes: z.string().max(500, t('studentAttendance.attendances.manualDialog.validation.notesMax')),
}));

interface ManualFormValues {
  student_id: number | undefined;
  date: string;
  notes: string;
}

const { handleSubmit, resetForm, values } = useZodForm<ManualFormValues>({
  schema,
  initialValues: { student_id: undefined, date: todayString, notes: '' },
});

const { mutate: storeManual, isPending } = useManualAttendanceMutation();

watch(() => props.open, (isOpen) => {
  if (isOpen) resetForm({ values: { student_id: undefined, date: todayString, notes: '' } });
});

const onSubmit = handleSubmit((formValues) => {
  if (!formValues.student_id) return;
  storeManual(
    { student_id: formValues.student_id, date: formValues.date, notes: formValues.notes.trim() || null },
    { onSuccess: () => emit('update:open', false) }
  );
});
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{{ t('studentAttendance.attendances.manualDialog.title') }}</DialogTitle>
        <DialogDescription>
          {{ t('studentAttendance.attendances.manualDialog.description') }}
        </DialogDescription>
      </DialogHeader>

      <form id="manual-attendance-form" class="space-y-4" @submit.prevent="onSubmit">
        <div class="space-y-2">
          <Label>{{ t('studentAttendance.attendances.manualDialog.student') }}</Label>
          <AsyncSelect
            v-model:search="studentSearch"
            :model-value="values.student_id ?? null"
            :options="studentChoices"
            :loading="isLoadingChoices"
            :placeholder="t('studentAttendance.attendances.manualDialog.selectStudent')"
            @update:model-value="(val) => { values.student_id = val === null ? undefined : Number(val); }"
          />
        </div>

        <div class="space-y-2">
          <Label>{{ t('studentAttendance.attendances.manualDialog.date') }}</Label>
          <DateInput v-model="values.date" :max="todayString" class="w-full" />
          <p class="text-sm text-muted-foreground">{{ t('studentAttendance.attendances.manualDialog.dateHint') }}</p>
        </div>

        <div class="space-y-2">
          <Label>{{ t('studentAttendance.attendances.manualDialog.notes') }}</Label>
          <Textarea v-model="values.notes" rows="3" :placeholder="t('studentAttendance.attendances.manualDialog.notesPlaceholder')" />
        </div>
      </form>

      <DialogFooter>
        <Button type="button" variant="outline" @click="emit('update:open', false)">
          <X class="w-4 h-4" />
          {{ t('common.actions.cancel') }}
        </Button>
        <Button type="submit" form="manual-attendance-form" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <Save v-else class="w-4 h-4" />
          {{ t('studentAttendance.attendances.manualDialog.submit') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
