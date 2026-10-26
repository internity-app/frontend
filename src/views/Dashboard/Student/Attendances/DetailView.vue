<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import MapPicker from '@/components/ui/MapPicker.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import ImagePreviewDialog from '@/components/ui/ImagePreviewDialog.vue';
import { useImagePreview } from '@/composables/Common/useImagePreview';
import type { PreviewImage } from '@/types/Common/imagePreview';
import { useAttendanceDetailQuery } from '@/hooks/Student/Attendances/attendance.queries';
import VerifyAttendanceDialog from './_components/VerifyAttendanceDialog.vue';
import { formatDateWithWeekday, formatTime } from '@/lib/date';
import { LOCATION_BADGE, mapsUrl } from './_components/attendanceHelpers';
import { CalendarCheck, CircleAlert, CircleCheck, ExternalLink, Image as ImageIcon, Loader2, LogIn, LogOut, MapPin, ShieldCheck, TriangleAlert } from 'lucide-vue-next';
import {
  ATTENDANCE_STATUS_VARIANTS,
  ATTENDANCE_VERIFICATION_VARIANTS,
} from '@/types/Student/Attendances/attendance';
import type { MapPoint, MapPointKind } from '@/types/map';

const { t, te } = useI18n();
const route = useRoute();

const labelOf = (section: string, value: string): string => {
  const key = `studentAttendance.attendances.${section}.${value}`;
  return te(key) ? t(key) : value;
};
const authStore = useAuthStore();
const canValidate = computed(() => authStore.hasPermission('validate-attendances:approve'));

const attendanceId = computed(() => Number(route.params.id) || null);
const { data, isLoading } = useAttendanceDetailQuery(attendanceId);
const attendance = computed(() => data.value?.data ?? null);

const showVerifyDialog = ref(false);

const { open: previewOpen, images: previewImages, startIndex: previewStart, show: showPreview } = useImagePreview();

const openPhoto = (index: number) => {
  const item = attendance.value;
  if (!item) return;
  const photos: PreviewImage[] = [];
  if (item.check_in_file) photos.push({ url: item.check_in_file.file_path, title: t('studentAttendance.attendances.detail.checkInPhoto') });
  if (item.check_out_file) photos.push({ url: item.check_out_file.file_path, title: t('studentAttendance.attendances.detail.checkOutPhoto') });
  showPreview(photos, index);
};

/** Area presensi dikirim backend bersama detail presensi; kosong untuk presensi tanpa pengecekan lokasi. */
const area = computed(() => {
  const item = attendance.value?.geofence;
  if (!item) return null;
  const latitude = Number(item.latitude);
  const longitude = Number(item.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  return {
    latitude,
    longitude,
    radius: item.radius_meter,
    label: item.name || t('studentAttendance.attendances.detail.pointOffice'),
    radiusLabel: t('studentAttendance.attendances.detail.geofenceRadius', { meter: item.radius_meter }),
    branchName: item.company_branch?.name ?? null,
  };
});

const areaDetails = computed(() => (area.value ? [area.value.radiusLabel, ...(area.value.branchName ? [area.value.branchName] : [])] : []));

const attendancePoints = computed<MapPoint[]>(() => {
  const item = attendance.value;
  if (!item) return [];

  const fakeGpsLine = item.is_mock_location ? [t('studentAttendance.attendances.detail.fakeGpsIndication')] : [];

  const candidates: Array<{ kind: MapPointKind; label: string; time: string | null; latitude: string | number | null; longitude: string | number | null }> = [
    { kind: 'checkIn', label: t('studentAttendance.attendances.detail.pointCheckIn'), time: item.check_in_at, latitude: item.check_in_latitude, longitude: item.check_in_longitude },
    { kind: 'checkOut', label: t('studentAttendance.attendances.detail.pointCheckOut'), time: item.check_out_at, latitude: item.check_out_latitude, longitude: item.check_out_longitude },
  ];

  return candidates.flatMap((candidate) => {
    if (candidate.latitude === null || candidate.longitude === null || candidate.latitude === '' || candidate.longitude === '') return [];
    const latitude = Number(candidate.latitude);
    const longitude = Number(candidate.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return [];
    const timeLine = candidate.time ? [formatTime(candidate.time)] : [];
    return [{ kind: candidate.kind, label: candidate.label, latitude, longitude, details: [...timeLine, ...fakeGpsLine] }];
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('studentAttendance.attendances.detail.title')"
      :subtitle="attendance ? `${attendance.internship_placement?.student?.full_name || t('studentAttendance.attendances.studentFallback')} · ${formatDateWithWeekday(attendance.attendance_date ?? attendance.created_at)}` : t('studentAttendance.attendances.detail.loading')"
      backUrl="/dashboard/student/attendances"
      :icon="CalendarCheck"
    >
      <template #action>
        <Button v-if="canValidate && attendance && attendance.verification_status !== 'Approved'" variant="navy" @click="showVerifyDialog = true">
          <ShieldCheck class="w-4 h-4" />
          {{ t('studentAttendance.attendances.detail.validate') }}
        </Button>
      </template>
    </SubpageHeader>

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <div v-else-if="attendance" class="bg-white rounded-md border shadow-sm p-6 space-y-4 text-sm">
      <div class="flex flex-wrap gap-2">
        <Badge v-if="attendance.attendance_status" :variant="ATTENDANCE_STATUS_VARIANTS[attendance.attendance_status]">
          {{ labelOf('status', attendance.attendance_status) }}
        </Badge>
        <Badge v-if="attendance.verification_status" :variant="ATTENDANCE_VERIFICATION_VARIANTS[attendance.verification_status]">
          {{ labelOf('verification', attendance.verification_status) }}
        </Badge>
        <Badge
          v-if="attendance.attendance_location && LOCATION_BADGE[attendance.attendance_location]"
          :variant="LOCATION_BADGE[attendance.attendance_location].variant"
          class="gap-1.5 px-2.5 py-1"
        >
          <component :is="LOCATION_BADGE[attendance.attendance_location].icon" class="w-3.5 h-3.5" />
          {{ labelOf('location', attendance.attendance_location) }}
        </Badge>
        <Badge v-if="attendance.geofence_id" :variant="attendance.is_inside_geofence ? 'success' : 'warning'" class="gap-1.5 px-2.5 py-1">
          <component :is="attendance.is_inside_geofence ? CircleCheck : CircleAlert" class="w-3.5 h-3.5" />
          {{ attendance.is_inside_geofence ? t('studentAttendance.attendances.insideRadius') : t('studentAttendance.attendances.outsideRadius') }}{{ attendance.distance_meter !== null ? ` (${attendance.distance_meter} m)` : '' }}
        </Badge>
        <Badge v-if="attendance.is_overtime" variant="teal">{{ t('studentAttendance.attendances.overtime') }}</Badge>
        <Badge v-if="attendance.session_type === 'Overtime'" variant="secondary">{{ t('studentAttendance.attendances.sessionOvertime') }}</Badge>
        <Badge v-if="attendance.is_overtime_candidate" variant="warning">{{ t('studentAttendance.attendances.overtimeCandidate') }}</Badge>
        <Badge v-if="attendance.is_mock_location" variant="destructive">
          <TriangleAlert class="w-3 h-3" /> {{ t('studentAttendance.attendances.detail.fakeGpsIndication') }}
        </Badge>
      </div>

      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <p class="text-xs text-slate-500">{{ t('studentAttendance.attendances.detail.student') }}</p>
          <p class="font-bold text-navy-internity">{{ attendance.internship_placement?.student?.full_name || '-' }}</p>
          <p class="text-xs text-slate-500">{{ attendance.internship_placement?.student?.student_number || '-' }}</p>
        </div>
        <div>
          <p class="text-xs text-slate-500">{{ t('studentAttendance.attendances.detail.placement') }}</p>
          <p class="font-semibold text-slate-700">{{ attendance.internship_placement?.company?.name || '-' }}</p>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div class="space-y-3 rounded-xl border border-slate-200 p-4">
          <p class="flex items-center gap-2 font-bold text-navy-internity">
            <LogIn class="w-4 h-4 text-teal-internity" /> {{ t('studentAttendance.attendances.detail.checkInLabel', { time: formatTime(attendance.check_in_at) || '-' }) }}
          </p>
          <div class="flex flex-wrap items-center gap-3">
            <Button v-if="attendance.check_in_file" type="button" variant="outline" size="sm" @click="openPhoto(0)">
              <ImageIcon class="w-4 h-4" /> {{ t('studentAttendance.attendances.detail.viewPhoto') }}
            </Button>
            <p v-else class="text-xs text-slate-400">{{ t('studentAttendance.attendances.detail.noPhoto') }}</p>
            <a
              v-if="mapsUrl(attendance.check_in_latitude, attendance.check_in_longitude)"
              :href="mapsUrl(attendance.check_in_latitude, attendance.check_in_longitude) ?? undefined"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1 text-xs text-teal-internity hover:underline"
            >
              <ExternalLink class="w-3.5 h-3.5" /> {{ t('studentAttendance.attendances.detail.viewOnMap') }}
            </a>
          </div>
          <p v-if="attendance.check_in_notes" class="rounded-lg bg-slate-50 p-2 text-xs text-slate-600">"{{ attendance.check_in_notes }}"</p>
        </div>

        <div class="space-y-3 rounded-xl border border-slate-200 p-4">
          <p class="flex items-center gap-2 font-bold text-navy-internity">
            <LogOut class="w-4 h-4 text-amber-600" /> {{ t('studentAttendance.attendances.detail.checkOutLabel', { time: attendance.check_out_at ? formatTime(attendance.check_out_at) : t('studentAttendance.attendances.detail.notYet') }) }}
          </p>
          <div class="flex flex-wrap items-center gap-3">
            <Button v-if="attendance.check_out_file" type="button" variant="outline" size="sm" @click="openPhoto(attendance.check_in_file ? 1 : 0)">
              <ImageIcon class="w-4 h-4" /> {{ t('studentAttendance.attendances.detail.viewPhoto') }}
            </Button>
            <p v-else class="text-xs text-slate-400">{{ t('studentAttendance.attendances.detail.noPhoto') }}</p>
            <a
              v-if="mapsUrl(attendance.check_out_latitude, attendance.check_out_longitude)"
              :href="mapsUrl(attendance.check_out_latitude, attendance.check_out_longitude) ?? undefined"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1 text-xs text-teal-internity hover:underline"
            >
              <ExternalLink class="w-3.5 h-3.5" /> {{ t('studentAttendance.attendances.detail.viewOnMap') }}
            </a>
          </div>
          <p v-if="attendance.check_out_notes" class="rounded-lg bg-slate-50 p-2 text-xs text-slate-600">"{{ attendance.check_out_notes }}"</p>
        </div>
      </div>

      <div v-if="attendancePoints.length > 0 || area" class="space-y-2">
        <p class="text-xs text-slate-500">{{ t('studentAttendance.attendances.detail.mapLocation') }}</p>
        <MapPicker
          :latitude="area?.latitude"
          :longitude="area?.longitude"
          :radius="area?.radius"
          :main-label="area?.label"
          :main-details="areaDetails"
          :radius-label="area?.radiusLabel"
          :points="attendancePoints"
          readonly
        />
        <div class="flex flex-wrap items-center gap-4 text-xs text-slate-500">
          <span v-if="area" class="inline-flex items-center gap-1.5">
            <MapPin class="w-4 h-4 text-teal-internity" />{{ area.label }}
          </span>
          <span class="inline-flex items-center gap-1.5">
            <MapPin class="w-4 h-4 text-emerald-500" />{{ t('studentAttendance.attendances.detail.pointCheckIn') }}
          </span>
          <span class="inline-flex items-center gap-1.5">
            <MapPin class="w-4 h-4 text-amber-500" />{{ t('studentAttendance.attendances.detail.pointCheckOut') }}
          </span>
        </div>
      </div>

      <div v-if="attendance.notes">
        <p class="text-xs text-slate-500">{{ t('studentAttendance.attendances.detail.supervisorNotes') }}</p>
        <p class="whitespace-pre-line text-slate-700">{{ attendance.notes }}</p>
      </div>
    </div>

    <VerifyAttendanceDialog v-if="canValidate" v-model:open="showVerifyDialog" :attendance="attendance" />
    <ImagePreviewDialog v-model:open="previewOpen" :images="previewImages" :start-index="previewStart" />
  </div>
</template>
