<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { useAuthStore } from '@/stores/auth';
import { toast } from '@/lib/toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useCompanyOptionsQuery } from '@/hooks/Company/Branches/branch.queries';
import { Loader2, Save, X, LocateFixed } from 'lucide-vue-next';
import { HOLIDAY_POLICY_OPTIONS, type Branch, type BranchPayload, type HolidayPolicy } from '@/types/Company/Branches/branch';

export type BranchFormPayload = Omit<BranchPayload, 'company_id'> & { company_id?: number };

const props = defineProps<{
  branch?: Branch | null;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: BranchFormPayload): void;
}>();

const router = useRouter();
const authStore = useAuthStore();

const isEdit = computed(() => !!props.branch);
// Akun perusahaan: company_id diambil dari profil (backend juga membatasi ke perusahaannya sendiri)
const needsCompanyField = computed(() => !isEdit.value && !authStore.isCompanyUser);

const canListCompanies = computed(() => needsCompanyField.value && authStore.hasPermission('companies:read'));
const { data: companiesData } = useCompanyOptionsQuery(canListCompanies);
const companyOptions = computed(() => companiesData.value?.data?.data ?? []);

// Angka opsional: input kosong dianggap tidak diisi (null)
const optionalNumber = (schema: z.ZodNumber) =>
  z.preprocess(
    (value) => (value === '' || value === null || value === undefined || (typeof value === 'number' && Number.isNaN(value)) ? null : Number(value)),
    schema.nullable()
  );

// Mengikuti StoreCompanyBranchRequest / UpdateCompanyBranchRequest
const schema = toTypedSchema(z.object({
  company_id: z.number().nullable().optional(),
  name: z.string().trim().min(1, 'Nama cabang wajib diisi').max(150, 'Nama cabang maksimal 150 karakter'),
  address: z.string().nullable().optional(),
  latitude: optionalNumber(z.number({ message: 'Latitude harus berupa angka' }).min(-90, 'Latitude minimal -90').max(90, 'Latitude maksimal 90')),
  longitude: optionalNumber(z.number({ message: 'Longitude harus berupa angka' }).min(-180, 'Longitude minimal -180').max(180, 'Longitude maksimal 180')),
  geofence_radius: optionalNumber(z.number({ message: 'Radius harus berupa angka' }).int('Radius harus bilangan bulat').min(1, 'Radius minimal 1 meter')),
  holiday_policy: z.enum(['AllHolidays', 'NationalHolidaysOnly', 'NoHolidays']).nullable().optional(),
}).superRefine((data, ctx) => {
  if (needsCompanyField.value && !data.company_id) {
    ctx.addIssue({ code: 'custom', path: ['company_id'], message: 'Perusahaan wajib dipilih' });
  }
}));

interface BranchFormValues {
  company_id: number | null;
  name: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  geofence_radius: number | null;
  holiday_policy: HolidayPolicy | null;
}

const b = props.branch;
const toNumber = (value: number | string | null | undefined) => (value === null || value === undefined || value === '' ? null : Number(value));

const { handleSubmit, setFieldValue, values } = useForm<BranchFormValues>({
  validationSchema: schema,
  initialValues: {
    company_id: b?.company_id ?? null,
    name: b?.name ?? '',
    address: b?.address ?? null,
    latitude: toNumber(b?.latitude),
    longitude: toNumber(b?.longitude),
    geofence_radius: b?.geofence_radius ?? null,
    holiday_policy: b?.holiday_policy ?? null,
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
  const payload: BranchFormPayload = {
    name: formValues.name.trim(),
    address: formValues.address?.trim() || null,
    latitude: formValues.latitude ?? null,
    longitude: formValues.longitude ?? null,
    geofence_radius: formValues.geofence_radius ?? null,
    holiday_policy: formValues.holiday_policy ?? null,
  };

  if (!isEdit.value) {
    const companyId = authStore.isCompanyUser ? authStore.companyId : formValues.company_id;
    if (companyId) payload.company_id = companyId;
  }

  emit('submit', payload);
});

const toStr = (value: number | null | undefined) => (value ? String(value) : undefined);
</script>

<template>
  <form class="bg-white rounded-md border shadow-sm p-6 space-y-8" @submit.prevent="onSubmit">
    <!-- Informasi cabang -->
    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">Informasi Cabang</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-if="needsCompanyField" name="company_id">
          <FormItem class="md:col-span-2">
            <FormLabel>Perusahaan</FormLabel>
            <Select
              v-if="companyOptions.length > 0"
              :model-value="toStr(values.company_id)"
              @update:model-value="(val) => setFieldValue('company_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue placeholder="Pilih Perusahaan" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="company in companyOptions" :key="company.id" :value="String(company.id)">
                  {{ company.name }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormControl v-else>
              <Input
                type="number"
                min="1"
                placeholder="ID perusahaan"
                class="w-full"
                :model-value="values.company_id ?? ''"
                @update:model-value="(val) => setFieldValue('company_id', val === '' ? null : Number(val))"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="name">
          <FormItem class="md:col-span-2">
            <FormLabel>Nama Cabang</FormLabel>
            <FormControl>
              <Input placeholder="Contoh: Kantor Pusat Jakarta" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="address">
          <FormItem class="md:col-span-2">
            <FormLabel>Alamat (Opsional)</FormLabel>
            <FormControl>
              <Textarea rows="3" placeholder="Alamat lengkap cabang..." v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="holiday_policy">
          <FormItem class="md:col-span-2">
            <FormLabel>Kebijakan Libur (Opsional)</FormLabel>
            <Select
              :model-value="values.holiday_policy ?? 'none'"
              @update:model-value="(val) => setFieldValue('holiday_policy', val === 'none' ? null : (String(val) as HolidayPolicy))"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue placeholder="Pilih kebijakan libur" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="none">Tidak diatur</SelectItem>
                <SelectItem v-for="opt in HOLIDAY_POLICY_OPTIONS" :key="opt.value" :value="opt.value">
                  {{ opt.label }}
                </SelectItem>
              </SelectContent>
            </Select>
            <p class="text-xs text-slate-500">{{ HOLIDAY_POLICY_OPTIONS.find(o => o.value === values.holiday_policy)?.description }}</p>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <!-- Lokasi -->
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
              <Input type="number" min="1" step="1" placeholder="100" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <div class="pt-6 flex justify-end gap-3 border-t border-slate-100">
      <Button type="button" variant="outline" @click="router.push({ name: 'company.branches' })">
        <X class="w-4 h-4 " />
        Batal
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
        <Save v-else class="w-4 h-4 " />
        Simpan Data
      </Button>
    </div>
  </form>
</template>
