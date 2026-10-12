<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import PageHeader from '@/components/ui/PageHeader.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import MobileOnlyNotice from './_components/MobileOnlyNotice.vue';
import { useTodayAttendanceQuery } from '@/hooks/Student/Attendances/attendance.queries';
import { isMobileDevice, requestMotionPermission } from '@/lib/device';
import { Building2, CalendarClock, Camera, Clock, History, Laptop, Loader2, LogIn, LogOut, MapPin, TriangleAlert, Trees } from 'lucide-vue-next';
import {
  ATTENDANCE_LOCATION_LABELS,
  ATTENDANCE_LOCATION_OPTIONS,
  ATTENDANCE_STATUS_LABELS,
  ATTENDANCE_STATUS_VARIANTS,
} from '@/types/Student/Attendances/attendance';
import type { AttendanceLocation } from '@/types/Student/Attendances/attendance';

const router = useRouter();
const isMobile = isMobileDevice();

const { data, isLoading } = useTodayAttendanceQuery();
const today = computed(() => data.value?.data ?? null);
const attendance = computed(() => today.value?.attendance ?? null);

const isCheckedIn = computed(() => !!attendance.value?.check_in_at);
const isCheckedOut = computed(() => !!attendance.value?.check_out_at);

const LOCATION_ICONS = { Office: Building2, Field: Trees, Remote: Laptop } as const;

// Setelah check-in, lokasi mengikuti catatan check-in (backend memakai lokasi saat masuk)
const selectedLocation = ref<AttendanceLocation>('Office');
const currentLocation = computed<AttendanceLocation>(() => attendance.value?.attendance_location ?? selectedLocation.value);

const motionError = ref('');
const isPreparing = ref(false);

const formatTime = (value: string | null | undefined) => (value ? value.slice(0, 5) : '-');
const formatDateTime = (value: string | null | undefined) =>
  value ? new Date(value).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-';
const formatDate = (value: string | null | undefined) =>
  value ? new Date(value).toLocaleDateString('id-ID', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }) : '-';

// Izin sensor gerak iOS harus diminta dari klik pengguna, jadi dilakukan sebelum membuka kamera
const startAttendance = async () => {
  motionError.value = '';
  isPreparing.value = true;
  const permission = await requestMotionPermission();
  isPreparing.value = false;
  if (permission === 'denied') {
    motionError.value = 'Izin sensor gerak ditolak. Izinkan sensor gerak agar absensi dapat diverifikasi.';
    return;
  }
  router.push({ name: 'student.attendances.camera', query: { location: currentLocation.value } });
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      title="Absensi Hari Ini"
      subtitle="Absen masuk dan pulang dengan verifikasi wajah. Wajib berkedip dan menoleh agar tidak dapat diwakilkan dengan foto."
      :icon="Camera"
    >
      <template #action>
        <Button variant="outline" @click="router.push({ name: 'student.attendances' })">
          <History class="w-4 h-4" /> Riwayat Absensi
        </Button>
      </template>
    </PageHeader>

    <MobileOnlyNotice v-if="!isMobile" />

    <div v-else-if="isLoading" class="flex justify-center p-12 bg-white rounded-2xl border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <div v-else-if="!today" class="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
      <TriangleAlert class="w-10 h-10 text-amber-500" />
      <p class="font-bold text-navy-internity">Tidak ada penempatan PKL aktif hari ini</p>
      <p class="max-w-sm text-sm text-slate-500">Absensi dapat dilakukan setelah penempatan PKL Anda aktif.</p>
    </div>

    <template v-else>
      <!-- Status hari ini -->
      <section class="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <CalendarClock class="w-5 h-5 text-teal-internity" />
            <h2 class="text-lg font-bold text-navy-internity">{{ formatDate(today.schedule_date) }}</h2>
          </div>
          <Badge v-if="isCheckedOut" variant="success">Selesai</Badge>
          <Badge v-else-if="isCheckedIn" variant="warning">Sedang Bekerja</Badge>
          <Badge v-else variant="secondary">Belum Absen</Badge>
        </div>

        <div class="grid grid-cols-3 gap-3 text-center">
          <div class="rounded-xl bg-slate-50 p-3">
            <p class="text-xs text-slate-500">Jam Masuk</p>
            <p class="font-mono text-lg font-bold text-navy-internity">{{ formatTime(today.work_schedule?.work_start_time) }}</p>
          </div>
          <div class="rounded-xl bg-slate-50 p-3">
            <p class="text-xs text-slate-500">Batas Terlambat</p>
            <p class="font-mono text-lg font-bold text-amber-600">{{ formatTime(today.work_schedule?.late_after) }}</p>
          </div>
          <div class="rounded-xl bg-slate-50 p-3">
            <p class="text-xs text-slate-500">Jam Pulang</p>
            <p class="font-mono text-lg font-bold text-navy-internity">{{ formatTime(today.work_schedule?.work_end_time) }}</p>
          </div>
        </div>

        <div v-if="attendance" class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div class="flex items-center gap-3 rounded-xl border border-teal-200 bg-teal-50 p-3">
            <LogIn class="w-5 h-5 text-teal-internity" />
            <div>
              <p class="text-xs text-slate-500">Check-In</p>
              <p class="font-mono font-bold text-navy-internity">{{ formatDateTime(attendance.check_in_at) }}</p>
            </div>
            <Badge :variant="ATTENDANCE_STATUS_VARIANTS[attendance.attendance_status]" class="ml-auto">
              {{ ATTENDANCE_STATUS_LABELS[attendance.attendance_status] }}
            </Badge>
          </div>
          <div class="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <LogOut class="w-5 h-5 text-amber-600" />
            <div>
              <p class="text-xs text-slate-500">Check-Out</p>
              <p class="font-mono font-bold text-navy-internity">{{ isCheckedOut ? formatDateTime(attendance.check_out_at) : 'Belum' }}</p>
            </div>
            <span class="ml-auto flex items-center gap-1 text-xs text-slate-500">
              <MapPin class="w-3.5 h-3.5" /> {{ ATTENDANCE_LOCATION_LABELS[attendance.attendance_location] }}
            </span>
          </div>
        </div>

        <div v-if="today.geofences.length" class="flex flex-wrap gap-2 text-xs text-slate-500">
          <span v-for="area in today.geofences" :key="`${area.id}-${area.name}`" class="flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1">
            <MapPin class="w-3.5 h-3.5 text-teal-internity" /> {{ area.name }} (radius {{ area.radius_meter }} m)
          </span>
        </div>
      </section>

      <!-- Mulai absensi -->
      <section v-if="!isCheckedOut" class="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 class="text-lg font-bold text-navy-internity">{{ isCheckedIn ? 'Absen Pulang' : 'Absen Masuk' }}</h2>

        <div class="space-y-2">
          <p class="text-sm font-semibold text-navy-internity">Lokasi Absen</p>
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
                  {{ option.label }}
                </p>
                <p class="text-xs text-slate-500">{{ option.description }}</p>
              </div>
            </label>
          </RadioGroup>
          <p v-if="isCheckedIn" class="text-xs text-slate-500">Lokasi absen pulang mengikuti lokasi saat absen masuk.</p>
        </div>

        <ul class="space-y-1 rounded-xl bg-slate-50 p-4 text-xs text-slate-600">
          <li class="flex items-center gap-2"><Clock class="w-3.5 h-3.5" /> Siapkan wajah di tempat yang cukup terang.</li>
          <li class="flex items-center gap-2"><Camera class="w-3.5 h-3.5" /> Ikuti instruksi: kedipkan mata, tolehkan kepala kiri-kanan, lalu hadap depan.</li>
          <li class="flex items-center gap-2"><MapPin class="w-3.5 h-3.5" /> Aktifkan GPS dan pegang HP dengan tangan (bukan diletakkan).</li>
        </ul>

        <p v-if="motionError" class="text-sm text-red-600">{{ motionError }}</p>

        <Button variant="navy" size="lg" class="w-full" :disabled="isPreparing" @click="startAttendance">
          <Loader2 v-if="isPreparing" class="w-5 h-5 animate-spin" />
          <Camera v-else class="w-5 h-5" />
          {{ isCheckedIn ? 'Absen Pulang Sekarang' : 'Absen Masuk Sekarang' }}
        </Button>
      </section>
    </template>
  </div>
</template>
