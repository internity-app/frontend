<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import ImageAttachmentPicker from '@/components/ui/ImageAttachmentPicker.vue';
import { Loader2, Save, X, Paperclip } from 'lucide-vue-next';
import {
  DAILY_REPORT_ATTACHMENT_TYPES,
  DAILY_REPORT_MAX_ATTACHMENT_SIZE,
  DAILY_REPORT_STATUS_LABELS,
} from '@/types/Student/DailyReports/dailyReport';
import type { DailyReport, DailyReportPayload, UpdateDailyReportPayload } from '@/types/Student/DailyReports/dailyReport';
import { getDailyReportStatusVariant } from '@/views/Dashboard/School/Reports/DailyReports/_components/dailyReportHelpers';

const props = defineProps<{
  report?: DailyReport | null;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'create', payload: DailyReportPayload): void;
  (e: 'update', payload: UpdateDailyReportPayload): void;
}>();

const router = useRouter();
const isEdit = computed(() => !!props.report);

// Tanggal lokal (bukan UTC) agar "hari ini" sesuai zona waktu pengguna
const toLocalDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const todayString = toLocalDate(new Date());

const timeField = z.string().regex(/^(\d{2}:\d{2})?$/, 'Format jam tidak valid');

// Mengikuti StoreDailyReportRequest / UpdateDailyReportRequest
const schema = toTypedSchema(z.object({
  report_date: z
    .string({ required_error: 'Tanggal jurnal wajib diisi' })
    .min(1, 'Tanggal jurnal wajib diisi')
    .refine((value) => value <= todayString, 'Tanggal jurnal tidak boleh melebihi hari ini'),
  start_time: timeField,
  end_time: timeField,
  work_description: z
    .string({ required_error: 'Uraian pekerjaan wajib diisi' })
    .trim()
    .min(1, 'Uraian pekerjaan wajib diisi')
    .max(5000, 'Uraian pekerjaan maksimal 5000 karakter'),
  tools: z.string().max(1000, 'Maksimal 1000 karakter'),
  skills: z.string().max(1000, 'Maksimal 1000 karakter'),
  obstacles: z.string().max(1000, 'Maksimal 1000 karakter'),
  solutions: z.string().max(1000, 'Maksimal 1000 karakter'),
  attachments: z.array(z.instanceof(File)).superRefine((files, ctx) => {
    for (const file of files) {
      if (!DAILY_REPORT_ATTACHMENT_TYPES.includes(file.type)) {
        ctx.addIssue({ code: 'custom', message: `"${file.name}" bukan gambar JPG atau PNG` });
      } else if (file.size > DAILY_REPORT_MAX_ATTACHMENT_SIZE) {
        ctx.addIssue({ code: 'custom', message: `"${file.name}" melebihi 5 MB` });
      }
    }
  }),
}).superRefine((data, ctx) => {
  if (data.start_time && data.end_time && data.end_time <= data.start_time) {
    ctx.addIssue({ code: 'custom', path: ['end_time'], message: 'Jam selesai harus setelah jam mulai' });
  }
}));

interface DailyReportFormValues {
  report_date: string;
  start_time: string;
  end_time: string;
  work_description: string;
  tools: string;
  skills: string;
  obstacles: string;
  solutions: string;
  attachments: File[];
}

const r = props.report;
const toHourMinute = (value: string | null | undefined) => (value ? value.slice(0, 5) : '');

const { handleSubmit, setFieldValue, values } = useForm<DailyReportFormValues>({
  validationSchema: schema,
  initialValues: {
    report_date: r?.report_date ?? todayString,
    start_time: toHourMinute(r?.start_time),
    end_time: toHourMinute(r?.end_time),
    work_description: r?.work_description ?? '',
    tools: r?.tools ?? '',
    skills: r?.skills ?? '',
    obstacles: r?.obstacles ?? '',
    solutions: r?.solutions ?? '',
    attachments: [],
  },
});

const onSubmit = handleSubmit((formValues) => {
  const payload: UpdateDailyReportPayload = {
    report_date: formValues.report_date,
    start_time: formValues.start_time || null,
    end_time: formValues.end_time || null,
    work_description: formValues.work_description.trim(),
    tools: formValues.tools.trim() || null,
    skills: formValues.skills.trim() || null,
    obstacles: formValues.obstacles.trim() || null,
    solutions: formValues.solutions.trim() || null,
  };
  // Pada edit, lampiran hanya dikirim bila ada gambar baru (backend menggantikan seluruh lampiran lama)
  if (formValues.attachments.length > 0) payload.attachments = formValues.attachments;

  if (isEdit.value) {
    emit('update', payload);
    return;
  }

  if (!payload.report_date || !payload.work_description) return;
  emit('create', { ...payload, report_date: payload.report_date, work_description: payload.work_description });
});

const formatSize = (size: number | null) => (size ? `${Math.ceil(size / 1024)} KB` : '');
</script>

<template>
  <form class="space-y-6" @submit.prevent="onSubmit">
    <div v-if="report && (report.report_status === 'Revision' || report.report_status === 'Rejected')" class="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 space-y-1">
      <p class="font-bold">
        Status jurnal:
        <Badge :variant="getDailyReportStatusVariant(report.report_status)">{{ DAILY_REPORT_STATUS_LABELS[report.report_status] }}</Badge>
      </p>
      <p v-if="report.feedback">Catatan pembimbing: {{ report.feedback }}</p>
      <p class="text-xs">Setelah disimpan, jurnal otomatis dikirim ulang untuk diverifikasi.</p>
    </div>

    <!-- Waktu kegiatan -->
    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <h3 class="text-lg font-bold text-navy-internity">Waktu Kegiatan</h3>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <FormField v-slot="{ componentField }" name="report_date">
          <FormItem>
            <FormLabel>Tanggal</FormLabel>
            <FormControl>
              <Input v-bind="componentField" type="date" :max="todayString" class="w-full" />
            </FormControl>
            <FormDescription>Satu jurnal per hari.</FormDescription>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="start_time">
          <FormItem>
            <FormLabel>Jam Mulai (Opsional)</FormLabel>
            <FormControl>
              <Input v-bind="componentField" type="time" class="w-full" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="end_time">
          <FormItem>
            <FormLabel>Jam Selesai (Opsional)</FormLabel>
            <FormControl>
              <Input v-bind="componentField" type="time" class="w-full" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <!-- Uraian kegiatan -->
    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <h3 class="text-lg font-bold text-navy-internity">Uraian Kegiatan</h3>

      <FormField v-slot="{ componentField }" name="work_description">
        <FormItem>
          <FormLabel>Uraian Pekerjaan</FormLabel>
          <FormControl>
            <Textarea v-bind="componentField" rows="6" placeholder="Ceritakan pekerjaan yang Anda lakukan hari ini..." />
          </FormControl>
          <FormDescription>{{ values.work_description?.length ?? 0 }}/5000 karakter</FormDescription>
          <FormMessage />
        </FormItem>
      </FormField>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="tools">
          <FormItem>
            <FormLabel>Alat / Bahan yang Digunakan (Opsional)</FormLabel>
            <FormControl>
              <Textarea v-bind="componentField" rows="3" placeholder="Contoh: Laptop, Figma, Postman" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="skills">
          <FormItem>
            <FormLabel>Keterampilan yang Dipelajari (Opsional)</FormLabel>
            <FormControl>
              <Textarea v-bind="componentField" rows="3" placeholder="Contoh: Membuat query database" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="obstacles">
          <FormItem>
            <FormLabel>Kendala (Opsional)</FormLabel>
            <FormControl>
              <Textarea v-bind="componentField" rows="3" placeholder="Kendala yang dihadapi hari ini" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="solutions">
          <FormItem>
            <FormLabel>Solusi (Opsional)</FormLabel>
            <FormControl>
              <Textarea v-bind="componentField" rows="3" placeholder="Cara Anda mengatasi kendala" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <!-- Lampiran -->
    <div class="bg-white rounded-md border shadow-sm p-6 space-y-4">
      <h3 class="text-lg font-bold text-navy-internity">Lampiran Foto (Opsional)</h3>

      <div v-if="report && report.attachments.length" class="rounded-md border border-slate-200 bg-slate-50 p-3 space-y-2">
        <p class="text-xs font-semibold text-slate-600">Lampiran saat ini</p>
        <ul class="space-y-1">
          <li v-for="file in report.attachments" :key="file.id" class="flex items-center gap-2 text-sm">
            <Paperclip class="w-4 h-4 text-slate-400" />
            <a :href="file.file_path" target="_blank" rel="noopener noreferrer" class="text-teal-internity hover:underline">
              {{ file.file_name || 'Lampiran' }}
            </a>
            <span class="text-xs text-slate-400">{{ formatSize(file.file_size) }}</span>
          </li>
        </ul>
        <p class="text-xs text-amber-700">Memilih gambar baru akan menggantikan seluruh lampiran saat ini.</p>
      </div>

      <FormField name="attachments">
        <FormItem>
          <ImageAttachmentPicker
            :model-value="values.attachments"
            @update:model-value="(files) => setFieldValue('attachments', files)"
          />
          <FormMessage />
        </FormItem>
      </FormField>
    </div>

    <div class="pt-2 flex justify-end gap-3">
      <Button type="button" variant="outline" @click="router.push({ name: 'student.daily-reports' })">
        <X class="w-4 h-4" />
        Batal
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
        <Save v-else class="w-4 h-4" />
        {{ isEdit ? 'Simpan Perubahan' : 'Kirim Jurnal' }}
      </Button>
    </div>
  </form>
</template>
