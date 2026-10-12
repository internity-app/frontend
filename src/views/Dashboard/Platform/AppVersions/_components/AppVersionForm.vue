<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import StringListEditor from '@/components/ui/StringListEditor.vue';
import { Loader2, Save, X } from 'lucide-vue-next';
import { APP_VERSION_PLATFORM_OPTIONS, APP_VERSION_PLATFORM_LABELS } from '@/types/Platform/AppVersions/appVersion';
import type { AppVersion, AppVersionPayload, AppVersionPlatform, UpdateAppVersionPayload } from '@/types/Platform/AppVersions/appVersion';

const props = defineProps<{
  version?: AppVersion | null;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'create', payload: AppVersionPayload): void;
  (e: 'update', payload: UpdateAppVersionPayload): void;
}>();

const router = useRouter();
const isEdit = computed(() => !!props.version);

// Angka wajib: input kosong dianggap belum diisi
const requiredInt = (message: string) =>
  z.preprocess(
    (value) => (value === '' || value === null || value === undefined || (typeof value === 'number' && Number.isNaN(value)) ? null : Number(value)),
    z.number({ required_error: message, invalid_type_error: message }).int('Harus bilangan bulat').min(1, 'Minimal 1')
  );

const parseBlacklist = (text: string): number[] =>
  text.split(',').map((part) => part.trim()).filter((part) => part !== '').map(Number);

// Mengikuti StoreAppVersionRequest / UpdateAppVersionRequest
const schema = toTypedSchema(z.object({
  platform: z.enum(['Android', 'iOS', 'Web'], { required_error: 'Platform wajib dipilih', invalid_type_error: 'Platform wajib dipilih' }),
  version: z.string({ required_error: 'Versi wajib diisi' }).trim().min(1, 'Versi wajib diisi').max(32, 'Versi maksimal 32 karakter'),
  build_number: requiredInt('Build number wajib diisi'),
  min_supported_build_number: requiredInt('Build minimum wajib diisi'),
  title: z.string({ required_error: 'Judul wajib diisi' }).trim().min(1, 'Judul wajib diisi').max(255, 'Judul maksimal 255 karakter'),
  changelog: z
    .array(z.string().max(500, 'Setiap butir maksimal 500 karakter'))
    .refine((items) => items.some((item) => item.trim() !== ''), 'Isi minimal 1 butir catatan rilis'),
  download_url: z.string({ required_error: 'URL unduhan wajib diisi' }).trim().min(1, 'URL unduhan wajib diisi').url('Format URL tidak valid'),
  blacklisted_text: z.string().refine(
    (text) => parseBlacklist(text).every((n) => Number.isInteger(n) && n >= 1),
    'Isi dengan angka build dipisah koma, contoh: 101, 102'
  ),
  is_force_update: z.boolean(),
  is_active: z.boolean(),
  released_at: z.string().optional(),
}).superRefine((data, ctx) => {
  if (!isEdit.value && data.min_supported_build_number > data.build_number) {
    ctx.addIssue({ code: 'custom', path: ['min_supported_build_number'], message: 'Build minimum tidak boleh lebih besar dari build number' });
  }
}));

interface AppVersionFormValues {
  platform: AppVersionPlatform | undefined;
  version: string;
  build_number: number | null;
  min_supported_build_number: number | null;
  title: string;
  changelog: string[];
  download_url: string;
  blacklisted_text: string;
  is_force_update: boolean;
  is_active: boolean;
  released_at: string;
}

const v = props.version;

const { handleSubmit, setFieldValue, values } = useForm<AppVersionFormValues>({
  validationSchema: schema,
  initialValues: {
    platform: v?.platform,
    version: v?.version ?? '',
    build_number: v?.build_number ?? null,
    min_supported_build_number: v?.min_supported_build_number ?? null,
    title: v?.title ?? '',
    changelog: v?.changelog.length ? v.changelog : [''],
    download_url: v?.download_url ?? '',
    blacklisted_text: v?.blacklisted_build_numbers.join(', ') ?? '',
    is_force_update: v?.is_force_update ?? false,
    is_active: v?.is_active ?? true,
    released_at: '',
  },
});

const onSubmit = handleSubmit((formValues) => {
  const changelog = formValues.changelog.map((item) => item.trim()).filter((item) => item !== '');
  const blacklisted = parseBlacklist(formValues.blacklisted_text);

  if (isEdit.value) {
    emit('update', {
      title: formValues.title.trim(),
      changelog,
      download_url: formValues.download_url.trim(),
      blacklisted_build_numbers: blacklisted.length ? blacklisted : null,
      is_force_update: formValues.is_force_update,
      is_active: formValues.is_active,
    });
    return;
  }

  if (!formValues.platform || formValues.build_number === null || formValues.min_supported_build_number === null) return;

  const payload: AppVersionPayload = {
    platform: formValues.platform,
    version: formValues.version.trim(),
    build_number: formValues.build_number,
    min_supported_build_number: formValues.min_supported_build_number,
    title: formValues.title.trim(),
    changelog,
    download_url: formValues.download_url.trim(),
    blacklisted_build_numbers: blacklisted.length ? blacklisted : null,
    is_force_update: formValues.is_force_update,
    is_active: formValues.is_active,
  };
  if (formValues.released_at) payload.released_at = new Date(formValues.released_at).toISOString();

  emit('create', payload);
});
</script>

<template>
  <form class="space-y-6" @submit.prevent="onSubmit">
    <!-- Identitas rilis -->
    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <div>
        <h3 class="text-lg font-bold text-navy-internity">Identitas Rilis</h3>
        <p v-if="isEdit" class="text-sm text-slate-500">Platform, versi, dan build tidak dapat diubah setelah rilis dibuat.</p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField name="platform">
          <FormItem>
            <FormLabel>Platform</FormLabel>
            <Select
              :model-value="values.platform"
              :disabled="isEdit"
              @update:model-value="(val) => setFieldValue('platform', String(val) as AppVersionPlatform)"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue placeholder="Pilih platform" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="p in APP_VERSION_PLATFORM_OPTIONS" :key="p" :value="p">{{ APP_VERSION_PLATFORM_LABELS[p] }}</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="version">
          <FormItem>
            <FormLabel>Versi</FormLabel>
            <FormControl>
              <Input v-bind="componentField" :disabled="isEdit" class="w-full" placeholder="Contoh: 1.4.0" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="build_number">
          <FormItem>
            <FormLabel>Build Number</FormLabel>
            <FormControl>
              <Input v-bind="componentField" type="number" min="1" :disabled="isEdit" class="w-full" placeholder="Contoh: 140" />
            </FormControl>
            <FormDescription>Angka yang naik pada setiap rilis; dipakai klien untuk menentukan pembaruan.</FormDescription>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="min_supported_build_number">
          <FormItem>
            <FormLabel>Build Minimum yang Didukung</FormLabel>
            <FormControl>
              <Input v-bind="componentField" type="number" min="1" :disabled="isEdit" class="w-full" placeholder="Contoh: 120" />
            </FormControl>
            <FormDescription>Klien dengan build lebih rendah dipaksa memperbarui.</FormDescription>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-if="!isEdit" v-slot="{ componentField }" name="released_at">
          <FormItem class="md:col-span-2">
            <FormLabel>Tanggal Rilis (Opsional)</FormLabel>
            <FormControl>
              <Input v-bind="componentField" type="datetime-local" class="w-full" />
            </FormControl>
            <FormDescription>Kosongkan untuk memakai waktu saat rilis disimpan.</FormDescription>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <!-- Konten rilis -->
    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <h3 class="text-lg font-bold text-navy-internity">Konten Rilis</h3>

      <FormField v-slot="{ componentField }" name="title">
        <FormItem>
          <FormLabel>Judul Rilis</FormLabel>
          <FormControl>
            <Input v-bind="componentField" class="w-full" placeholder="Contoh: Absensi lebih cepat dan perbaikan bug" />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField name="changelog">
        <FormItem>
          <FormLabel>Catatan Rilis</FormLabel>
          <StringListEditor
            :model-value="values.changelog"
            :max-length="500"
            @update:model-value="(items) => setFieldValue('changelog', items)"
            placeholder="Contoh: Perbaikan tampilan jurnal harian"
            add-label="Tambah Catatan"
          />
          <FormDescription>Satu perubahan per butir, maksimal 500 karakter.</FormDescription>
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField name="download_url">
        <FormItem>
          <FormLabel>URL Unduhan</FormLabel>
          <FormControl>
            <Input
              :model-value="values.download_url"
              class="w-full"
              placeholder="Awali dengan https:// (tautan toko aplikasi atau berkas unduhan)"
              @update:model-value="(val) => setFieldValue('download_url', String(val))"
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>
    </div>

    <!-- Kontrol pembaruan -->
    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <h3 class="text-lg font-bold text-navy-internity">Kontrol Pembaruan</h3>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField name="is_force_update">
          <FormItem>
            <FormLabel>Pembaruan Wajib</FormLabel>
            <Select
              :model-value="values.is_force_update ? 'yes' : 'no'"
              @update:model-value="(val) => setFieldValue('is_force_update', val === 'yes')"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="no">Tidak, pembaruan bersifat anjuran</SelectItem>
                <SelectItem value="yes">Ya, pengguna wajib memperbarui</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="is_active">
          <FormItem>
            <FormLabel>Status Rilis</FormLabel>
            <Select
              :model-value="values.is_active ? 'active' : 'inactive'"
              @update:model-value="(val) => setFieldValue('is_active', val === 'active')"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="active">Aktif, tampil di catatan rilis</SelectItem>
                <SelectItem value="inactive">Nonaktif</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="blacklisted_text">
          <FormItem class="md:col-span-2">
            <FormLabel>Build yang Diblokir (Opsional)</FormLabel>
            <FormControl>
              <Input v-bind="componentField" class="w-full" placeholder="Contoh: 101, 102" />
            </FormControl>
            <FormDescription>Pisahkan dengan koma. Klien pada build ini selalu dipaksa memperbarui.</FormDescription>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <div class="pt-2 flex justify-end gap-3">
      <Button type="button" variant="outline" @click="router.push({ name: 'platform.app-versions' })">
        <X class="w-4 h-4" />
        Batal
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
        <Save v-else class="w-4 h-4" />
        {{ isEdit ? 'Simpan Perubahan' : 'Simpan Rilis' }}
      </Button>
    </div>
  </form>
</template>
