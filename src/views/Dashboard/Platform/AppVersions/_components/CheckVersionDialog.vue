<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge, type BadgeVariants } from '@/components/ui/badge';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCheckAppVersionQuery } from '@/hooks/Platform/AppVersions/appVersion.queries';
import { Loader2, Search, ExternalLink } from 'lucide-vue-next';
import { APP_VERSION_PLATFORM_OPTIONS, APP_VERSION_PLATFORM_LABELS } from '@/types/Platform/AppVersions/appVersion';
import type { AppVersionCheckParams, AppVersionPlatform } from '@/types/Platform/AppVersions/appVersion';

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const formSchema = toTypedSchema(z.object({
  platform: z.enum(['Android', 'iOS', 'Web'], { required_error: 'Platform wajib dipilih', invalid_type_error: 'Platform wajib dipilih' }),
  build_number: z.string({ required_error: 'Build number wajib diisi' })
    .trim()
    .regex(/^[1-9][0-9]*$/, 'Build number harus bilangan bulat minimal 1')
    .transform(Number),
}));

const form = useForm({
  validationSchema: formSchema,
  initialValues: { platform: 'Android' as AppVersionPlatform, build_number: '' },
});

const submitted = ref<AppVersionCheckParams | null>(null);

const { data, isFetching } = useCheckAppVersionQuery(submitted);
const result = computed(() => (submitted.value ? data.value?.data ?? null : null));

watch(() => props.open, (isOpen) => {
  if (isOpen) {
    submitted.value = null;
    form.resetForm();
  }
});

const handleCheck = form.handleSubmit((values) => {
  submitted.value = { platform: values.platform, build_number: values.build_number };
});

interface Verdict {
  label: string;
  variant: BadgeVariants['variant'];
  description: string;
}

const verdict = computed<Verdict | null>(() => {
  const r = result.value;
  if (!r) return null;
  if (r.is_blacklisted) return { label: 'Build Diblokir', variant: 'destructive', description: 'Build ini masuk daftar blokir. Klien wajib memperbarui.' };
  if (r.update_available && r.is_force_update) return { label: 'Wajib Diperbarui', variant: 'destructive', description: 'Klien tidak dapat melanjutkan sebelum memperbarui.' };
  if (r.update_available) return { label: 'Pembaruan Tersedia', variant: 'warning', description: 'Ada versi lebih baru, pembaruan bersifat anjuran.' };
  return { label: 'Sudah Terbaru', variant: 'success', description: 'Tidak ada pembaruan untuk build ini.' };
});
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Uji Cek Versi</DialogTitle>
        <DialogDescription>
          Simulasikan apa yang diterima aplikasi klien saat memeriksa pembaruan dengan platform dan build tertentu.
        </DialogDescription>
      </DialogHeader>

      <form id="check-version-form" class="space-y-4" @submit="handleCheck">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField name="platform">
            <FormItem class="space-y-1">
              <FormLabel>Platform</FormLabel>
              <Select :model-value="form.values.platform" @update:model-value="(v) => form.setFieldValue('platform', String(v) as AppVersionPlatform)">
                <FormControl>
                  <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem v-for="p in APP_VERSION_PLATFORM_OPTIONS" :key="p" :value="p">{{ APP_VERSION_PLATFORM_LABELS[p] }}</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ componentField }" name="build_number">
            <FormItem class="space-y-1">
              <FormLabel>Build Number Klien</FormLabel>
              <FormControl>
                <Input v-bind="componentField" type="number" min="1" class="w-full" placeholder="Contoh: 120" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>
        </div>
      </form>

      <div v-if="isFetching" class="flex justify-center py-4">
        <Loader2 class="w-6 h-6 animate-spin text-teal-600" />
      </div>

      <div v-else-if="result && verdict" class="rounded-md border border-slate-200 bg-slate-50 p-4 space-y-3">
        <div class="flex items-center gap-2">
          <Badge :variant="verdict.variant">{{ verdict.label }}</Badge>
          <span class="text-sm text-slate-600">{{ verdict.description }}</span>
        </div>

        <div v-if="result.latest_version" class="text-sm space-y-1">
          <p class="text-slate-700">
            Versi terbaru: <span class="font-bold text-navy-internity">{{ result.latest_version }}</span>
            <span class="text-slate-500"> (build {{ result.latest_build_number }})</span>
          </p>
          <p v-if="result.title" class="text-slate-600">{{ result.title }}</p>
          <ul v-if="result.changelog.length" class="list-disc pl-5 text-slate-600">
            <li v-for="item in result.changelog" :key="item">{{ item }}</li>
          </ul>
          <a
            v-if="result.download_url"
            :href="result.download_url"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1 text-teal-internity hover:underline"
          >
            <ExternalLink class="w-3.5 h-3.5" /> Buka URL unduhan
          </a>
        </div>
        <p v-else class="text-sm text-slate-500">Belum ada rilis aktif untuk platform ini.</p>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" @click="emit('update:open', false)">Tutup</Button>
        <Button type="submit" form="check-version-form" variant="navy" :disabled="!form.meta.value.valid || isFetching">
          <Loader2 v-if="isFetching" class="w-4 h-4 animate-spin" />
          <Search v-else class="w-4 h-4" />
          Periksa
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
