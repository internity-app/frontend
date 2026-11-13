<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import MobileOnlyNotice from './_components/MobileOnlyNotice.vue';
import { useTodayAttendanceQuery } from '@/hooks/Student/Attendances/attendance.queries';
import { useOwnActivePlacementsQuery } from '@/hooks/Student/Placements/ownPlacement.queries';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { isMobileDevice, requestMotionPermission } from '@/lib/device';
import { Building2, CalendarClock, Camera, Clock, History, Laptop, Loader2, LogIn, LogOut, MapPin, TriangleAlert, Trees } from '@lucide/vue';
import {
  ATTENDANCE_LOCATION_OPTIONS,
  ATTENDANCE_STATUS_VARIANTS,
} from '@/types/Student/Attendances/attendance';
import type { AttendanceLocation } from '@/types/Student/Attendances/attendance';
import { formatClock, formatDateWithWeekday, formatTime } from '@/lib/date';

const { t, te } = useI18n();
const route = useRoute();
const router = useRouter();

const labelOf = (section: string, value: string): string => {
  const key = `studentAttendance.attendances.${section}.${value}`;
  return te(key) ? t(key) : value;
};
const isMobile = isMobileDevice();

const { options: placementOptions, isLoading: isLoadingPlacements } = useAuthStore().hasPermission('placements:read') ? useOwnActivePlacementsQuery() : { options: computed(() => []), isLoading: ref(false) };
const queryPlacementId = Array.isArray(route.query.internship_placement_id) ? route.query.internship_placement_id[0] : route.query.internship_placement_id;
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

const motionError = ref('');
const isPreparing = ref(false);

/**
 * Izin sensor gerak iOS harus diminta dari klik pengguna, jadi dilakukan sebelum membuka kamera.
 */
const startAttendance = async (extraQuery: Record<string, string> = {}) => {
  motionError.value = '';
  isPreparing.value = true;
  const permission = await requestMotionPermission();
  isPreparing.value = false;
  if (permission === 'denied') {
    motionError.value = t('studentAttendance.attendances.today.motionDenied');
    return;
  }
  router.push({ name: 'student.attendances.camera', query: { location: currentLocation.value, internship_placement_id: placementId.value, ...extraQuery } });
};
</script>

<template>
  <div class="space-y-6">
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

    <div v-else-if="isLoading" class="flex justify-center p-12 bg-white rounded-2xl border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <div v-else-if="!today" class="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
      <TriangleAlert class="w-10 h-10 text-amber-500" />
      <p class="font-bold text-navy-internity">{{ t('studentAttendance.attendances.today.noPlacementTitle') }}</p>
      <p class="max-w-sm text-sm text-slate-500">{{ t('studentAttendance.attendances.today.noPlacementDescription') }}</p>
    </div>

    <template v-else>
      <section v-if="hasMultiplePlacements" class="space-y-2 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <p class="text-sm font-semibold text-navy-internity">{{ t('studentAttendance.attendances.today.placementLabel') }}</p>
        <Select :model-value="placementId ? String(placementId) : undefined" @update:model-value="(val) => { selectedPlacementId = Number(val); }">
          <SelectTrigger class="w-full"><SelectValue :placeholder="t('studentAttendance.attendances.today.placementPlaceholder')" /></SelectTrigger>
          <SelectContent>
            <SelectItem v-for="option in placementOptions" :key="option.placementId" :value="String(option.placementId)">{{ option.label }}</SelectItem>
          </SelectContent>
        </Select>
      </section>

      <section class="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <CalendarClock class="w-5 h-5 text-teal-internity" />
            <h2 class="text-lg font-bold text-navy-internity">{{ formatDateWithWeekday(today.schedule_date, 'long') }}</h2>
          </div>
          <Badge v-if="isCheckedOut" variant="success">{{ t('studentAttendance.attendances.today.done') }}</Badge>
          <Badge v-else-if="isCheckedIn" variant="navy">{{ t('studentAttendance.attendances.today.working') }}</Badge>
          <Badge v-else variant="warning">{{ t('studentAttendance.attendances.today.notCheckedIn') }}</Badge>
        </div>

        <div class="grid grid-cols-3 gap-3 text-center">
          <div class="rounded-xl bg-slate-50 p-3">
            <p class="text-xs text-slate-500">{{ t('studentAttendance.attendances.today.workStart') }}</p>
            <p class="font-mono text-lg font-bold text-navy-internity">{{ formatClock(today.work_schedule?.work_start_time) }}</p>
          </div>
          <div class="rounded-xl bg-slate-50 p-3">
            <p class="text-xs text-slate-500">{{ t('studentAttendance.attendances.today.lateAfter') }}</p>
            <p class="font-mono text-lg font-bold text-amber-600">{{ formatClock(today.work_schedule?.late_after) }}</p>
          </div>
          <div class="rounded-xl bg-slate-50 p-3">
            <p class="text-xs text-slate-500">{{ t('studentAttendance.attendances.today.workEnd') }}</p>
            <p class="font-mono text-lg font-bold text-navy-internity">{{ formatClock(today.work_schedule?.work_end_time) }}</p>
          </div>
        </div>

        <div v-if="attendance" class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div class="flex items-center gap-3 rounded-xl border border-teal-200 bg-teal-50 p-3">
            <LogIn class="w-5 h-5 text-teal-internity" />
            <div>
              <p class="text-xs text-slate-500">{{ t('studentAttendance.attendances.today.checkIn') }}</p>
              <p class="font-mono font-bold text-navy-internity">{{ formatTime(attendance.check_in_at) || '-' }}</p>
            </div>
            <Badge :variant="ATTENDANCE_STATUS_VARIANTS[attendance.attendance_status]" class="ml-auto">
              {{ labelOf('status', attendance.attendance_status) }}
            </Badge>
          </div>
          <div class="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <LogOut class="w-5 h-5 text-amber-600" />
            <div>
              <p class="text-xs text-slate-500">{{ t('studentAttendance.attendances.today.checkOut') }}</p>
              <p class="font-mono font-bold text-navy-internity">{{ isCheckedOut ? (formatTime(attendance.check_out_at) || '-') : t('studentAttendance.attendances.today.notYet') }}</p>
            </div>
            <span class="ml-auto flex items-center gap-1 text-xs text-slate-500">
              <MapPin class="w-3.5 h-3.5" /> {{ labelOf('location', attendance.attendance_location) }}
            </span>
          </div>
        </div>

        <div v-if="today.geofences.length" class="flex flex-wrap gap-2 text-xs text-slate-500">
          <span v-for="area in today.geofences" :key="`${area.id}-${area.name}`" class="flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1">
            <MapPin class="w-3.5 h-3.5 text-teal-internity" /> {{ t('studentAttendance.attendances.today.geofenceRadius', { name: area.name, radius: area.radius_meter }) }}
          </span>
        </div>
      </section>

      <section v-if="!isCheckedOut" class="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 class="text-lg font-bold text-navy-internity">{{ isCheckedIn ? t('studentAttendance.attendances.today.checkOutTitle') : t('studentAttendance.attendances.today.checkInTitle') }}</h2>

        <div class="space-y-2">
          <p class="text-sm font-semibold text-navy-internity">{{ t('studentAttendance.attendances.today.locationLabel') }}</p>
          <RadioGroup
            :model-value="currentLocation"
            :disabled="isCheckedIn"
            class="grid grid-cols-1 gap-3 sm:grid-cols-3"
            @update:model-value="(val) => { selectedLocation = String(val) as AttendanceLocation; }"
          >
            <label
              v-for="option in ATTENDANCE_LOCATION_OPTIONS"
              :key="option.value"
              class="flex items-start gap-3 rounded-xl border p-4 transition-colors"
              :class="[
                currentLocation === option.value ? 'border-teal-internity bg-teal-50' : 'border-slate-200 bg-white',
                isCheckedIn ? 'cursor-not-allowed opacity-70' : 'cursor-pointer hover:bg-slate-50',
              ]"
            >
              <RadioGroupItem :value="option.value" class="mt-1" />
              <div>
                <p class="flex items-center gap-2 text-sm font-bold text-navy-internity">
                  <component :is="LOCATION_ICONS[option.value]" class="w-4 h-4 text-teal-internity" />
                  {{ labelOf('location', option.value) }}
                </p>
                <p class="text-xs text-slate-500">{{ labelOf('locationDescription', option.value) }}</p>
              </div>
            </label>
          </RadioGroup>
          <p v-if="isCheckedIn" class="text-xs text-slate-500">{{ t('studentAttendance.attendances.today.checkOutLocationHint') }}</p>
        </div>

        <ul class="space-y-1 rounded-xl bg-slate-50 p-4 text-xs text-slate-600">
          <li class="flex items-center gap-2"><Clock class="w-3.5 h-3.5" /> {{ t('studentAttendance.attendances.today.tipLight') }}</li>
          <li class="flex items-center gap-2"><Camera class="w-3.5 h-3.5" /> {{ t('studentAttendance.attendances.today.tipInstruction') }}</li>
          <li class="flex items-center gap-2"><MapPin class="w-3.5 h-3.5" /> {{ t('studentAttendance.attendances.today.tipGps') }}</li>
        </ul>

        <p v-if="motionError" class="text-sm text-red-600">{{ motionError }}</p>

        <Button variant="navy" size="lg" class="w-full" :disabled="isPreparing" @click="startAttendance()">
          <Loader2 v-if="isPreparing" class="w-5 h-5 animate-spin" />
          <Camera v-else class="w-5 h-5" />
          {{ isCheckedIn ? t('studentAttendance.attendances.today.checkOutNow') : t('studentAttendance.attendances.today.checkInNow') }}
        </Button>
      </section>

      <section class="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div class="space-y-1">
          <h2 class="text-lg font-bold text-navy-internity">{{ t('studentAttendance.attendances.today.overtimeTitle') }}</h2>
          <p class="text-sm text-slate-500">{{ t('studentAttendance.attendances.today.overtimeDescription') }}</p>
        </div>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Button variant="outline" size="lg" :disabled="isPreparing" @click="startAttendance({ session_type: 'Overtime', step: 'in' })">
            <LogIn class="w-5 h-5" /> {{ t('studentAttendance.attendances.today.overtimeCheckIn') }}
          </Button>
          <Button variant="outline" size="lg" :disabled="isPreparing" @click="startAttendance({ session_type: 'Overtime', step: 'out' })">
            <LogOut class="w-5 h-5" /> {{ t('studentAttendance.attendances.today.overtimeCheckOut') }}
          </Button>
        </div>
      </section>
    </template>
  </div>
</template>
