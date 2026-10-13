<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import MapPicker from '@/components/ui/MapPicker.vue';
import { Textarea } from '@/components/ui/textarea';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2, Save, X } from 'lucide-vue-next';
import type { ProvisionSchoolPayload } from '@/types/Platform/TenantProvisioning/tenantProvisioning';
import type { ApiErrorResponse } from '@/types/api';
import type { MapCoordinate } from '@/types/map';

defineProps<{
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: ProvisionSchoolPayload, onInvalid: (errors: ApiErrorResponse['errors']) => void): void;
}>();

const router = useRouter();

const optionalNumber = (schema: z.ZodNumber) =>
  z.preprocess(
    (value) => (value === '' || value === null || value === undefined || (typeof value === 'number' && Number.isNaN(value)) ? null : Number(value)),
    schema.nullable()
  );

const schema = toTypedSchema(z.object({
  name: z.string().trim().min(1, 'Nama sekolah wajib diisi').max(150, 'Nama sekolah maksimal 150 karakter'),
  npsn: z.string().trim().min(1, 'NPSN wajib diisi').max(50, 'NPSN maksimal 50 karakter'),
  address: z.string().nullable().optional(),
  latitude: optionalNumber(z.number({ message: 'Latitude harus berupa angka' }).min(-90, 'Latitude minimal -90').max(90, 'Latitude maksimal 90')),
  longitude: optionalNumber(z.number({ message: 'Longitude harus berupa angka' }).min(-180, 'Longitude minimal -180').max(180, 'Longitude maksimal 180')),
  geofence_radius: optionalNumber(z.number({ message: 'Radius harus berupa angka' }).int('Radius harus bilangan bulat').min(10, 'Radius minimal 10 meter').max(1000, 'Radius maksimal 1000 meter')),
  admin: z.object({
    username: z.string().trim().min(3, 'Username minimal 3 karakter').max(50, 'Username maksimal 50 karakter'),
    full_name: z.string().trim().min(1, 'Nama lengkap wajib diisi').max(150, 'Nama maksimal 150 karakter'),
    email: z.string().trim().min(1, 'Email wajib diisi').email('Format email tidak valid').max(150, 'Email maksimal 150 karakter'),
    password: z.string().min(8, 'Password minimal 8 karakter'),
    phone_number: z.string().max(30, 'Nomor telepon maksimal 30 karakter').nullable().optional(),
  }),
}));

interface SchoolProvisionValues {
  name: string;
  npsn: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  geofence_radius: number | null;
  admin: {
    username: string;
    full_name: string;
    email: string;
    password: string;
    phone_number: string | null;
  };
}

const { handleSubmit, setFieldValue, setFieldError, values } = useForm<SchoolProvisionValues>({
  validationSchema: schema,
  initialValues: {
    name: '',
    npsn: '',
    address: null,
    latitude: null,
    longitude: null,
    geofence_radius: null,
    admin: { username: '', full_name: '', email: '', password: '', phone_number: null },
  },
});

const onMapSelect = ({ latitude, longitude }: MapCoordinate) => {
  setFieldValue('latitude', latitude);
  setFieldValue('longitude', longitude);
};

const applyBackendErrors = (errors: ApiErrorResponse['errors']) => {
  if (!errors) return;
  const paths = ['name', 'npsn', 'address', 'latitude', 'longitude', 'geofence_radius', 'admin.username', 'admin.full_name', 'admin.email', 'admin.password', 'admin.phone_number'] as const;
  for (const path of paths) {
    const message = errors[path]?.[0];
    if (message) setFieldError(path, message);
  }
};

const onSubmit = handleSubmit((formValues) => {
  const payload: ProvisionSchoolPayload = {
    name: formValues.name.trim(),
    npsn: formValues.npsn.trim(),
    address: formValues.address?.trim() || null,
    latitude: formValues.latitude ?? null,
    longitude: formValues.longitude ?? null,
    geofence_radius: formValues.geofence_radius ?? null,
    admin: {
      username: formValues.admin.username.trim(),
      full_name: formValues.admin.full_name.trim(),
      email: formValues.admin.email.trim(),
      password: formValues.admin.password,
      phone_number: formValues.admin.phone_number?.trim() || null,
    },
  };

  emit('submit', payload, applyBackendErrors);
});
</script>

<template>
  <form class="bg-white rounded-md border shadow-sm p-6 space-y-8" @submit.prevent="onSubmit">
    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">Data Sekolah</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="name">
          <FormItem>
            <FormLabel>Nama Sekolah</FormLabel>
            <FormControl>
              <Input placeholder="Contoh: SMK Negeri 1 Jakarta" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="npsn">
          <FormItem>
            <FormLabel>NPSN</FormLabel>
            <FormControl>
              <Input placeholder="Nomor Pokok Sekolah Nasional" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="address">
          <FormItem class="md:col-span-2">
            <FormLabel>Alamat (Opsional)</FormLabel>
            <FormControl>
              <Textarea rows="3" placeholder="Alamat lengkap sekolah..." v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">Lokasi &amp; Radius</h3>

      <MapPicker
        :latitude="values.latitude"
        :longitude="values.longitude"
        :radius="values.geofence_radius"
        @select="onMapSelect"
      />

      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <FormField v-slot="{ componentField }" name="latitude">
          <FormItem>
            <FormLabel>Latitude (Opsional)</FormLabel>
            <FormControl>
              <Input type="number" step="any" placeholder="-6.2088" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="longitude">
          <FormItem>
            <FormLabel>Longitude (Opsional)</FormLabel>
            <FormControl>
              <Input type="number" step="any" placeholder="106.8456" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="geofence_radius">
          <FormItem>
            <FormLabel>Radius Geofence, meter (Opsional)</FormLabel>
            <FormControl>
              <Input type="number" min="10" max="1000" step="1" placeholder="100" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">Akun Admin Sekolah</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="admin.full_name">
          <FormItem>
            <FormLabel>Nama Lengkap</FormLabel>
            <FormControl>
              <Input placeholder="Nama admin sekolah" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="admin.username">
          <FormItem>
            <FormLabel>Username</FormLabel>
            <FormControl>
              <Input placeholder="Minimal 3 karakter" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="admin.email">
          <FormItem>
            <FormLabel>Email</FormLabel>
            <FormControl>
              <Input type="email" placeholder="admin@sekolah.sch.id" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="admin.phone_number">
          <FormItem>
            <FormLabel>Nomor Telepon (Opsional)</FormLabel>
            <FormControl>
              <Input placeholder="08xxxxxxxxxx" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="admin.password">
          <FormItem class="md:col-span-2">
            <FormLabel>Password Awal</FormLabel>
            <FormControl>
              <PasswordInput placeholder="Minimal 8 karakter" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <div class="pt-6 flex justify-end gap-3 border-t border-slate-100">
      <Button type="button" variant="outline" @click="router.push({ name: 'dashboard' })">
        <X class="w-4 h-4" />
        Batal
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
        <Save v-else class="w-4 h-4" />
        Buat Sekolah
      </Button>
    </div>
  </form>
</template>
