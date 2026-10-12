<script setup lang="ts">
import { watch, computed } from 'vue';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { MapPin, Save, Loader2 } from 'lucide-vue-next';
import { useSchoolProfileQuery } from '@/hooks/School/Profile/schoolProfile.queries';
import { useUpdateSchoolProfileMutation } from '@/hooks/School/Profile/schoolProfile.mutations';
import type { UpdateSchoolProfilePayload } from '@/types/School/Profile/schoolProfile';

const authStore = useAuthStore();
const canUpdate = computed(() => authStore.hasPermission('school-profile:update'));

const { data, isLoading } = useSchoolProfileQuery();
const { mutate: updateProfile, isPending } = useUpdateSchoolProfileMutation();

// Input kosong dianggap tidak diisi (null); selain itu diubah menjadi angka.
const optionalNumber = (label: string, schema: z.ZodNumber) => z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
  schema.nullable()
).refine((v) => v === null || !Number.isNaN(v), `${label} harus berupa angka`);

// Backend UpdateSchoolProfileRequest
const schema = toTypedSchema(z.object({
  npsn: z.string({ required_error: 'NPSN wajib diisi' }).trim().min(1, 'NPSN wajib diisi').max(50, 'NPSN maksimal 50 karakter'),
  name: z.string({ required_error: 'Nama sekolah wajib diisi' }).trim().min(1, 'Nama sekolah wajib diisi').max(150, 'Nama sekolah maksimal 150 karakter'),
  address: z.string().nullable().optional().transform((v) => (v && v.trim() !== '' ? v.trim() : null)),
  latitude: optionalNumber('Latitude', z.number({ invalid_type_error: 'Latitude harus berupa angka' }).min(-90, 'Latitude minimal -90').max(90, 'Latitude maksimal 90')),
  longitude: optionalNumber('Longitude', z.number({ invalid_type_error: 'Longitude harus berupa angka' }).min(-180, 'Longitude minimal -180').max(180, 'Longitude maksimal 180')),
  // Wajib diisi: kolom geofence_radius di database NOT NULL (default 50), nilai null membuat backend gagal (500)
  geofence_radius: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? undefined : Number(v)),
    z.number({ required_error: 'Radius geofence wajib diisi', invalid_type_error: 'Radius geofence harus berupa angka' })
      .int('Radius geofence harus bilangan bulat')
      .min(10, 'Radius minimal 10 meter')
      .max(1000, 'Radius maksimal 1000 meter')
  ),
}));

const { handleSubmit, resetForm } = useForm({
  validationSchema: schema,
  initialValues: {
    npsn: '',
    name: '',
    address: '',
    latitude: null,
    longitude: null,
    geofence_radius: 50
  }
});

watch(() => data.value?.data, (profile) => {
  if (profile) {
    resetForm({
      values: {
        npsn: profile.npsn || '',
        name: profile.name || '',
        address: profile.address || '',
        latitude: profile.latitude,
        longitude: profile.longitude,
        geofence_radius: profile.geofence_radius ?? 50
      }
    });
  }
}, { immediate: true });

const onSubmit = handleSubmit((formValues) => {
  const payload: UpdateSchoolProfilePayload = formValues;
  updateProfile(payload);
});
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      title="Profil & Geofence Sekolah"
      subtitle="Kelola informasi dasar sekolah dan konfigurasi radius geofence untuk absensi siswa."
      :icon="MapPin"
    />

    <div v-if="isLoading" class="flex justify-center py-12">
      <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-internity"></div>
    </div>

    <form v-else @submit.prevent="onSubmit" class="space-y-6">
      <!-- Informasi Sekolah -->
      <div class="bg-white border border-slate-200 rounded-lg shadow-sm p-6 space-y-5">
        <h3 class="text-base font-bold text-navy-internity">Informasi Sekolah</h3>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormField v-slot="{ componentField }" name="npsn">
            <FormItem>
              <FormLabel>NPSN</FormLabel>
              <FormControl>
                <Input placeholder="Masukkan NPSN sekolah" v-bind="componentField" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>
          <FormField v-slot="{ componentField }" name="name">
            <FormItem>
              <FormLabel>Nama Sekolah</FormLabel>
              <FormControl>
                <Input placeholder="Masukkan nama sekolah" v-bind="componentField" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>
        </div>

        <FormField v-slot="{ componentField }" name="address">
          <FormItem>
            <FormLabel>Alamat (Opsional)</FormLabel>
            <FormControl>
              <Input placeholder="Masukkan alamat sekolah" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <!-- Geo-Location & Geofence -->
      <div class="bg-white border border-slate-200 rounded-lg shadow-sm p-6 space-y-5">
        <h3 class="text-base font-bold text-navy-internity">Geo-Location & Geofence</h3>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
          <FormField v-slot="{ componentField }" name="latitude">
            <FormItem>
              <FormLabel>Latitude (Opsional)</FormLabel>
              <FormControl>
                <Input type="number" step="any" placeholder="-6.xxxxxx" v-bind="componentField" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>
          <FormField v-slot="{ componentField }" name="longitude">
            <FormItem>
              <FormLabel>Longitude (Opsional)</FormLabel>
              <FormControl>
                <Input type="number" step="any" placeholder="106.xxxxxx" v-bind="componentField" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>
        </div>

        <FormField v-slot="{ componentField }" name="geofence_radius">
          <FormItem>
            <FormLabel>Radius Geofence (meter) <span class="text-red-500">*</span></FormLabel>
            <FormControl>
              <Input type="number" min="10" max="1000" placeholder="50" v-bind="componentField" />
            </FormControl>
            <p class="text-xs text-slate-500">Radius batas aman absensi siswa (10 - 1000 meter).</p>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <!-- Submit -->
      <div v-if="canUpdate" class="flex justify-end">
        <Button type="submit" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <Save v-else class="w-4 h-4" />
          Simpan Pembaruan
        </Button>
      </div>
    </form>
  </div>
</template>
