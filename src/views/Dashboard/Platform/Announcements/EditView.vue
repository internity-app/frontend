<script setup lang="ts">
import { watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from '@/components/ui/select';
import { 
  FormControl, FormField, FormItem, FormLabel, FormMessage 
} from '@/components/ui/form';
import { usePlatformAnnouncementDetailQuery } from '@/hooks/Platform/Announcements/platformAnnouncement.queries';
import { useUpdatePlatformAnnouncementMutation } from '@/hooks/Platform/Announcements/platformAnnouncement.mutations';
import { Megaphone, Loader2, Save, X } from 'lucide-vue-next';
import type { UpdatePlatformAnnouncementPayload, PlatformAnnouncementType, PlatformAnnouncementSeverity } from '@/types/Platform/Announcements/platformAnnouncement';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';

const router = useRouter();
const route = useRoute();
const id = route.params.id as string;

const emptyToNull = (v: string | null | undefined) => (v && v.trim() !== '' ? v.trim() : null);

// Backend UpdatePlatformAnnouncementRequest (field inti: sometimes; UX tetap mewajibkan judul/pesan)
const formSchema = toTypedSchema(z.object({
  title: z.string({ required_error: 'Judul wajib diisi' }).trim().min(1, 'Judul wajib diisi').max(255, 'Judul maksimal 255 karakter'),
  message: z.string({ required_error: 'Pesan wajib diisi' }).trim().min(1, 'Pesan wajib diisi'),
  type: z.enum(['maintenance', 'incident', 'announcement'], { required_error: 'Tipe wajib dipilih', invalid_type_error: 'Tipe tidak valid' }),
  severity: z.enum(['info', 'warning', 'critical'], { required_error: 'Keparahan wajib dipilih', invalid_type_error: 'Keparahan tidak valid' }),
  is_blocking: z.boolean(),
  is_active: z.boolean(),
  action_url: z.string().nullable().optional()
    .refine((v) => !v || v.trim() === '' || z.string().url().safeParse(v.trim()).success, 'URL aksi tidak valid (contoh: https://...)')
    .transform(emptyToNull),
  action_label: z.string().max(64, 'Label aksi maksimal 64 karakter').nullable().optional().transform(emptyToNull),
  starts_at: z.string().nullable().optional().transform(emptyToNull),
  ends_at: z.string().nullable().optional().transform(emptyToNull),
}));

const toLocalDatetime = (dateStr: string) => {
  const d = new Date(dateStr);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const form = useForm({
  validationSchema: formSchema,
  initialValues: {
    title: '',
    message: '',
    type: 'announcement' as PlatformAnnouncementType,
    severity: 'info' as PlatformAnnouncementSeverity,
    is_blocking: false,
    is_active: true,
    action_url: '',
    action_label: '',
    starts_at: '',
    ends_at: ''
  },
});

const { data: announcementData, isLoading: isLoadingData } = usePlatformAnnouncementDetailQuery(id);
const { mutate: updateAnnouncement, isPending } = useUpdatePlatformAnnouncementMutation();

watch(() => announcementData.value?.data, (newData) => {
  if (newData) {
    form.setValues({
      title: newData.title,
      message: newData.message,
      type: newData.type,
      severity: newData.severity,
      is_blocking: newData.is_blocking,
      is_active: newData.is_active,
      action_url: newData.action_url || '',
      action_label: newData.action_label || '',
      starts_at: newData.starts_at ? toLocalDatetime(newData.starts_at) : '',
      ends_at: newData.ends_at ? toLocalDatetime(newData.ends_at) : ''
    });
  }
}, { immediate: true });

const onSubmit = form.handleSubmit((values) => {
  const payload: UpdatePlatformAnnouncementPayload = values;
  updateAnnouncement({ id, payload }, {
    onSuccess: () => {
      router.push({ name: 'platform.announcements.index' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      title="Edit Pengumuman Platform"
      subtitle="Perbarui pengumuman global."
      backUrl="/dashboard/platform/announcements"
      :icon="Megaphone"
    />

    <div v-if="isLoadingData" class="flex justify-center p-8">
      <Loader2 class="w-8 h-8 animate-spin text-muted-foreground" />
    </div>

    <div v-else class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <form @submit="onSubmit" class="space-y-6">
        <FormField v-slot="{ field }" name="title">
          <FormItem class="space-y-2">
            <FormLabel>Judul Pengumuman</FormLabel>
            <FormControl>
              <Input v-bind="field" placeholder="Masukkan judul..." />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="message">
          <FormItem class="space-y-2">
            <FormLabel>Pesan Pengumuman</FormLabel>
            <FormControl>
              <textarea 
                :value="form.values.message"
                @input="(e) => form.setFieldValue('message', (e.target as HTMLTextAreaElement).value)"
                rows="6"
                class="flex w-full rounded-md border border-slate-200 bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50"
                placeholder="Ketikkan pesan pengumuman..."
              ></textarea>
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField name="type">
            <FormItem class="space-y-2">
              <FormLabel>Tipe</FormLabel>
              <Select :model-value="form.values.type" @update:model-value="form.setFieldValue('type', $event as PlatformAnnouncementType)">
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih Tipe" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="announcement">Pengumuman</SelectItem>
                  <SelectItem value="maintenance">Maintenance</SelectItem>
                  <SelectItem value="incident">Insiden</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField name="severity">
            <FormItem class="space-y-2">
              <FormLabel>Keparahan</FormLabel>
              <Select :model-value="form.values.severity" @update:model-value="form.setFieldValue('severity', $event as PlatformAnnouncementSeverity)">
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih Keparahan" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="info">Info</SelectItem>
                  <SelectItem value="warning">Warning</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          </FormField>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField v-slot="{ field }" name="starts_at">
            <FormItem class="space-y-2">
              <FormLabel>Tanggal Mulai (Opsional)</FormLabel>
              <FormControl>
                <input type="datetime-local" v-bind="field" class="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ field }" name="ends_at">
            <FormItem class="space-y-2">
              <FormLabel>Tanggal Berakhir (Opsional)</FormLabel>
              <FormControl>
                <input type="datetime-local" v-bind="field" class="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField v-slot="{ field }" name="action_label">
            <FormItem class="space-y-2">
              <FormLabel>Label Aksi (Opsional)</FormLabel>
              <FormControl>
                <Input v-bind="field" placeholder="Contoh: Selengkapnya" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField name="action_url">
            <FormItem class="space-y-2">
              <FormLabel>URL Aksi (Opsional)</FormLabel>
              <FormControl>
                <Input :model-value="form.values.action_url || ''" @update:model-value="form.setFieldValue('action_url', $event as string)" placeholder="https://..." />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>
        </div>

        <div class="flex gap-6">
          <FormField v-slot="{ value, handleChange }" name="is_blocking">
            <FormItem class="flex flex-row items-start space-x-3 space-y-0">
              <FormControl>
                <input type="checkbox" :checked="value" @change="handleChange" class="rounded border-slate-300 mt-1 cursor-pointer" />
              </FormControl>
              <div class="space-y-1 leading-none">
                <FormLabel class="cursor-pointer">Blocking (Halangi Interaksi)</FormLabel>
              </div>
            </FormItem>
          </FormField>

          <FormField v-slot="{ value, handleChange }" name="is_active">
            <FormItem class="flex flex-row items-start space-x-3 space-y-0">
              <FormControl>
                <input type="checkbox" :checked="value" @change="handleChange" class="rounded border-slate-300 mt-1 cursor-pointer" />
              </FormControl>
              <div class="space-y-1 leading-none">
                <FormLabel class="cursor-pointer">Aktif Langsung</FormLabel>
              </div>
            </FormItem>
          </FormField>
        </div>

        <div class="pt-4 flex justify-end gap-3">
          <Button type="button" variant="outline" @click="router.push('/dashboard/platform/announcements')">
            <X class="w-4 h-4" />
            Batal
          </Button>
          <Button variant="navy" type="submit" :disabled="isPending">
            <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
            <Save v-else class="w-4 h-4" />
            Simpan Perubahan
          </Button>
        </div>
      </form>
    </div>
  </div>
</template>



