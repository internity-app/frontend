<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { toast } from '@/lib/toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useAuthStore } from '@/stores/auth';
import { useBranchesQuery } from '@/hooks/Company/Branches/branch.queries';
import { Loader2, Save, X, LocateFixed } from 'lucide-vue-next';
import type { Geofence, GeofencePayload } from '@/types/Company/Geofences/geofence';

export type GeofenceFormPayload = GeofencePayload;

const props = defineProps<{
  geofence?: Geofence | null;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: GeofenceFormPayload): void;
}>();

const router = useRouter();
const route = useRoute();

const isEdit = computed(() => !!props.geofence);

// Cabang yang boleh dipilih sudah dibatasi backend sesuai akun (perusahaan sendiri)
const branchFilters = computed(() => ({ page: 1, per_page: 100 }));
// GET company/branches butuh company-branches:read; tanpa izin itu pilihan cabang tidak dimuat (bukan 403)
const authStore = useAuthStore();
const canReadBranches = computed(() => authStore.hasPermission('company-branches:read'));
const { data: branchesData, isLoading: isLoadingBranches } = useBranchesQuery(branchFilters, canReadBranches);
// Catatan: membuat/mengubah geofence membutuhkan pilihan cabang, jadi company-branches:read diperlukan di sini
const branchOptions = computed(() => branchesData.value?.data?.data ?? []);

// Mengikuti StoreGeofenceRequest / UpdateGeofenceRequest
const schema = toTypedSchema(z.object({
  company_branch_id: z.number({ message: 'Cabang wajib dipilih' }).min(1, 'Cabang wajib dipilih'),
  name: z.string().trim().max(100, 'Nama maksimal 100 karakter').nullable().optional(),
  latitude: z.number({ message: 'Latitude wajib diisi' }).min(-90, 'Latitude minimal -90').max(90, 'Latitude maksimal 90'),
  longitude: z.number({ message: 'Longitude wajib diisi' }).min(-180, 'Longitude minimal -180').max(180, 'Longitude maksimal 180'),
  radius_meter: z.number({ message: 'Radius wajib diisi' }).int('Radius harus bilangan bulat').min(1, 'Radius minimal 1 meter'),
  is_active: z.boolean().optional(),
}));

interface GeofenceFormValues {
  company_branch_id: number;
  name: string | null;
  latitude: number;
  longitude: number;
  radius_meter: number;
  is_active: boolean;
}

// Dari halaman cabang: /company/geofences/create?branch=ID
const presetBranch = Number(route.query.branch);
const g = props.geofence;

const { handleSubmit, setFieldValue, values } = useForm<GeofenceFormValues>({
  validationSchema: schema,
  initialValues: {
    company_branch_id: g?.company_branch_id ?? (Number.isFinite(presetBranch) && presetBranch > 0 ? presetBranch : 0),
    name: g?.name ?? null,
    latitude: g ? Number(g.latitude) : (undefined as unknown as number),
    longitude: g ? Number(g.longitude) : (undefined as unknown as number),
    radius_meter: g?.radius_meter ?? 100,
    is_active: g?.is_active ?? true,
  },
});

const useMyLocation = () => {
  if (!navigator.geolocation) {
    toast.error('Peramban tidak mendukung pengambilan lokasi.');
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (position) => {
      setFieldValue('latitude', Number(position.coords.latitude.toFixed(7)));
      setFieldValue('longitude', Number(position.coords.longitude.toFixed(7)));
    },
    () => toast.error('Tidak dapat mengambil lokasi. Izinkan akses lokasi pada peramban.'),
    { enableHighAccuracy: true }
  );
};

const onSubmit = handleSubmit((formValues) => {
  emit('submit', {
    company_branch_id: formValues.company_branch_id,
    name: formValues.name?.trim() || null,
    latitude: formValues.latitude,
    longitude: formValues.longitude,
    radius_meter: formValues.radius_meter,
    is_active: formValues.is_active,
  });
});

const toStr = (value: number | null | undefined) => (value ? String(value) : undefined);
</script>

<template>
  <form class="bg-white rounded-md border shadow-sm p-6 space-y-8" @submit.prevent="onSubmit">
    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">Informasi Geofence</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField name="company_branch_id">
          <FormItem>
            <FormLabel>Cabang</FormLabel>
            <Select
              :model-value="toStr(values.company_branch_id)"
              :disabled="isLoadingBranches"
              @update:model-value="(val) => setFieldValue('company_branch_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue :placeholder="isLoadingBranches ? 'Memuat cabang...' : 'Pilih Cabang'" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="branch in branchOptions" :key="branch.id" :value="String(branch.id)">
                  {{ branch.name }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="name">
          <FormItem>
            <FormLabel>Nama Area (Opsional)</FormLabel>
            <FormControl>
              <Input placeholder="Contoh: Gedung Utama" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <div class="space-y-4">
      <div class="flex items-center justify-between border-b pb-2">
        <h3 class="text-lg font-bold text-slate-800">Lokasi &amp; Radius</h3>
        <Button type="button" variant="outline" size="sm" @click="useMyLocation">
          <LocateFixed class="w-4 h-4 " />
          Gunakan Lokasi Saya
        </Button>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <FormField v-slot="{ componentField }" name="latitude">
          <FormItem>
            <FormLabel>Latitude</FormLabel>
            <FormControl>
              <Input type="number" step="any" placeholder="-6.2088" class="w-full" v-bind="componentField" @update:model-value="(v) => componentField.onInput(v === '' ? undefined : Number(v))" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="longitude">
          <FormItem>
            <FormLabel>Longitude</FormLabel>
            <FormControl>
              <Input type="number" step="any" placeholder="106.8456" class="w-full" v-bind="componentField" @update:model-value="(v) => componentField.onInput(v === '' ? undefined : Number(v))" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="radius_meter">
          <FormItem>
            <FormLabel>Radius (meter)</FormLabel>
            <FormControl>
              <Input type="number" min="1" step="1" placeholder="100" class="w-full" v-bind="componentField" @update:model-value="(v) => componentField.onInput(v === '' ? undefined : Number(v))" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <div class="flex items-center gap-2">
        <input
          id="geofence-active"
          type="checkbox"
          :checked="values.is_active"
          class="h-4 w-4 rounded border-slate-300 text-teal-internity focus:ring-teal-internity"
          @change="(e) => setFieldValue('is_active', (e.target as HTMLInputElement).checked)"
        />
        <label for="geofence-active" class="text-sm font-medium cursor-pointer">Geofence aktif (Opsional)</label>
      </div>
    </div>

    <div class="pt-6 flex justify-end gap-3 border-t border-slate-100">
      <Button type="button" variant="outline" @click="router.push({ name: 'company.geofences' })">
        <X class="w-4 h-4 " />
        Batal
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
        <Save v-else class="w-4 h-4 " />
        {{ isEdit ? 'Simpan Perubahan' : 'Simpan Data' }}
      </Button>
    </div>
  </form>
</template>
