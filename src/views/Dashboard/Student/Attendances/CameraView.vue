<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import SmartCamera, { type SmartCameraCapture } from '@/components/ui/SmartCamera.vue';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import MobileOnlyNotice from './_components/MobileOnlyNotice.vue';
import { useTodayAttendanceQuery } from '@/hooks/Student/Attendances/attendance.queries';
import { useCheckInMutation, useCheckOutMutation } from '@/hooks/Student/Attendances/attendance.mutations';
import { isMobileDevice } from '@/lib/device';
import { findNearestArea } from '@/lib/geo';
import { Camera, Loader2, MapPin, RotateCcw, Send, TriangleAlert, CheckCircle2 } from 'lucide-vue-next';
import { ATTENDANCE_LOCATION_LABELS, ATTENDANCE_LOCATION_OPTIONS } from '@/types/Student/Attendances/attendance';
import type { AttendanceLocation } from '@/types/Student/Attendances/attendance';

const route = useRoute();
const router = useRouter();
const isMobile = isMobileDevice();

const requestedLocation = computed<AttendanceLocation>(() => {
  const value = Array.isArray(route.query.location) ? route.query.location[0] : route.query.location;
  return ATTENDANCE_LOCATION_OPTIONS.find((o) => o.value === value)?.value ?? 'Office';
});

const { data, isLoading } = useTodayAttendanceQuery();
const today = computed(() => data.value?.data ?? null);
const attendance = computed(() => today.value?.attendance ?? null);
const isCheckedIn = computed(() => !!attendance.value?.check_in_at);
const isCheckedOut = computed(() => !!attendance.value?.check_out_at);
// Absen pulang memakai lokasi saat absen masuk
const locationType = computed<AttendanceLocation>(() => attendance.value?.attendance_location ?? requestedLocation.value);

// Sudah selesai absen hari ini atau tidak ada penempatan: kembali ke halaman absensi hari ini
watch([isLoading, isCheckedOut, today], () => {
  if (!isLoading.value && (isCheckedOut.value || !today.value)) router.replace({ name: 'student.attendances.today' });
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

// Perkiraan radius di sisi frontend (backend tetap penentu); geofence hanya berlaku untuk lokasi Kantor
const nearest = computed(() => {
  if (!captured.value || !today.value || locationType.value !== 'Office') return null;
  const usesGeofence = today.value.placement_type === 'Industry' || today.value.placement_type === 'School';
  if (!usesGeofence) return null;
  return findNearestArea(captured.value.latitude, captured.value.longitude, today.value.geofences);
});

// Absen pulang sebelum jam pulang dianggap pulang lebih awal (perkiraan memakai jam perangkat)
const isEarlyCheckout = computed(() => {
  const end = today.value?.work_schedule?.work_end_time?.slice(0, 5);
  const start = today.value?.work_schedule?.work_start_time?.slice(0, 5);
  if (!isCheckedIn.value || !end) return false;
  const now = new Date();
  const current = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  // Shift lintas hari (jam pulang <= jam masuk, backend menghitung pulang di hari berikutnya):
  // masih lebih awal bila sekarang sebelum jam pulang (lewat tengah malam) atau sesudah jam masuk (malam yang sama)
  if (start && end <= start) return current >= start || current < end;
  return current < end;
});

// Kondisi yang mewajibkan catatan, mengikuti AttendanceService::checkIn / validateCheckOutConstraints
const noteReasons = computed(() => {
  const reasons: string[] = [];
  if (captured.value?.isMockLocation) reasons.push('Lokasi terindikasi tiruan (mock location).');
  if (!isCheckedIn.value && locationType.value !== 'Office') reasons.push(`Absen dari lokasi ${ATTENDANCE_LOCATION_LABELS[locationType.value]}.`);
  if (nearest.value && !nearest.value.isInside) reasons.push(`Anda berada ${Math.round(nearest.value.distance)} m dari ${nearest.value.area.name}, di luar radius ${nearest.value.area.radius_meter} m.`);
  if (isEarlyCheckout.value) reasons.push('Absen pulang sebelum jam pulang.');
  return reasons;
});
const notesRequired = computed(() => noteReasons.value.length > 0);

const schema = toTypedSchema(z.object({
  notes: z.string().max(1000, 'Catatan maksimal 1000 karakter'),
}).superRefine((data, ctx) => {
  if (notesRequired.value && !data.notes.trim()) {
    ctx.addIssue({ code: 'custom', path: ['notes'], message: 'Catatan wajib diisi untuk kondisi di atas' });
  }
}));

const { handleSubmit, values } = useForm({
  validationSchema: schema,
  initialValues: { notes: '' },
});

const { mutate: checkIn, isPending: isCheckingIn } = useCheckInMutation();
const { mutate: checkOut, isPending: isCheckingOut } = useCheckOutMutation();
const isSubmitting = computed(() => isCheckingIn.value || isCheckingOut.value);

const goToday = () => router.push({ name: 'student.attendances.today' });

const onSubmit = handleSubmit((formValues) => {
  const shot = captured.value;
  if (!shot) return;

  const base = {
    latitude: shot.latitude,
    longitude: shot.longitude,
    is_mock_location: shot.isMockLocation,
    notes: formValues.notes.trim() || null,
    selfie_image: shot.file,
  };

  if (isCheckedIn.value) {
    checkOut(base, { onSuccess: goToday });
  } else {
    checkIn({ ...base, attendance_location: locationType.value }, { onSuccess: goToday });
  }
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="isCheckedIn ? 'Absen Pulang' : 'Absen Masuk'"
      :subtitle="`Verifikasi wajah · Lokasi ${ATTENDANCE_LOCATION_LABELS[locationType]}`"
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
        <img v-if="previewUrl" :src="previewUrl" alt="Foto absensi" class="mx-auto max-h-96 w-full object-contain" />
      </div>

      <div class="flex flex-wrap gap-2 text-xs">
        <span class="flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-slate-600">
          <MapPin class="w-3.5 h-3.5" /> Akurasi GPS ±{{ Math.round(captured.accuracy) }} m
        </span>
        <span v-if="nearest" class="flex items-center gap-1.5 rounded-full px-3 py-1" :class="nearest.isInside ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'">
          <CheckCircle2 v-if="nearest.isInside" class="w-3.5 h-3.5" />
          <TriangleAlert v-else class="w-3.5 h-3.5" />
          {{ nearest.isInside ? 'Dalam radius' : 'Di luar radius' }} {{ nearest.area.name }} ({{ Math.round(nearest.distance) }} m)
        </span>
      </div>

      <div v-if="notesRequired" class="space-y-1 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
        <p class="flex items-center gap-2 font-bold"><TriangleAlert class="w-4 h-4" /> Catatan wajib diisi</p>
        <ul class="list-disc pl-6 text-xs">
          <li v-for="reason in noteReasons" :key="reason">{{ reason }}</li>
        </ul>
      </div>

      <FormField v-slot="{ componentField }" name="notes">
        <FormItem>
          <FormLabel>Catatan {{ notesRequired ? '(Wajib)' : '(Opsional)' }}</FormLabel>
          <FormControl>
            <Textarea v-bind="componentField" rows="3" :disabled="isSubmitting" placeholder="Tuliskan keterangan kehadiran Anda..." />
          </FormControl>
          <FormDescription>{{ values.notes?.length ?? 0 }}/1000 karakter</FormDescription>
          <FormMessage />
        </FormItem>
      </FormField>

      <div class="grid grid-cols-2 gap-3">
        <Button type="button" variant="outline" size="lg" :disabled="isSubmitting" @click="handleRetake">
          <RotateCcw class="w-4 h-4" /> Ulangi
        </Button>
        <Button type="submit" variant="navy" size="lg" :disabled="isSubmitting">
          <Loader2 v-if="isSubmitting" class="w-4 h-4 animate-spin" />
          <Send v-else class="w-4 h-4" />
          Kirim
        </Button>
      </div>
    </form>
  </div>
</template>
