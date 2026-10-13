<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2, Save, X, Paperclip } from 'lucide-vue-next';
import { useAuthStore } from '@/stores/auth';
import { useOwnPlacementOptionsQuery } from '@/hooks/Dashboard/ownPlacement.queries';
import {
  LEAVE_ATTACHMENT_TYPES,
  LEAVE_MAX_ATTACHMENT_SIZE,
  LEAVE_TYPE_LABELS,
  LEAVE_TYPE_OPTIONS,
  SINGLE_DAY_LEAVE_TYPES,
  TIMED_LEAVE_TYPES,
} from '@/types/Student/Leaves/leave';
import type { Leave, LeavePayload, LeaveType, UpdateLeavePayload } from '@/types/Student/Leaves/leave';

const props = defineProps<{
  leave?: Leave | null;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'create', payload: LeavePayload): void;
  (e: 'update', payload: UpdateLeavePayload): void;
}>();

const router = useRouter();
const authStore = useAuthStore();
const isEdit = computed(() => !!props.leave);
const needsChildPicker = !props.leave && authStore.hasRoleType('Guardian');
const { options: placementOptions } = useOwnPlacementOptionsQuery();

const timeField = z.string().regex(/^(\d{2}:\d{2})?$/, 'Format jam tidak valid');

const schema = toTypedSchema(z.object({
  internship_placement_id: z.number().int().nullable().optional(),
  leave_type: z.enum(LEAVE_TYPE_OPTIONS as [LeaveType, ...LeaveType[]], {
    required_error: 'Jenis izin wajib dipilih',
    invalid_type_error: 'Jenis izin wajib dipilih',
  }),
  start_date: z.string({ required_error: 'Tanggal mulai wajib diisi' }).min(1, 'Tanggal mulai wajib diisi'),
  end_date: z.string({ required_error: 'Tanggal selesai wajib diisi' }).min(1, 'Tanggal selesai wajib diisi'),
  start_time: timeField,
  end_time: timeField,
  reason: z.string({ required_error: 'Alasan wajib diisi' }).trim().min(1, 'Alasan wajib diisi').max(2000, 'Alasan maksimal 2000 karakter'),
  attachment_file: z
    .instanceof(File)
    .refine((file) => LEAVE_ATTACHMENT_TYPES.includes(file.type), 'Lampiran harus berformat JPG, PNG, atau PDF')
    .refine((file) => file.size <= LEAVE_MAX_ATTACHMENT_SIZE, 'Ukuran lampiran maksimal 5 MB')
    .nullable()
    .optional(),
}).superRefine((data, ctx) => {
  if (needsChildPicker && !data.internship_placement_id) {
    ctx.addIssue({ code: 'custom', path: ['internship_placement_id'], message: 'Siswa wajib dipilih' });
  }
  if (data.end_date < data.start_date) {
    ctx.addIssue({ code: 'custom', path: ['end_date'], message: 'Tanggal selesai tidak boleh sebelum tanggal mulai' });
  }
  if (SINGLE_DAY_LEAVE_TYPES.includes(data.leave_type) && data.end_date !== data.start_date) {
    ctx.addIssue({ code: 'custom', path: ['end_date'], message: 'Jenis izin ini hanya berlaku pada satu hari' });
  }
  if (TIMED_LEAVE_TYPES.includes(data.leave_type) && !data.start_time) {
    ctx.addIssue({ code: 'custom', path: ['start_time'], message: 'Jam mulai wajib diisi untuk jenis izin ini' });
  }
  if (data.start_time && !data.end_time) {
    ctx.addIssue({ code: 'custom', path: ['end_time'], message: 'Jam selesai wajib diisi bila jam mulai diisi' });
  }
  if (data.start_time && data.end_time && data.end_time <= data.start_time) {
    ctx.addIssue({ code: 'custom', path: ['end_time'], message: 'Jam selesai harus setelah jam mulai' });
  }
}));

interface LeaveFormValues {
  internship_placement_id: number | null;
  leave_type: LeaveType | undefined;
  start_date: string;
  end_date: string;
  start_time: string;
  end_time: string;
  reason: string;
  attachment_file: File | null;
}

const l = props.leave;
const toHourMinute = (value: string | null | undefined) => (value ? value.slice(0, 5) : '');

const { handleSubmit, setFieldValue, values } = useForm<LeaveFormValues>({
  validationSchema: schema,
  initialValues: {
    internship_placement_id: null,
    leave_type: l?.leave_type,
    start_date: l?.start_date ?? '',
    end_date: l?.end_date ?? '',
    start_time: toHourMinute(l?.start_time),
    end_time: toHourMinute(l?.end_time),
    reason: l?.reason ?? '',
    attachment_file: null,
  },
});

const isSingleDay = computed(() => !!values.leave_type && SINGLE_DAY_LEAVE_TYPES.includes(values.leave_type));
const showTimes = computed(() => !!values.leave_type && (SINGLE_DAY_LEAVE_TYPES.includes(values.leave_type)));
const timesRequired = computed(() => !!values.leave_type && TIMED_LEAVE_TYPES.includes(values.leave_type));

watch(
  placementOptions,
  (options) => {
    if (needsChildPicker && options.length === 1 && !values.internship_placement_id) {
      setFieldValue('internship_placement_id', options[0].placementId);
    }
  },
  { immediate: true },
);

watch(
  [() => values.leave_type, () => values.start_date],
  () => {
    if (isSingleDay.value && values.start_date && values.end_date !== values.start_date) {
      setFieldValue('end_date', values.start_date);
    }
  },
);

const onFileChange = (event: Event) => {
  const input = event.target as HTMLInputElement;
  setFieldValue('attachment_file', input.files?.[0] ?? null);
};

const onSubmit = handleSubmit((formValues) => {
  if (!formValues.leave_type) return;

  const payload: LeavePayload = {
    leave_type: formValues.leave_type,
    start_date: formValues.start_date,
    end_date: formValues.end_date,
    reason: formValues.reason.trim(),
    start_time: showTimes.value ? formValues.start_time || null : null,
    end_time: showTimes.value ? formValues.end_time || null : null,
  };
  if (formValues.attachment_file) payload.attachment_file = formValues.attachment_file;
  if (needsChildPicker && formValues.internship_placement_id) payload.internship_placement_id = formValues.internship_placement_id;

  if (isEdit.value) {
    emit('update', payload);
  } else {
    emit('create', payload);
  }
});
</script>

<template>
  <form class="space-y-6" @submit.prevent="onSubmit">
    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <h3 class="text-lg font-bold text-navy-internity">Detail Pengajuan</h3>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-if="needsChildPicker" name="internship_placement_id">
          <FormItem class="md:col-span-2">
            <FormLabel>Siswa</FormLabel>
            <Select
              :model-value="values.internship_placement_id ? String(values.internship_placement_id) : undefined"
              @update:model-value="(val) => setFieldValue('internship_placement_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue placeholder="Pilih siswa" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="option in placementOptions" :key="option.placementId" :value="String(option.placementId)">
                  {{ option.studentName }} · {{ option.companyName }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="leave_type">
          <FormItem class="md:col-span-2">
            <FormLabel>Jenis Izin</FormLabel>
            <Select
              :model-value="values.leave_type"
              @update:model-value="(val) => setFieldValue('leave_type', String(val) as LeaveType)"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue placeholder="Pilih jenis izin" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="t in LEAVE_TYPE_OPTIONS" :key="t" :value="t">{{ LEAVE_TYPE_LABELS[t] }}</SelectItem>
              </SelectContent>
            </Select>
            <FormDescription v-if="isSingleDay">Jenis ini hanya berlaku pada satu hari.</FormDescription>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="start_date">
          <FormItem>
            <FormLabel>Tanggal Mulai</FormLabel>
            <FormControl>
              <Input v-bind="componentField" type="date" class="w-full" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="end_date">
          <FormItem>
            <FormLabel>Tanggal Selesai</FormLabel>
            <FormControl>
              <Input v-bind="componentField" type="date" :min="values.start_date || undefined" :disabled="isSingleDay" class="w-full" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <template v-if="showTimes">
          <FormField v-slot="{ componentField }" name="start_time">
            <FormItem>
              <FormLabel>{{ timesRequired ? 'Jam Mulai' : 'Jam Mulai (Opsional)' }}</FormLabel>
              <FormControl>
                <Input v-bind="componentField" type="time" class="w-full" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ componentField }" name="end_time">
            <FormItem>
              <FormLabel>{{ timesRequired ? 'Jam Selesai' : 'Jam Selesai (Opsional)' }}</FormLabel>
              <FormControl>
                <Input v-bind="componentField" type="time" class="w-full" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>
        </template>
      </div>

      <FormField v-slot="{ componentField }" name="reason">
        <FormItem>
          <FormLabel>Alasan</FormLabel>
          <FormControl>
            <Textarea v-bind="componentField" rows="4" placeholder="Jelaskan alasan pengajuan izin Anda..." />
          </FormControl>
          <FormDescription>{{ values.reason?.length ?? 0 }}/2000 karakter</FormDescription>
          <FormMessage />
        </FormItem>
      </FormField>
    </div>

    <div class="bg-white rounded-md border shadow-sm p-6 space-y-4">
      <h3 class="text-lg font-bold text-navy-internity">Lampiran (Opsional)</h3>

      <div v-if="leave?.attachment" class="flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 p-3 text-sm">
        <Paperclip class="w-4 h-4 text-slate-400" />
        <a :href="leave.attachment.file_path" target="_blank" rel="noopener noreferrer" class="text-teal-internity hover:underline">
          {{ leave.attachment.file_name || 'Lampiran saat ini' }}
        </a>
        <span class="text-xs text-amber-700">Memilih berkas baru akan menggantikan lampiran ini.</span>
      </div>

      <FormField name="attachment_file">
        <FormItem>
          <FormControl>
            <Input type="file" accept="image/jpeg,image/png,application/pdf" class="w-full" @change="onFileChange" />
          </FormControl>
          <FormDescription>Contoh: surat dokter. Format JPG, PNG, atau PDF, maksimal 5 MB.</FormDescription>
          <FormMessage />
        </FormItem>
      </FormField>
    </div>

    <div class="pt-2 flex justify-end gap-3">
      <Button type="button" variant="outline" @click="router.push({ name: 'student.leaves' })">
        <X class="w-4 h-4" />
        Batal
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
        <Save v-else class="w-4 h-4" />
        {{ isEdit ? 'Simpan Perubahan' : 'Ajukan Izin' }}
      </Button>
    </div>
  </form>
</template>
