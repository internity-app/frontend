<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import SmartCamera, { type SmartCameraCapture } from '@/components/shared/SmartCamera.vue';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import MobileOnlyNotice from './_components/MobileOnlyNotice.vue';
import { useTodayAttendanceQuery } from '@/hooks/Student/Attendances/attendance.queries';
import { useCheckInMutation, useCheckOutMutation } from '@/hooks/Student/Attendances/attendance.mutations';
import { isMobileDevice } from '@/lib/domain/device';
import { formatClock } from '@/lib/date';
import { useIntervalFn, useNow } from '@vueuse/core';
import { Camera, Loader2, MapPin, RotateCcw, Send, TriangleAlert, CheckCircle2 } from '@lucide/vue';
import { ATTENDANCE_LOCATION_OPTIONS } from '@/types/Student/Attendances/attendance';
import type { AttendanceLocation } from '@/types/Student/Attendances/attendance';

const EARTH_RADIUS_METER = 6371000;

const toRadians = (degree: number) => (degree * Math.PI) / 180;

const distanceInMeters = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_METER * Math.asin(Math.sqrt(a));
};

interface CircleArea {
  name: string;
  latitude: number;
  longitude: number;
  radius_meter: number;
}

interface NearestAreaResult<T extends CircleArea> {
  area: T;
  distance: number;
  isInside: boolean;
}

const findNearestArea = <T extends CircleArea>(latitude: number, longitude: number, areas: T[]): NearestAreaResult<T> | null => {
  let nearest: NearestAreaResult<T> | null = null;
  for (const area of areas) {
    const distance = distanceInMeters(latitude, longitude, area.latitude, area.longitude);
    if (!nearest || distance < nearest.distance) {
      nearest = { area, distance, isInside: distance <= area.radius_meter };
    }
  }
  return nearest;
};

const { t, te } = useI18n();
const route = useRoute();

const locationLabel = (value: string): string => {
  const key = `studentAttendance.attendances.location.${value}`;
  return te(key) ? t(key) : value;
};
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

const nearest = computed(() => {
  if (!captured.value || !today.value || locationType.value !== 'Office') return null;
  const usesGeofence = today.value.placement_type === 'Industry' || today.value.placement_type === 'School';
  if (!usesGeofence) return null;
  return findNearestArea(captured.value.latitude, captured.value.longitude, today.value.geofences);
});

const OVERTIME_GRACE_MS = 30 * 60 * 1000;

const now = useNow({ scheduler: (cb) => useIntervalFn(cb, 30_000) });

const parseLocal = (date: string, time: string) => {
  const [hour, minute] = time.slice(0, 5).split(':').map(Number);
  const [year, month, day] = date.split('-').map(Number);
  return new Date(year, month - 1, day, hour, minute);
};

const shiftEnd = computed<Date | null>(() => {
  const schedule = today.value?.work_schedule;
  if (!schedule || !today.value) return null;
  const start = schedule.work_start_time.slice(0, 5);
  const end = schedule.work_end_time.slice(0, 5);
  const checkIn = attendance.value?.check_in_at ? new Date(attendance.value.check_in_at) : null;
  if (end <= start && checkIn) {
    const sameDay = parseLocal(`${checkIn.getFullYear()}-${checkIn.getMonth() + 1}-${checkIn.getDate()}`, end);
    if (sameDay <= checkIn) sameDay.setDate(sameDay.getDate() + 1);
    return sameDay;
  }
  return parseLocal(today.value.schedule_date, end);
});

const isRegularCheckOut = computed(() => isCheckedIn.value && !isOvertimeSession.value);
const isEarlyLeave = computed(() => isRegularCheckOut.value && !!shiftEnd.value && now.value < shiftEnd.value);
const canDeclareOvertime = computed(() => isRegularCheckOut.value && !!shiftEnd.value && now.value.getTime() > shiftEnd.value.getTime() + OVERTIME_GRACE_MS);
const isMockLocation = computed(() => !!captured.value?.isMockLocation);
const notesRequired = computed(() => isCheckedIn.value && (isEarlyLeave.value || isMockLocation.value));
const notesRequiredHint = computed(() => {
  if (!notesRequired.value) return null;
  if (isMockLocation.value) return t('studentAttendance.attendances.camera.notesRequiredMock');
  return t('studentAttendance.attendances.camera.notesRequiredEarly', { time: formatClock(today.value?.work_schedule?.work_end_time) });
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
      :subtitle="t('studentAttendance.attendances.camera.subtitle', { location: locationLabel(locationType) })"
      backUrl="/dashboard/student/attendances/today"
      :icon="Camera"
    />

    <MobileOnlyNotice v-if="!isMobile" />

    <div v-else-if="isLoading" class="flex justify-center p-12 bg-white rounded-2xl border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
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
        <span v-if="nearest" class="flex items-center gap-1.5 rounded-full px-3 py-1" :class="nearest.isInside ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'">
          <CheckCircle2 v-if="nearest.isInside" class="w-3.5 h-3.5" />
          <TriangleAlert v-else class="w-3.5 h-3.5" />
          {{ t(nearest.isInside ? 'studentAttendance.attendances.camera.insideRadiusOf' : 'studentAttendance.attendances.camera.outsideRadiusOf', { area: nearest.area.name, meters: Math.round(nearest.distance) }) }}
        </span>
      </div>

      <div class="space-y-2">
        <Label>
          {{ t('studentAttendance.attendances.camera.notesLabelOptional') }}
          <span v-if="notesRequired" class="text-red-500">*</span>
        </Label>
        <p v-if="notesRequiredHint" class="flex items-start gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
          <TriangleAlert class="mt-0.5 size-3.5 shrink-0" />
          {{ notesRequiredHint }}
        </p>
        <Textarea v-model="values.notes" rows="3" :disabled="isSubmitting" :placeholder="t('studentAttendance.attendances.camera.notesPlaceholder')" />
        <p class="text-sm text-muted-foreground">{{ t('studentAttendance.attendances.camera.charCount', { count: values.notes?.length ?? 0 }) }}</p>
      </div>

      <div v-if="canDeclareOvertime" class="space-y-3 rounded-xl border border-slate-200 p-3">
        <div class="flex items-start gap-2">
          <input
            id="is_overtime_declared"
            type="checkbox"
            class="mt-1 size-4 accent-teal-600"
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
