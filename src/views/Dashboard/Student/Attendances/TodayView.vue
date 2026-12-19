<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import PageHeader from '@/components/shared/PageHeader.vue';
import NoPlacementState from '@/components/shared/NoPlacementState.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import MobileOnlyNotice from './_components/MobileOnlyNotice.vue';
import { useTodayAttendanceQuery } from '@/hooks/Student/Attendances/attendance.queries';
import { useOwnActivePlacementsQuery } from '@/hooks/Student/Placements/ownPlacement.queries';
import { isMobileDevice, requestMotionPermission } from '@/lib/domain/device';
import { toast } from '@/lib/toast';
import {
  Building2, Camera, CheckCircle2, History, Laptop, Loader2, LogIn, LogOut,
  MapPin, RefreshCw, ShieldAlert, Trees,
} from '@lucide/vue';
import {
  ATTENDANCE_LOCATION_OPTIONS,
  ATTENDANCE_STATUS_VARIANTS,
} from '@/types/Student/Attendances/attendance';
import type { AttendanceGeofence, AttendanceLocation } from '@/types/Student/Attendances/attendance';
import { formatClock, formatDateWithWeekday, formatTime } from '@/lib/date';
import { getAttendanceLabel } from '@/lib/display';
import { intlLocale } from '@/lib/locale';

const NOTES_MAX_LENGTH = 200;

const haversineMeters = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadius = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const { t } = useI18n();
const route = useRoute();
const router = useRouter();

const isMobile = isMobileDevice();

const now = ref(new Date());
let clockTimer: ReturnType<typeof setInterval> | null = null;

const liveTime = computed(() =>
  now.value.toLocaleTimeString(intlLocale(), { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
);

const { options: placementOptions, isLoading: isLoadingPlacements } = useAuthStore().hasPermission('placements:read')
  ? useOwnActivePlacementsQuery()
  : { options: computed(() => []), isLoading: ref(false) };
const queryPlacementId = Array.isArray(route.query.internship_placement_id)
  ? route.query.internship_placement_id[0]
  : route.query.internship_placement_id;
const selectedPlacementId = ref<number | undefined>(queryPlacementId ? Number(queryPlacementId) : undefined);
const placementId = computed(() => selectedPlacementId.value ?? placementOptions.value[0]?.placementId);
const hasMultiplePlacements = computed(() => placementOptions.value.length > 1);

const { data, isLoading } = useTodayAttendanceQuery(placementId, computed(() => !isLoadingPlacements.value));
const today = computed(() => data.value?.data ?? null);
const attendance = computed(() => today.value?.attendance ?? null);

const isCheckedIn = computed(() => !!attendance.value?.check_in_at);
const isCheckedOut = computed(() => !!attendance.value?.check_out_at);

const LOCATION_ICONS = { Office: Building2, Field: Trees, Remote: Laptop } as const;

const selectedLocation = ref<AttendanceLocation>('Office');
const currentLocation = computed<AttendanceLocation>(() => attendance.value?.attendance_location ?? selectedLocation.value);
const isOffice = computed(() => currentLocation.value === 'Office');
const notes = ref('');

const gpsLocation = ref<{ latitude: number; longitude: number; accuracy: number; isMock: boolean } | null>(null);
const isFetchingGps = ref(false);
const gpsError = ref(false);

const fetchGps = () => {
  if (!isMobile || !('geolocation' in navigator)) return;
  isFetchingGps.value = true;
  gpsError.value = false;
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      gpsLocation.value = {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        accuracy: pos.coords.accuracy,
        isMock: pos.coords.accuracy === 0,
      };
      isFetchingGps.value = false;
    },
    () => {
      gpsError.value = true;
      isFetchingGps.value = false;
    },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
  );
};

onMounted(() => {
  clockTimer = setInterval(() => {
    now.value = new Date();
  }, 1000);
  fetchGps();
});

onBeforeUnmount(() => {
  if (clockTimer) clearInterval(clockTimer);
});

const closestGeofence = computed<{ geofence: AttendanceGeofence; distance: number } | null>(() => {
  const loc = gpsLocation.value;
  const list = today.value?.geofences ?? [];
  if (!loc || list.length === 0) return null;

  let best: { geofence: AttendanceGeofence; distance: number } | null = null;
  for (const geofence of list) {
    const distance = haversineMeters(loc.latitude, loc.longitude, geofence.latitude, geofence.longitude);
    if (!best || distance < best.distance) {
      best = { geofence, distance };
    }
  }
  return best;
});

const isInsideGeofence = computed(() => {
  if (!closestGeofence.value) return false;
  return closestGeofence.value.distance <= closestGeofence.value.geofence.radius_meter;
});

const isGpsAnomalous = computed(() => {
  if (isCheckedOut.value || !gpsLocation.value) return false;
  if (!isCheckedIn.value) {
    return isOffice.value && (!isInsideGeofence.value || gpsLocation.value.isMock);
  }
  return gpsLocation.value.isMock;
});

const notesPlaceholder = computed(() => {
  if (!isCheckedIn.value) {
    if (currentLocation.value === 'Remote') return t('studentAttendance.attendances.today.notesHintRemote');
    if (currentLocation.value === 'Field') return t('studentAttendance.attendances.today.notesHintField');
    if (isGpsAnomalous.value) return t('studentAttendance.attendances.today.notesHintAnomaly');
  }
  return t('studentAttendance.attendances.today.notesHintOptional');
});

const isPreparing = ref(false);

const startAttendance = async (extraQuery: Record<string, string> = {}) => {
  const isOvertime = extraQuery.session_type === 'Overtime';
  const trimmedNotes = notes.value.trim();

  if (!isOvertime && !isCheckedIn.value) {
    if (currentLocation.value === 'Remote' && !trimmedNotes) {
      toast.error(t('studentAttendance.attendances.today.notesRequiredRemote'));
      return;
    }
    if (currentLocation.value === 'Field' && !trimmedNotes) {
      toast.error(t('studentAttendance.attendances.today.notesRequiredField'));
      return;
    }
    if (isGpsAnomalous.value && !trimmedNotes) {
      toast.error(t('studentAttendance.attendances.today.notesRequiredAnomaly'));
      return;
    }
  }

  isPreparing.value = true;
  const permission = await requestMotionPermission();
  isPreparing.value = false;
  if (permission === 'denied') {
    toast.error(t('studentAttendance.attendances.today.motionDenied'));
    return;
  }

  router.push({
    name: 'student.attendances.camera',
    query: {
      location: currentLocation.value,
      internship_placement_id: placementId.value,
      ...(trimmedNotes ? { notes: trimmedNotes } : {}),
      ...extraQuery,
    },
  });
};
</script>

<template>
  <div class="space-y-5">
    <PageHeader
      :title="t('studentAttendance.attendances.today.title')"
      :subtitle="t('studentAttendance.attendances.today.subtitle')"
      :icon="Camera"
    >
      <template #action>
        <Button variant="outline" @click="router.push({ name: 'student.attendances' })">
          <History class="w-4 h-4" /> {{ t('studentAttendance.attendances.today.history') }}
        </Button>
      </template>
    </PageHeader>

    <MobileOnlyNotice v-if="!isMobile" />

    <template v-else>
      <section v-if="hasMultiplePlacements" class="space-y-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">{{ t('studentAttendance.attendances.today.placementLabel') }}</p>
        <Select :model-value="placementId ? String(placementId) : undefined" @update:model-value="(val) => { selectedPlacementId = Number(val); }">
          <SelectTrigger class="w-full"><SelectValue :placeholder="t('studentAttendance.attendances.today.placementPlaceholder')" /></SelectTrigger>
          <SelectContent>
            <SelectItem v-for="option in placementOptions" :key="option.placementId" :value="String(option.placementId)">{{ option.label }}</SelectItem>
          </SelectContent>
        </Select>
      </section>

      <div v-if="isLoading" class="flex justify-center rounded-2xl border bg-white p-12 shadow-sm">
        <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
      </div>

      <NoPlacementState v-else-if="!today" />

      <template v-else>
        <section class="overflow-hidden rounded-2xl bg-gradient-to-br from-navy-internity to-teal-dark-internity p-5 text-white shadow-md">
          <div class="flex flex-col items-center text-center">
            <p class="text-xs font-medium text-white/75">{{ formatDateWithWeekday(today.schedule_date, 'long') }}</p>
            <p class="mt-1 font-mono text-4xl font-bold tracking-tight tabular-nums">{{ liveTime }}</p>
            <Badge
              v-if="attendance"
              :variant="ATTENDANCE_STATUS_VARIANTS[attendance.attendance_status]"
              class="mt-2.5"
            >
              {{ getAttendanceLabel('status', attendance.attendance_status) }}
            </Badge>
          </div>

          <div class="mt-5 grid grid-cols-2 gap-3 border-t border-white/15 pt-4">
            <div class="rounded-xl bg-white/10 p-3 text-center backdrop-blur-xs">
              <p class="flex items-center justify-center gap-1 text-xs text-white/75">
                <LogIn class="size-3.5 text-teal-soft-internity" />
                {{ t('studentAttendance.attendances.today.checkIn') }}
              </p>
              <p class="mt-0.5 font-mono text-lg font-bold">
                {{ attendance?.check_in_at ? formatTime(attendance.check_in_at) : '--:--' }}
              </p>
              <p class="text-xs text-white/60">{{ t('studentAttendance.attendances.today.workStart') }} {{ formatClock(today.work_schedule?.work_start_time) }}</p>
            </div>

            <div class="rounded-xl bg-white/10 p-3 text-center backdrop-blur-xs">
              <p class="flex items-center justify-center gap-1 text-xs text-white/75">
                <LogOut class="size-3.5 text-amber-300" />
                {{ t('studentAttendance.attendances.today.checkOut') }}
              </p>
              <p class="mt-0.5 font-mono text-lg font-bold">
                {{ isCheckedOut ? formatTime(attendance?.check_out_at) : '--:--' }}
              </p>
              <p class="text-xs text-white/60">{{ t('studentAttendance.attendances.today.workEnd') }} {{ formatClock(today.work_schedule?.work_end_time) }}</p>
            </div>
          </div>
        </section>

        <section class="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div
            class="flex size-10 shrink-0 items-center justify-center rounded-xl"
            :class="gpsError ? 'bg-red-50 text-red-600' : isOffice && closestGeofence ? (isInsideGeofence ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600') : 'bg-teal-soft-internity/35 text-teal-internity'"
          >
            <Loader2 v-if="isFetchingGps" class="size-5 animate-spin" />
            <MapPin v-else class="size-5" />
          </div>

          <div class="min-w-0 flex-1">
            <p class="text-sm font-bold text-navy-internity">
              <template v-if="isFetchingGps">{{ t('studentAttendance.attendances.today.gpsSearching') }}</template>
              <template v-else-if="gpsError">{{ t('studentAttendance.attendances.today.gpsUnavailable') }}</template>
              <template v-else-if="isOffice && closestGeofence">
                {{ isInsideGeofence ? t('studentAttendance.attendances.insideRadius') : t('studentAttendance.attendances.outsideRadius') }}
              </template>
              <template v-else>{{ t('studentAttendance.attendances.today.gpsReady') }}</template>
            </p>
            <p class="truncate text-xs text-slate-500">
              <template v-if="gpsLocation && isOffice && closestGeofence">
                {{ t('studentAttendance.attendances.today.gpsDistanceSummary', { name: closestGeofence.geofence.name, distance: Math.round(closestGeofence.distance), radius: closestGeofence.geofence.radius_meter }) }}
              </template>
              <template v-else-if="gpsLocation">
                {{ gpsLocation.latitude.toFixed(5) }}, {{ gpsLocation.longitude.toFixed(5) }}
              </template>
              <template v-else>
                {{ t('studentAttendance.attendances.today.gpsRetryHint') }}
              </template>
            </p>
          </div>

          <Button type="button" variant="ghost" size="icon-sm" :disabled="isFetchingGps" :title="t('studentAttendance.attendances.today.refreshGps')" @click="fetchGps">
            <RefreshCw class="size-4" :class="isFetchingGps ? 'animate-spin' : ''" />
          </Button>
        </section>

        <section v-if="!isCheckedOut" class="space-y-4">
          <div class="space-y-2.5">
            <p class="text-sm font-bold text-navy-internity">{{ t('studentAttendance.attendances.today.locationLabel') }}</p>
            <div class="grid grid-cols-3 gap-2.5">
              <button
                v-for="option in ATTENDANCE_LOCATION_OPTIONS"
                :key="option.value"
                type="button"
                :disabled="isCheckedIn"
                class="flex flex-col items-center gap-1.5 rounded-2xl border p-3.5 text-center transition-all"
                :class="[
                  currentLocation === option.value
                    ? 'border-teal-internity bg-teal-soft-internity/25 text-navy-internity shadow-xs'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50',
                  isCheckedIn ? 'cursor-not-allowed opacity-65' : 'cursor-pointer',
                ]"
                @click="selectedLocation = option.value"
              >
                <div
                  class="flex size-9 items-center justify-center rounded-xl"
                  :class="currentLocation === option.value ? 'bg-teal-internity text-white' : 'bg-slate-100 text-slate-500'"
                >
                  <component :is="LOCATION_ICONS[option.value]" class="size-4" />
                </div>
                <span class="text-xs font-bold">{{ getAttendanceLabel('location', option.value) }}</span>
              </button>
            </div>
            <p v-if="isCheckedIn" class="text-xs text-slate-500">{{ t('studentAttendance.attendances.today.checkOutLocationHint') }}</p>
          </div>

          <div
            v-if="isGpsAnomalous"
            class="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-900"
          >
            <ShieldAlert class="mt-0.5 size-5 shrink-0 text-amber-600" />
            <div class="space-y-0.5 text-xs">
              <p class="font-bold">{{ t('studentAttendance.attendances.today.gpsAnomalyTitle') }}</p>
              <p class="text-amber-800">{{ t('studentAttendance.attendances.today.gpsAnomalyDescription') }}</p>
            </div>
          </div>

          <div class="space-y-2">
            <p class="text-sm font-bold text-navy-internity">{{ t('studentAttendance.attendances.today.notesLabel') }}</p>
            <div class="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
              <Textarea
                v-model="notes"
                rows="3"
                :maxlength="NOTES_MAX_LENGTH"
                :placeholder="notesPlaceholder"
                class="resize-none border-0 p-0 shadow-none focus-visible:ring-0"
              />
              <p class="mt-1 text-right text-xs text-slate-400">{{ notes.length }}/{{ NOTES_MAX_LENGTH }}</p>
            </div>
          </div>

          <Button variant="teal" size="lg" class="h-12 w-full rounded-2xl text-sm font-bold shadow-md" :disabled="isPreparing" @click="startAttendance()">
            <Loader2 v-if="isPreparing" class="w-5 h-5 animate-spin" />
            <Camera v-else class="w-5 h-5" />
            {{ isCheckedIn ? t('studentAttendance.attendances.today.checkOutNow') : t('studentAttendance.attendances.today.checkInNow') }}
          </Button>
        </section>

        <section
          v-else
          class="flex items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-700"
        >
          <CheckCircle2 class="size-5 shrink-0" />
          <span>{{ t('studentAttendance.attendances.today.completedNotice') }}</span>
        </section>

        <section class="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div class="space-y-0.5">
            <h2 class="text-sm font-bold text-navy-internity">{{ t('studentAttendance.attendances.today.overtimeTitle') }}</h2>
            <p class="text-xs text-slate-500">{{ t('studentAttendance.attendances.today.overtimeDescription') }}</p>
          </div>
          <div class="grid grid-cols-2 gap-2.5">
            <Button variant="outline" class="rounded-xl" :disabled="isPreparing" @click="startAttendance({ session_type: 'Overtime', step: 'in' })">
              <LogIn class="w-4 h-4" /> {{ t('studentAttendance.attendances.today.overtimeCheckIn') }}
            </Button>
            <Button variant="outline" class="rounded-xl" :disabled="isPreparing" @click="startAttendance({ session_type: 'Overtime', step: 'out' })">
              <LogOut class="w-4 h-4" /> {{ t('studentAttendance.attendances.today.overtimeCheckOut') }}
            </Button>
          </div>
        </section>
      </template>
    </template>
  </div>
</template>
