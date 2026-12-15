<script setup lang="ts">
import { computed, defineAsyncComponent, onBeforeUnmount, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import type { SmartCameraCapture } from '@/components/shared/SmartCamera.vue';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import MobileOnlyNotice from './_components/MobileOnlyNotice.vue';
import { useTodayAttendanceQuery } from '@/hooks/Student/Attendances/attendance.queries';
import { useCheckInMutation, useCheckOutMutation } from '@/hooks/Student/Attendances/attendance.mutations';
import { isMobileDevice } from '@/lib/domain/device';
import { formatClock } from '@/lib/date';
import { getAttendanceLabel } from '@/lib/display';
import { Camera, Loader2, MapPin, RotateCcw, Send, TriangleAlert } from '@lucide/vue';
import { ATTENDANCE_LOCATION_OPTIONS } from '@/types/Student/Attendances/attendance';
import type { AttendanceLocation } from '@/types/Student/Attendances/attendance';

const { t } = useI18n();
const SmartCamera = defineAsyncComponent(() => import('@/components/shared/SmartCamera.vue'));
const route = useRoute();
const router = useRouter();
const isMobile = isMobileDevice();

const requestedLocation = computed<AttendanceLocation>(() => {
  const value = Array.isArray(route.query.location) ? route.query.location[0] : route.query.location;
  return ATTENDANCE_LOCATION_OPTIONS.find((o) => o.value === value)?.value ?? 'Office';
});

const requestedPlacementId = computed<number | undefined>(() => {
  const value = Array.isArray(route.query.internship_placement_id) ? route.query.internship_placement_id[0] : route.query.internship_placement_id;
  return value ? Number(value) : undefined;
});

const isOvertimeSession = computed(() => route.query.session_type === 'Overtime');
const isOvertimeCheckOut = computed(() => route.query.step === 'out');

const { data, isLoading } = useTodayAttendanceQuery(requestedPlacementId);
const today = computed(() => data.value?.data ?? null);
const attendance = computed(() => today.value?.attendance ?? null);
const isCheckedIn = computed(() => (isOvertimeSession.value ? isOvertimeCheckOut.value : !!attendance.value?.check_in_at));
const isCheckedOut = computed(() => !isOvertimeSession.value && !!attendance.value?.check_out_at);
const locationType = computed<AttendanceLocation>(() => (isOvertimeSession.value ? requestedLocation.value : attendance.value?.attendance_location ?? requestedLocation.value));

watch([isLoading, isCheckedOut, today], () => {
  if (!isLoading.value && (isCheckedOut.value || !today.value)) router.replace({ name: 'student.attendances.today', query: { internship_placement_id: requestedPlacementId.value } });
});

const captured = ref<SmartCameraCapture | null>(null);
const previewUrl = ref<string | null>(null);

const setPreview = (file: File | null) => {
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value);
  previewUrl.value = file ? URL.createObjectURL(file) : null;
};
onBeforeUnmount(() => setPreview(null));

const handleCapture = (result: SmartCameraCapture) => {
  captured.value = result;
  setPreview(result.file);
};

const handleRetake = () => {
  captured.value = null;
  setPreview(null);
};

const pageTitle = computed(() => {
  if (isOvertimeSession.value) {
    return isCheckedIn.value ? t('studentAttendance.attendances.camera.overtimeCheckOutTitle') : t('studentAttendance.attendances.camera.overtimeCheckInTitle');
  }
  return isCheckedIn.value ? t('studentAttendance.attendances.camera.checkOutTitle') : t('studentAttendance.attendances.camera.checkInTitle');
});

const canDeclareOvertime = computed(() => isCheckedIn.value && !isOvertimeSession.value);
const notesRequired = computed(() => !!captured.value?.isMockLocation);
const notesHint = computed(() => {
  if (notesRequired.value) return t('studentAttendance.attendances.camera.notesRequiredMock');
  if (canDeclareOvertime.value && today.value?.work_schedule) {
    return t('studentAttendance.attendances.camera.notesEarlyHint', { time: formatClock(today.value.work_schedule.work_end_time) });
  }
  return null;
});

const schema = computed(() => z.object({
  notes: z.string().max(1000, t('studentAttendance.attendances.camera.validation.notesMax')),
  is_overtime_declared: z.boolean(),
  overtime_notes: z.string().max(500, t('studentAttendance.attendances.camera.validation.overtimeNotesMax')),
}).superRefine((data, ctx) => {
  if (notesRequired.value && !data.notes.trim()) {
    ctx.addIssue({ code: 'custom', path: ['notes'], message: t('studentAttendance.attendances.camera.validation.notesRequired') });
  }
}));

const { handleSubmit, values } = useZodForm({
  schema,
  initialValues: { notes: '', is_overtime_declared: false, overtime_notes: '' },
});

const { mutate: checkIn, isPending: isCheckingIn } = useCheckInMutation();
const { mutate: checkOut, isPending: isCheckingOut } = useCheckOutMutation();
const isSubmitting = computed(() => isCheckingIn.value || isCheckingOut.value);

const goToday = () => router.push({ name: 'student.attendances.today', query: { internship_placement_id: requestedPlacementId.value } });

const onSubmit = handleSubmit((formValues) => {
  const shot = captured.value;
  if (!shot) return;

  const base = {
    internship_placement_id: requestedPlacementId.value,
    ...(isOvertimeSession.value ? { session_type: 'Overtime' as const } : {}),
    latitude: shot.latitude,
    longitude: shot.longitude,
    is_mock_location: shot.isMockLocation,
    notes: formValues.notes.trim() || null,
    selfie_image: shot.file,
  };

  if (isCheckedIn.value) {
    checkOut({
      ...base,
      is_overtime_declared: canDeclareOvertime.value && formValues.is_overtime_declared,
      overtime_notes: canDeclareOvertime.value && formValues.is_overtime_declared ? formValues.overtime_notes.trim() || null : null,
    }, { onSuccess: goToday });
  } else {
    checkIn({ ...base, attendance_location: locationType.value }, { onSuccess: goToday });
  }
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="pageTitle"
      :subtitle="t('studentAttendance.attendances.camera.subtitle', { location: getAttendanceLabel('location', locationType) })"
      backUrl="/dashboard/student/attendances/today"
      :icon="Camera"
    />

    <MobileOnlyNotice v-if="!isMobile" />

    <div v-else-if="isLoading" class="flex justify-center p-12 bg-white rounded-2xl border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <section v-else-if="!captured" class="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <SmartCamera :is-loading="isSubmitting" @capture="handleCapture" />
    </section>

    <form v-else class="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm" @submit.prevent="onSubmit">
      <div class="overflow-hidden rounded-xl bg-slate-900">
        <img v-if="previewUrl" :src="previewUrl" :alt="t('studentAttendance.attendances.camera.photoAlt')" class="mx-auto max-h-96 w-full object-contain" />
      </div>

      <div class="flex flex-wrap gap-2 text-xs">
        <span class="flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-slate-600">
          <MapPin class="w-3.5 h-3.5" /> {{ t('studentAttendance.attendances.camera.gpsAccuracy', { meters: Math.round(captured.accuracy) }) }}
        </span>
      </div>

      <div class="space-y-2">
        <Label>
          {{ t('studentAttendance.attendances.camera.notesLabelOptional') }}
          <span v-if="notesRequired" class="text-red-500">*</span>
        </Label>
        <p v-if="notesHint" class="flex items-start gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
          <TriangleAlert class="mt-0.5 size-3.5 shrink-0" />
          {{ notesHint }}
        </p>
        <Textarea v-model="values.notes" rows="3" :disabled="isSubmitting" :placeholder="t('studentAttendance.attendances.camera.notesPlaceholder')" />
        <p class="text-sm text-muted-foreground">{{ t('studentAttendance.attendances.camera.charCount', { count: values.notes?.length ?? 0 }) }}</p>
      </div>

      <div v-if="canDeclareOvertime" class="space-y-3 rounded-xl border border-slate-200 p-3">
        <div class="flex items-start gap-2">
          <input
            id="is_overtime_declared"
            type="checkbox"
            class="mt-1 size-4 accent-teal-internity"
            :checked="values.is_overtime_declared"
            :disabled="isSubmitting"
            @change="values.is_overtime_declared = ($event.target as HTMLInputElement).checked"
          />
          <div class="space-y-1">
            <Label for="is_overtime_declared">{{ t('studentAttendance.attendances.camera.overtimeDeclare') }}</Label>
            <p class="text-xs text-slate-500">{{ t('studentAttendance.attendances.camera.overtimeHint') }}</p>
          </div>
        </div>

        <div v-if="values.is_overtime_declared" class="space-y-2">
          <Label>{{ t('studentAttendance.attendances.camera.overtimeNotesLabel') }}</Label>
          <Textarea v-model="values.overtime_notes" rows="2" :disabled="isSubmitting" :placeholder="t('studentAttendance.attendances.camera.overtimeNotesPlaceholder')" />
        </div>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <Button type="button" variant="outline" size="lg" :disabled="isSubmitting" @click="handleRetake">
          <RotateCcw class="w-4 h-4" /> {{ t('studentAttendance.attendances.camera.retake') }}
        </Button>
        <Button type="submit" variant="navy" size="lg" :disabled="isSubmitting">
          <Loader2 v-if="isSubmitting" class="w-4 h-4 animate-spin" />
          <Send v-else class="w-4 h-4" />
          {{ t('studentAttendance.attendances.camera.submit') }}
        </Button>
      </div>
    </form>
  </div>
</template>
