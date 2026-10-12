<script setup lang="ts">
import { ref, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useUpdateAnnouncementMutation } from '@/hooks/School/Announcements/announcement.mutations';
import { useSchoolAnnouncementDetailQuery } from '@/hooks/School/Announcements/announcement.queries';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import { Megaphone, Loader2, Upload, Save, X } from 'lucide-vue-next';

const router = useRouter();
const route = useRoute();
const id = route.params.id as string;

const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'pdf', 'doc', 'docx'];
const MAX_FILE_SIZE = 10240 * 1024; // 10 MB (backend: max:10240 KB)

const emptyToNull = (v: string | null | undefined) => (v && v.trim() !== '' ? v : null);

// Backend UpdateAnnouncementRequest (title/content/type/target_type: sometimes+required; sisanya opsional)
const schema = toTypedSchema(z.object({
  title: z.string({ required_error: 'Judul wajib diisi' }).trim().min(1, 'Judul wajib diisi').max(200, 'Judul maksimal 200 karakter'),
  content: z.string({ required_error: 'Isi pengumuman wajib diisi' }).trim().min(1, 'Isi pengumuman wajib diisi'),
  type: z.enum(['announcement', 'vacancy'], { required_error: 'Tipe wajib dipilih', invalid_type_error: 'Tipe tidak valid' }),
  target_type: z.enum(['all_school', 'specific_majors'], { required_error: 'Target audiens wajib dipilih', invalid_type_error: 'Target audiens tidak valid' }),
  major_ids: z.array(z.number()).optional(),
  published_at: z.string().nullable().optional().transform(emptyToNull),
  expires_at: z.string().nullable().optional().transform(emptyToNull),
  attachment_file: z.instanceof(File).nullable().optional()
    .refine((f) => !f || f.size <= MAX_FILE_SIZE, 'Ukuran berkas maksimal 10 MB')
    .refine((f) => !f || ALLOWED_EXTENSIONS.includes((f.name.split('.').pop() || '').toLowerCase()), 'Format berkas harus jpg, jpeg, png, pdf, doc, atau docx')
}).refine(data => data.target_type !== 'specific_majors' || (data.major_ids && data.major_ids.length > 0), {
  message: 'Pilih setidaknya satu jurusan',
  path: ['major_ids']
}).refine(data => !data.published_at || !data.expires_at || new Date(data.expires_at) >= new Date(data.published_at), {
  message: 'Tanggal berakhir tidak boleh sebelum tanggal terbit',
  path: ['expires_at']
}));

const { handleSubmit, setFieldValue, resetForm, values, errors } = useForm({
  validationSchema: schema,
});

const fileInput = ref<HTMLInputElement | null>(null);

const { data: majorsData, isLoading: isLoadingMajors } = useSchoolMajorsListQuery();
const { data: detailData, isLoading: isLoadingDetail } = useSchoolAnnouncementDetailQuery(id);
const { mutate: updateAnnouncement, isPending } = useUpdateAnnouncementMutation();

const toLocalDatetime = (dateStr: string) => {
  const d = new Date(dateStr);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

watch(detailData, (newVal) => {
  if (newVal?.data) {
    const d = newVal.data;
    resetForm({
      values: {
        title: d.title,
        content: d.content,
        type: d.type,
        target_type: d.target_type,
        major_ids: d.majors?.map(m => m.id) || [],
        published_at: d.published_at ? toLocalDatetime(d.published_at) : null,
        expires_at: d.expires_at ? toLocalDatetime(d.expires_at) : null,
        attachment_file: null
      }
    });
  }
}, { immediate: true });

const handleFileChange = (e: Event) => {
  const target = e.target as HTMLInputElement;
  if (target.files && target.files.length > 0) {
    setFieldValue('attachment_file', target.files[0]);
  } else {
    setFieldValue('attachment_file', null);
  }
};

const triggerFileInput = () => {
  fileInput.value?.click();
};

const toggleMajor = (majorId: number) => {
  const current = values.major_ids || [];
  if (current.includes(majorId)) {
    setFieldValue('major_ids', current.filter(mid => mid !== majorId));
  } else {
    setFieldValue('major_ids', [...current, majorId]);
  }
};

const onSubmit = handleSubmit((formValues) => {
  updateAnnouncement({ id, payload: formValues }, {
    onSuccess: () => {
      router.push({ name: 'school.announcements' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      title="Ubah Pengumuman"
      subtitle="Ubah data pengumuman atau lowongan yang sudah ada."
      backUrl="/dashboard/school/announcements"
      :icon="Megaphone"
    />

    <div v-if="isLoadingDetail" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <form v-else @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <FormField v-slot="{ componentField }" name="title">
        <FormItem>
          <FormLabel>Judul Pengumuman</FormLabel>
          <FormControl>
            <Input placeholder="Masukkan judul..." v-bind="componentField" />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField v-slot="{ componentField }" name="content">
        <FormItem>
          <FormLabel>Isi Pengumuman</FormLabel>
          <FormControl>
            <textarea
              v-bind="componentField"
              rows="6"
              class="flex w-full rounded-md border border-slate-200 bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50"
              placeholder="Ketikkan isi pengumuman secara rinci..."
            ></textarea>
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="type">
          <FormItem>
            <FormLabel>Tipe</FormLabel>
            <Select v-bind="componentField">
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih Tipe" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="announcement">Pengumuman</SelectItem>
                <SelectItem value="vacancy">Lowongan Magang</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="target_type">
          <FormItem>
            <FormLabel>Target Audiens</FormLabel>
            <Select v-bind="componentField">
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih Target" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="all_school">Semua Warga Sekolah</SelectItem>
                <SelectItem value="specific_majors">Jurusan Spesifik</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <div v-if="values.target_type === 'specific_majors'" class="space-y-3 p-4 border rounded-md bg-slate-50">
        <Label>Pilih Jurusan</Label>
        <div v-if="isLoadingMajors" class="text-sm text-slate-500 flex items-center">
          <Loader2 class="w-4 h-4 animate-spin" /> Memuat jurusan...
        </div>
        <div v-else class="grid grid-cols-2 md:grid-cols-3 gap-3">
          <label
            v-for="major in majorsData?.data?.data"
            :key="major.id"
            class="flex items-center space-x-2 bg-white p-2 rounded border cursor-pointer hover:bg-slate-50"
          >
            <input
              type="checkbox"
              class="rounded border-slate-300 text-teal-600 focus:ring-teal-600"
              :checked="(values.major_ids || []).includes(major.id)"
              @change="toggleMajor(major.id)"
            />
            <span class="text-sm">{{ major.name }}</span>
          </label>
        </div>
        <div v-if="errors.major_ids" class="text-xs font-medium text-red-500 mt-2">
          {{ errors.major_ids }}
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="published_at">
          <FormItem>
            <FormLabel>Tanggal Terbit (Opsional)</FormLabel>
            <FormControl>
              <Input type="datetime-local" v-bind="componentField" class="w-full" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="expires_at">
          <FormItem>
            <FormLabel>Tanggal Berakhir (Opsional)</FormLabel>
            <FormControl>
              <Input type="datetime-local" v-bind="componentField" class="w-full" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <div class="space-y-2">
        <Label>Lampiran Berkas Baru (Opsional)</Label>
        <div class="flex items-center gap-4">
          <input
            type="file"
            ref="fileInput"
            class="hidden"
            accept=".jpg,.jpeg,.png,.pdf,.doc,.docx"
            @change="handleFileChange"
          />
          <Button type="button" variant="outline" @click="triggerFileInput">
            <Upload class="w-4 h-4" />
            Pilih Berkas
          </Button>
          <span class="text-sm text-slate-500" v-if="values.attachment_file">
            {{ values.attachment_file.name }}
          </span>
          <span class="text-sm text-slate-500" v-else-if="detailData?.data?.attachment">
            Berkas saat ini: {{ detailData.data.attachment.file_name }} (Pilih untuk mengganti)
          </span>
          <span class="text-sm text-slate-500" v-else>
            Belum ada berkas yang dipilih.
          </span>
        </div>
        <p class="text-xs text-slate-500">Format: jpg, jpeg, png, pdf, doc, docx. Maksimal 10 MB.</p>
        <div v-if="errors.attachment_file" class="text-xs font-medium text-red-500">
          {{ errors.attachment_file }}
        </div>
      </div>

      <div class="pt-4 flex justify-end gap-3">
        <Button type="button" variant="outline" @click="router.push('/dashboard/school/announcements')">
          <X class="w-4 h-4" />
          Batal
        </Button>
        <Button type="submit" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <Save v-else class="w-4 h-4" />
          Simpan Perubahan
        </Button>
      </div>
    </form>
  </div>
</template>
