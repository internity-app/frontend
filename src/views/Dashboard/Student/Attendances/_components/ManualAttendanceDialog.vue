<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { useAuthStore } from '@/stores/auth';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { DateInput } from '@/components/ui/date-input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useAllocationsQuery } from '@/hooks/Company/Allocations/allocation.queries';
import { usePlacementsQuery } from '@/hooks/School/Placements/placement.queries';
import { useManualAttendanceMutation } from '@/hooks/Student/Attendances/attendance.mutations';
import { canHandlePlacementType } from '@/lib/placementAccess';
import { Loader2, Save, X } from 'lucide-vue-next';
import type { AllocationFilters } from '@/types/Company/Allocations/allocation';
import type { PlacementFilters } from '@/types/School/Placements/placement';

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const { t } = useI18n();
const authStore = useAuthStore();

const allocationFilters = ref<AllocationFilters>({ page: 1, per_page: 100, status: 'Active' });
const placementFilters = ref<PlacementFilters>({ page: 1, per_page: 100, status: 'Active' });
const useAllocations = computed(() => props.open && authStore.isCompanyUser);
const usePlacements = computed(() => props.open && !authStore.isCompanyUser && authStore.hasPermission('placements:read'));
const { data: allocationsData, isLoading: isLoadingAllocations } = useAllocationsQuery(allocationFilters, useAllocations);
const { data: placementsData, isLoading: isLoadingPlacements } = usePlacementsQuery(placementFilters, usePlacements);

const studentChoices = computed(() => {
  const source = authStore.isCompanyUser ? allocationsData.value?.data?.data : placementsData.value?.data?.data;
  const actor = { isCompanyUser: authStore.isCompanyUser, isSuperAdmin: authStore.isSuperAdmin };
  return (source ?? []).flatMap((pl) =>
    pl.student && canHandlePlacementType(pl.placement_type, actor) ? [{ id: pl.student.id, label: `${pl.student.full_name || '-'} (${pl.student.student_number || '-'}) - ${pl.company?.name || t('studentAttendance.attendances.manualDialog.noCompany')}` }] : []
  );
});
const isLoadingChoices = computed(() => isLoadingAllocations.value || isLoadingPlacements.value);

const toLocalDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const todayString = toLocalDate(new Date());

const schema = computed(() => toTypedSchema(z.object({
  student_id: z.number({
    required_error: t('studentAttendance.attendances.manualDialog.validation.studentRequired'),
    invalid_type_error: t('studentAttendance.attendances.manualDialog.validation.studentRequired'),
  }).int().min(1, t('studentAttendance.attendances.manualDialog.validation.studentRequired')),
  date: z.string({ required_error: t('studentAttendance.attendances.manualDialog.validation.dateRequired') }).min(1, t('studentAttendance.attendances.manualDialog.validation.dateRequired')),
  notes: z.string().max(500, t('studentAttendance.attendances.manualDialog.validation.notesMax')),
})));

interface ManualFormValues {
  student_id: number | undefined;
  date: string;
  notes: string;
}

const { handleSubmit, setFieldValue, resetForm, values } = useForm<ManualFormValues>({
  validationSchema: schema,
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
        <FormField name="student_id">
          <FormItem>
            <FormLabel>{{ t('studentAttendance.attendances.manualDialog.student') }}</FormLabel>
            <Select
              :model-value="values.student_id ? String(values.student_id) : undefined"
              @update:model-value="(val) => setFieldValue('student_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger class="w-full">
                  <SelectValue :placeholder="isLoadingChoices ? t('studentAttendance.attendances.manualDialog.loadingStudents') : t('studentAttendance.attendances.manualDialog.selectStudent')" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="choice in studentChoices" :key="choice.id" :value="String(choice.id)">{{ choice.label }}</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="date">
          <FormItem>
            <FormLabel>{{ t('studentAttendance.attendances.manualDialog.date') }}</FormLabel>
            <FormControl>
              <DateInput v-bind="componentField" :max="todayString" class="w-full" />
            </FormControl>
            <FormDescription>{{ t('studentAttendance.attendances.manualDialog.dateHint') }}</FormDescription>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="notes">
          <FormItem>
            <FormLabel>{{ t('studentAttendance.attendances.manualDialog.notes') }}</FormLabel>
            <FormControl>
              <Textarea v-bind="componentField" rows="3" :placeholder="t('studentAttendance.attendances.manualDialog.notesPlaceholder')" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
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
