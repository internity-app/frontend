<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { useAuthStore } from '@/lib/stores/auth';
import { getPlacementLocation } from '@/lib/display';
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
const selectedStudentId = ref<number | undefined>(undefined);
const selectedStudentLabel = ref('');
const allocationFilters = computed<AllocationFilters>(() => ({ page: 1, per_page: 20, status: 'Active', search: studentSearch.value || undefined }));
const placementFilters = computed<PlacementFilters>(() => ({ page: 1, per_page: 20, status: 'Active', search: studentSearch.value || undefined }));
const useAllocations = computed(() => props.open && authStore.isCompanyUser);
const usePlacements = computed(() => props.open && !authStore.isCompanyUser);
const { data: allocationsData, isFetching: isFetchingAllocations } = useAllocationsQuery(allocationFilters, useAllocations);
const { data: placementsData, isFetching: isFetchingPlacements } = usePlacementsQuery(placementFilters, usePlacements);

const activePlacements = computed(() =>
  (authStore.isCompanyUser ? allocationsData.value?.data?.data : placementsData.value?.data?.data) ?? []
);

const studentChoices = computed(() =>
  activePlacements.value.flatMap((pl) =>
    pl.student ? [{
      value: pl.id,
      label: `${pl.student.full_name || '-'} - ${getPlacementLocation(pl).title}`,
    }] : []
  )
);
const isLoadingChoices = computed(() => isFetchingAllocations.value || isFetchingPlacements.value);
const todayString = toLocalDate();

const schema = computed(() => z.object({
  internship_placement_id: z.number({
    error: t('studentAttendance.attendances.manualDialog.validation.studentRequired'),
  }).int().min(1, t('studentAttendance.attendances.manualDialog.validation.studentRequired')),
  date: z.string({ error: t('studentAttendance.attendances.manualDialog.validation.dateRequired') }).min(1, t('studentAttendance.attendances.manualDialog.validation.dateRequired')),
  notes: z.string().max(500, t('studentAttendance.attendances.manualDialog.validation.notesMax')),
}));

interface ManualFormValues {
  internship_placement_id: number | undefined;
  date: string;
  notes: string;
}

const { handleSubmit, resetForm, values } = useZodForm<ManualFormValues>({
  schema,
  initialValues: { internship_placement_id: undefined, date: todayString, notes: '' },
});

const { mutate: storeManual, isPending } = useManualAttendanceMutation();

const onPlacementPick = (val: string | number | null) => {
  const pickedId = val === null ? undefined : Number(val);
  values.internship_placement_id = pickedId;
  const pickedPlacement = pickedId !== undefined
    ? activePlacements.value.find((pl) => pl.id === pickedId)
    : undefined;
  selectedStudentId.value = pickedPlacement?.student?.id;
  selectedStudentLabel.value = pickedPlacement?.student
    ? `${pickedPlacement.student.full_name || '-'} - ${getPlacementLocation(pickedPlacement).title}`
    : '';
};

watch(() => props.open, (isOpen) => {
  if (isOpen) {
    selectedStudentId.value = undefined;
    selectedStudentLabel.value = '';
    studentSearch.value = '';
    resetForm({ values: { internship_placement_id: undefined, date: todayString, notes: '' } });
  }
});

const onSubmit = handleSubmit((formValues) => {
  const studentId = selectedStudentId.value
    ?? activePlacements.value.find((pl) => pl.id === formValues.internship_placement_id)?.student?.id;
  if (!formValues.internship_placement_id || !studentId) return;
  storeManual(
    {
      student_id: studentId,
      internship_placement_id: formValues.internship_placement_id,
      date: formValues.date,
      notes: formValues.notes.trim() || null,
    },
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
            :model-value="values.internship_placement_id ?? null"
            :selected-label="selectedStudentLabel"
            :options="studentChoices"
            :loading="isLoadingChoices"
            :placeholder="t('studentAttendance.attendances.manualDialog.selectStudent')"
            @update:model-value="onPlacementPick"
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
