<script setup lang="ts">
import { ref, computed, defineAsyncComponent, type Component } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DetailCallout,
  DetailEmptyState,
  DetailField,
  DetailFieldGrid,
  DetailHero,
  DetailLayout,
  DetailLoading,
  DetailMetaItem,
  DetailPage,
  DetailSection,
  DetailSteps,
  DetailTopBar,
} from '@/components/ui/detail';
import ImagePreviewDialog from '@/components/shared/ImagePreviewDialog.vue';
import { useImagePreview } from '@/composables/Common/useImagePreview';
import type { PreviewImage } from '@/types/Common/imagePreview';

const MapPicker = defineAsyncComponent(() => import('@/components/shared/MapPicker.vue'));
import type { DetailStep } from '@/types/Common/detail';
import { useAttendanceDetailQuery } from '@/hooks/Student/Attendances/attendance.queries';
import VerifyAttendanceDialog from './_components/VerifyAttendanceDialog.vue';
import { formatDateTimeShort, formatDateWithWeekday, formatTime } from '@/lib/date';
import { LOCATION_BADGE, getAttendanceLabel, getInitials } from '@/lib/display';
import {
  CalendarCheck,
  CircleAlert,
  CircleCheck,
  ExternalLink,
  Image as ImageIcon,
  ListChecks,
  LogIn,
  LogOut,
  MapPin,
  Radar,
  ShieldCheck,
  TriangleAlert,
  Building2,
  Clock,
  GraduationCap,
  IdCard,
  School,
} from '@lucide/vue';
import {
  ATTENDANCE_STATUS_VARIANTS,
  ATTENDANCE_VERIFICATION_VARIANTS,
} from '@/types/Student/Attendances/attendance';
import type { AttendanceFile } from '@/types/Student/Attendances/attendance';
import type { MapPoint, MapPointKind } from '@/types/map';

interface AttendanceSession {
  key: string;
  label: string;
  icon: Component;
  iconClass: string;
  time: string;
  photo: AttendanceFile | null;
  photoLabel: string;
  photoIndex: number;
  mapLink: string | null;
  notes: string | null;
}

const { t } = useI18n();
const mapsUrl = (latitude: string | number | null, longitude: string | number | null): string | null =>
  latitude !== null && longitude !== null && latitude !== '' && longitude !== ''
    ? `https://www.google.com/maps?q=${latitude},${longitude}`
    : null;
const route = useRoute();

const authStore = useAuthStore();
const canValidate = computed(() => authStore.hasPermission('validate-attendances:approve'));

const attendanceId = computed(() => Number(route.params.id) || null);
const { data, isLoading } = useAttendanceDetailQuery(attendanceId);
const attendance = computed(() => data.value?.data ?? null);
const isVoidedLeave = computed(() =>
  !!attendance.value && (attendance.value.attendance_status === 'Leave' || attendance.value.voided_attendance_snapshot !== null),
);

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

const hasLocationCheck = computed(() => attendance.value?.distance_meter !== null && attendance.value?.distance_meter !== undefined);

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

const studentName = computed(() => attendance.value?.internship_placement?.student?.full_name || t('studentAttendance.attendances.studentFallback'));
const placementLabel = computed(() => {
  const placement = attendance.value?.internship_placement;
  const parts = [placement?.company?.name, placement?.company_branch?.name].filter((part): part is string => !!part);
  return parts.length > 0 ? parts.join(' · ') : null;
});
const placementStudent = computed(() => attendance.value?.internship_placement?.student ?? null);
const dateLabel = computed(() => (attendance.value ? formatDateWithWeekday(attendance.value.attendance_date ?? attendance.value.created_at) : ''));

const sessions = computed<AttendanceSession[]>(() => {
  const item = attendance.value;
  if (!item) return [];
  return [
    {
      key: 'checkIn',
      label: t('studentAttendance.attendances.detail.pointCheckIn'),
      icon: LogIn,
      iconClass: 'bg-teal-50 text-teal-internity',
      time: formatTime(item.check_in_at) || '-',
      photo: item.check_in_file,
      photoLabel: t('studentAttendance.attendances.detail.checkInPhoto'),
      photoIndex: 0,
      mapLink: mapsUrl(item.check_in_latitude, item.check_in_longitude),
      notes: item.check_in_notes,
    },
    {
      key: 'checkOut',
      label: t('studentAttendance.attendances.detail.pointCheckOut'),
      icon: LogOut,
      iconClass: 'bg-amber-50 text-amber-600',
      time: item.check_out_at ? formatTime(item.check_out_at) : t('studentAttendance.attendances.detail.notYet'),
      photo: item.check_out_file,
      photoLabel: t('studentAttendance.attendances.detail.checkOutPhoto'),
      photoIndex: item.check_in_file ? 1 : 0,
      mapLink: mapsUrl(item.check_out_latitude, item.check_out_longitude),
      notes: item.check_out_notes,
    },
  ];
});

const steps = computed<DetailStep[]>(() => {
  const item = attendance.value;
  if (!item) return [];
  const verification = item.verification_status;
  return [
    {
      key: 'checkIn',
      title: t('studentAttendance.attendances.detail.steps.checkIn'),
      description: item.check_in_at ? formatTime(item.check_in_at) : t('studentAttendance.attendances.detail.steps.notDone'),
      status: item.check_in_at ? 'done' : 'current',
    },
    {
      key: 'checkOut',
      title: t('studentAttendance.attendances.detail.steps.checkOut'),
      description: item.check_out_at ? formatTime(item.check_out_at) : t('studentAttendance.attendances.detail.steps.notDone'),
      status: item.check_out_at ? 'done' : item.check_in_at ? 'current' : 'pending',
    },
    {
      key: 'verification',
      title: t('studentAttendance.attendances.detail.steps.verification'),
      description: verification ? getAttendanceLabel('verification', verification) : t('studentAttendance.attendances.detail.steps.notDone'),
      status: verification === 'Approved' ? 'done' : verification === 'Rejected' ? 'rejected' : verification ? 'current' : 'pending',
    },
  ];
});
</script>

<template>
  <DetailPage>
    <DetailTopBar
      :title="t('studentAttendance.attendances.detail.title')"
      :subtitle="dateLabel"
      back-url="/dashboard/student/attendances"
      :icon="CalendarCheck"
    >
      <template v-if="canValidate && attendance?.verification_status === 'Pending' && !isVoidedLeave" #actions>
        <Button variant="navy" @click="showVerifyDialog = true">
          <ShieldCheck class="w-4 h-4" />
          {{ t('studentAttendance.attendances.detail.validate') }}
        </Button>
      </template>
    </DetailTopBar>

    <DetailLoading v-if="isLoading" />

    <template v-else-if="attendance">
      <DetailHero :title="studentName" :initials="getInitials(studentName)">
        <template #badges>
          <Badge v-if="attendance.attendance_status" :variant="ATTENDANCE_STATUS_VARIANTS[attendance.attendance_status]">
            {{ getAttendanceLabel('status', attendance.attendance_status) }}
          </Badge>
          <Badge v-if="attendance.verification_status" :variant="ATTENDANCE_VERIFICATION_VARIANTS[attendance.verification_status]">
            {{ getAttendanceLabel('verification', attendance.verification_status) }}
          </Badge>
          <Badge
            v-if="attendance.attendance_location && LOCATION_BADGE[attendance.attendance_location]"
            :variant="LOCATION_BADGE[attendance.attendance_location].variant"
            class="gap-1.5 px-2.5 py-1"
          >
            <component :is="LOCATION_BADGE[attendance.attendance_location].icon" class="w-3.5 h-3.5" />
            {{ getAttendanceLabel('location', attendance.attendance_location) }}
          </Badge>
          <Badge v-if="hasLocationCheck" :variant="attendance.is_inside_geofence ? 'success' : 'warning'" class="gap-1.5 px-2.5 py-1">
            <component :is="attendance.is_inside_geofence ? CircleCheck : CircleAlert" class="w-3.5 h-3.5" />
            {{ attendance.is_inside_geofence ? t('studentAttendance.attendances.insideRadius') : t('studentAttendance.attendances.outsideRadius') }} ({{ t('studentAttendance.attendances.detail.distanceValue', { value: attendance.distance_meter }) }})
          </Badge>
          <Badge v-if="attendance.is_overtime" variant="teal">{{ t('studentAttendance.attendances.overtime') }}</Badge>
          <Badge v-if="attendance.session_type === 'Overtime'" variant="tealOutline">{{ t('studentAttendance.attendances.sessionOvertime') }}</Badge>
          <Badge v-if="attendance.is_overtime_candidate" variant="warning">{{ t('studentAttendance.attendances.overtimeCandidate') }}</Badge>
          <Badge v-if="attendance.is_mock_location" variant="destructive">
            <TriangleAlert class="w-3 h-3" /> {{ t('studentAttendance.attendances.detail.fakeGpsIndication') }}
          </Badge>
        </template>
        <template #meta>
          <DetailMetaItem :label="t('ui.studentIdentity.nis')" :value="placementStudent?.student_number || '-'" :icon="IdCard" />
          <DetailMetaItem v-if="placementStudent?.class?.name" :label="t('ui.studentIdentity.class')" :value="placementStudent.class.name" :icon="School" />
          <DetailMetaItem v-if="placementStudent?.class?.major?.name" :label="t('ui.studentIdentity.major')" :value="placementStudent.class.major.name" :icon="GraduationCap" />
          <DetailMetaItem :label="t('studentAttendance.attendances.detail.date')" :value="dateLabel" :icon="CalendarCheck" />
          <DetailMetaItem :label="t('studentAttendance.attendances.detail.checkInTime')" :value="formatTime(attendance.check_in_at) || '-'" :icon="LogIn" />
          <DetailMetaItem :label="t('studentAttendance.attendances.detail.checkOutTime')" :value="attendance.check_out_at ? formatTime(attendance.check_out_at) : '-'" :icon="LogOut" />
          <DetailMetaItem :label="t('studentAttendance.attendances.detail.placement')" :value="placementLabel" :icon="Building2" />
        </template>
      </DetailHero>

      <DetailLayout>
        <DetailCallout v-if="attendance.is_mock_location" variant="danger" :title="t('studentAttendance.attendances.detail.fakeGpsIndication')">
          {{ t('studentAttendance.attendances.detail.fakeGpsDescription') }}
        </DetailCallout>

        <DetailCallout
          v-if="attendance.voided_attendance_snapshot"
          variant="info"
          :title="t('studentAttendance.attendances.detail.voidedLeaveTitle')"
        >
          <div class="space-y-1 text-sm">
            <p>{{ t('studentAttendance.attendances.detail.voidedLeaveDescription') }}</p>
            <p v-if="attendance.voided_attendance_snapshot.check_in_at">
              <span class="font-semibold">{{ t('studentAttendance.attendances.detail.voidedOriginalCheckIn') }}:</span>
              {{ formatTime(attendance.voided_attendance_snapshot.check_in_at) }}
              <template v-if="attendance.voided_attendance_snapshot.check_out_at">
                &ndash; {{ formatTime(attendance.voided_attendance_snapshot.check_out_at) }}
              </template>
            </p>
            <p v-if="attendance.voided_attendance_snapshot.voided_at">
              <span class="font-semibold">{{ t('studentAttendance.attendances.detail.voidedAt') }}:</span>
              {{ formatDateTimeShort(attendance.voided_attendance_snapshot.voided_at) }}
            </p>
          </div>
        </DetailCallout>

        <DetailSection
          :title="t('studentAttendance.attendances.detail.sections.attendance')"
          :description="t('studentAttendance.attendances.detail.sections.attendanceDescription')"
          :icon="Clock"
        >
          <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div v-for="session in sessions" :key="session.key" class="space-y-4 rounded-md bg-slate-50 p-4">
              <div class="flex items-center gap-3">
                <span :class="['flex size-10 shrink-0 items-center justify-center rounded-md', session.iconClass]">
                  <component :is="session.icon" class="size-5" />
                </span>
                <div class="min-w-0">
                  <p class="text-xs font-semibold uppercase tracking-wide text-slate-400">{{ session.label }}</p>
                  <p class="text-lg font-bold text-navy-internity">{{ session.time }}</p>
                </div>
              </div>

              <button
                v-if="session.photo"
                type="button"
                class="group block w-full cursor-pointer overflow-hidden rounded-md bg-slate-100 text-left"
                :aria-label="`${t('studentAttendance.attendances.detail.viewPhoto')}: ${session.photoLabel}`"
                @click="openPhoto(session.photoIndex)"
              >
                <img :src="session.photo.file_path" :alt="session.photoLabel" class="h-40 w-full object-cover transition group-hover:opacity-90" />
              </button>
              <div v-else class="flex items-center gap-2 rounded-md border border-dashed border-slate-200 px-3 py-6 text-sm text-slate-400">
                <ImageIcon class="size-4 shrink-0" /> {{ t('studentAttendance.attendances.detail.noPhoto') }}
              </div>

              <a
                v-if="session.mapLink"
                :href="session.mapLink"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1 text-xs font-medium text-teal-internity hover:underline"
              >
                <ExternalLink class="w-3.5 h-3.5" /> {{ t('studentAttendance.attendances.detail.viewOnMap') }}
              </a>

              <DetailField v-if="session.notes" :label="t('studentAttendance.attendances.detail.note')">
                <span class="whitespace-pre-line font-normal text-slate-600">{{ session.notes }}</span>
              </DetailField>
            </div>
          </div>
        </DetailSection>

        <DetailSection
          v-if="attendancePoints.length > 0"
          :title="t('studentAttendance.attendances.detail.mapLocation')"
          :description="t('studentAttendance.attendances.detail.sections.mapDescription')"
          :icon="MapPin"
        >
          <div class="space-y-3">
            <MapPicker
              :points="attendancePoints"
              readonly
            />
            <div class="flex flex-wrap items-center gap-4 text-xs text-slate-500">
              <span class="inline-flex items-center gap-1.5">
                <MapPin class="w-4 h-4 text-emerald-500" />{{ t('studentAttendance.attendances.detail.pointCheckIn') }}
              </span>
              <span class="inline-flex items-center gap-1.5">
                <MapPin class="w-4 h-4 text-amber-500" />{{ t('studentAttendance.attendances.detail.pointCheckOut') }}
              </span>
            </div>
          </div>
        </DetailSection>

        <template #aside>
          <DetailSection
            :title="t('studentAttendance.attendances.detail.sections.flow')"
            :description="t('studentAttendance.attendances.detail.sections.flowDescription')"
            :icon="ListChecks"
          >
            <DetailSteps :items="steps" />
            <DetailCallout v-if="attendance.notes" class="mt-6" variant="info" :title="t('studentAttendance.attendances.detail.supervisorNotes')">
              {{ attendance.notes }}
            </DetailCallout>
            <DetailCallout v-if="attendance.overtime_notes" class="mt-4" variant="warning" :title="t('studentAttendance.attendances.detail.overtimeNotes')">
              {{ attendance.overtime_notes }}
            </DetailCallout>
          </DetailSection>

          <DetailSection
            v-if="hasLocationCheck"
            :title="t('studentAttendance.attendances.detail.sections.geofence')"
            :description="t('studentAttendance.attendances.detail.sections.geofenceDescription')"
            :icon="Radar"
          >
            <DetailFieldGrid :columns="1">
              <DetailField :label="t('studentAttendance.attendances.detail.distance')" :value="t('studentAttendance.attendances.detail.distanceValue', { value: attendance.distance_meter })" />
              <DetailField :label="t('studentAttendance.attendances.detail.geofenceResult')">
                <Badge :variant="attendance.is_inside_geofence ? 'success' : 'warning'">
                  {{ attendance.is_inside_geofence ? t('studentAttendance.attendances.insideRadius') : t('studentAttendance.attendances.outsideRadius') }}
                </Badge>
              </DetailField>
            </DetailFieldGrid>
          </DetailSection>
        </template>
      </DetailLayout>
    </template>

    <DetailEmptyState
      v-else
      :icon="CalendarCheck"
      :title="t('studentAttendance.attendances.detail.notFoundTitle')"
      :description="t('studentAttendance.attendances.detail.notFoundDescription')"
    />

    <VerifyAttendanceDialog v-if="canValidate" v-model:open="showVerifyDialog" :attendance="attendance" />
    <ImagePreviewDialog v-model:open="previewOpen" :images="previewImages" :start-index="previewStart" />
  </DetailPage>
</template>
