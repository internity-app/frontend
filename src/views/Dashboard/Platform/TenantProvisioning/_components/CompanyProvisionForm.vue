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
import type { ProvisionCompanyPayload } from '@/types/Platform/TenantProvisioning/tenantProvisioning';
import type { ApiErrorResponse } from '@/types/api';
import type { MapCoordinate } from '@/types/map';

defineProps<{
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: ProvisionCompanyPayload, onInvalid: (errors: ApiErrorResponse['errors']) => void): void;
}>();

const router = useRouter();

const optionalNumber = (schema: z.ZodNumber) =>
  z.preprocess(
    (value) => (value === '' || value === null || value === undefined || (typeof value === 'number' && Number.isNaN(value)) ? null : Number(value)),
    schema.nullable()
  );

const schema = toTypedSchema(z.object({
  name: z.string().trim().min(1, 'Nama perusahaan wajib diisi').max(150, 'Nama perusahaan maksimal 150 karakter'),
  email: z.string().trim().email('Format email tidak valid').max(150, 'Email maksimal 150 karakter').or(z.literal('')).nullable().optional(),
  website: z.string().trim().url('Format URL tidak valid').max(255, 'Website maksimal 255 karakter').or(z.literal('')).nullable().optional(),
  description: z.string().nullable().optional(),
  headquarter: z.object({
    name: z.string().trim().min(1, 'Nama kantor pusat wajib diisi').max(150, 'Nama maksimal 150 karakter'),
    address: z.string().nullable().optional(),
    latitude: optionalNumber(z.number({ message: 'Latitude harus berupa angka' }).min(-90, 'Latitude minimal -90').max(90, 'Latitude maksimal 90')),
    longitude: optionalNumber(z.number({ message: 'Longitude harus berupa angka' }).min(-180, 'Longitude minimal -180').max(180, 'Longitude maksimal 180')),
    geofence_radius: optionalNumber(z.number({ message: 'Radius harus berupa angka' }).int('Radius harus bilangan bulat').min(10, 'Radius minimal 10 meter').max(1000, 'Radius maksimal 1000 meter')),
  }),
  admin: z.object({
    username: z.string().trim().min(3, 'Username minimal 3 karakter').max(50, 'Username maksimal 50 karakter'),
    full_name: z.string().trim().min(1, 'Nama lengkap wajib diisi').max(150, 'Nama maksimal 150 karakter'),
    email: z.string().trim().min(1, 'Email wajib diisi').email('Format email tidak valid').max(150, 'Email maksimal 150 karakter'),
    password: z.string().min(8, 'Password minimal 8 karakter'),
    position: z.string().max(100, 'Jabatan maksimal 100 karakter').nullable().optional(),
  }),
}));

interface CompanyProvisionValues {
  name: string;
  email: string | null;
  website: string | null;
  description: string | null;
  headquarter: {
    name: string;
    address: string | null;
    latitude: number | null;
    longitude: number | null;
    geofence_radius: number | null;
  };
  admin: {
    username: string;
    full_name: string;
    email: string;
    password: string;
    position: string | null;
  };
}

const { handleSubmit, setFieldValue, setFieldError, values } = useForm<CompanyProvisionValues>({
  validationSchema: schema,
  initialValues: {
    name: '',
    email: null,
    website: null,
    description: null,
    headquarter: { name: '', address: null, latitude: null, longitude: null, geofence_radius: null },
    admin: { username: '', full_name: '', email: '', password: '', position: null },
  },
});

const onMapSelect = ({ latitude, longitude }: MapCoordinate) => {
  setFieldValue('headquarter.latitude', latitude);
  setFieldValue('headquarter.longitude', longitude);
};

const applyBackendErrors = (errors: ApiErrorResponse['errors']) => {
  if (!errors) return;
  const paths = [
    'name', 'email', 'website', 'description',
    'headquarter.name', 'headquarter.address', 'headquarter.latitude', 'headquarter.longitude', 'headquarter.geofence_radius',
    'admin.username', 'admin.full_name', 'admin.email', 'admin.password', 'admin.position',
  ] as const;
  for (const path of paths) {
    const message = errors[path]?.[0];
    if (message) setFieldError(path, message);
  }
};

const onSubmit = handleSubmit((formValues) => {
  const payload: ProvisionCompanyPayload = {
    name: formValues.name.trim(),
    email: formValues.email?.trim() || null,
    website: formValues.website?.trim() || null,
    description: formValues.description?.trim() || null,
    headquarter: {
      name: formValues.headquarter.name.trim(),
      address: formValues.headquarter.address?.trim() || null,
      latitude: formValues.headquarter.latitude ?? null,
      longitude: formValues.headquarter.longitude ?? null,
      geofence_radius: formValues.headquarter.geofence_radius ?? null,
    },
    admin: {
      username: formValues.admin.username.trim(),
      full_name: formValues.admin.full_name.trim(),
      email: formValues.admin.email.trim(),
      password: formValues.admin.password,
      position: formValues.admin.position?.trim() || null,
    },
  };

  emit('submit', payload, applyBackendErrors);
});
</script>

<template>
  <form class="bg-white rounded-md border shadow-sm p-6 space-y-8" @submit.prevent="onSubmit">
    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">Data Perusahaan</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="name">
          <FormItem class="md:col-span-2">
            <FormLabel>Nama Perusahaan</FormLabel>
            <FormControl>
              <Input placeholder="Contoh: PT Teknologi Nusantara" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="email">
          <FormItem>
            <FormLabel>Email Perusahaan (Opsional)</FormLabel>
            <FormControl>
              <Input type="email" placeholder="info@perusahaan.com" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="website">
          <FormItem>
            <FormLabel>Website (Opsional, diawali https)</FormLabel>
            <FormControl>
              <Input placeholder="perusahaan.com (awali dengan https)" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="description">
          <FormItem class="md:col-span-2">
            <FormLabel>Deskripsi (Opsional)</FormLabel>
            <FormControl>
              <Textarea rows="3" placeholder="Deskripsi singkat perusahaan..." v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">Kantor Pusat</h3>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="headquarter.name">
          <FormItem>
            <FormLabel>Nama Kantor Pusat</FormLabel>
            <FormControl>
              <Input placeholder="Contoh: Kantor Pusat Jakarta" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="headquarter.address">
          <FormItem>
            <FormLabel>Alamat (Opsional)</FormLabel>
            <FormControl>
              <Input placeholder="Alamat lengkap kantor pusat" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <MapPicker
        :latitude="values.headquarter.latitude"
        :longitude="values.headquarter.longitude"
        :radius="values.headquarter.geofence_radius"
        @select="onMapSelect"
      />

      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <FormField v-slot="{ componentField }" name="headquarter.latitude">
          <FormItem>
            <FormLabel>Latitude (Opsional)</FormLabel>
            <FormControl>
              <Input type="number" step="any" placeholder="-6.2088" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="headquarter.longitude">
          <FormItem>
            <FormLabel>Longitude (Opsional)</FormLabel>
            <FormControl>
              <Input type="number" step="any" placeholder="106.8456" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="headquarter.geofence_radius">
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
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">Akun Admin Perusahaan</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="admin.full_name">
          <FormItem>
            <FormLabel>Nama Lengkap</FormLabel>
            <FormControl>
              <Input placeholder="Nama admin perusahaan" class="w-full" v-bind="componentField" />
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
              <Input type="email" placeholder="admin@perusahaan.com" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="admin.position">
          <FormItem>
            <FormLabel>Jabatan (Opsional)</FormLabel>
            <FormControl>
              <Input placeholder="Contoh: HRD Manager" class="w-full" v-bind="componentField" />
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
        Buat Perusahaan
      </Button>
    </div>
  </form>
</template>
