<script setup lang="ts">
import { computed, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useMasterSignatureQuery } from '@/hooks/Authentication/settings.queries';
import { useVerifyAttendanceMutation } from '@/hooks/Student/Attendances/attendance.mutations';
import { CheckCheck, Loader2, TriangleAlert } from 'lucide-vue-next';
import type { Attendance, AttendanceVerificationStatus } from '@/types/Student/Attendances/attendance';
import { formatAttendanceDate } from './attendanceHelpers';

const props = defineProps<{
  open: boolean;
  attendance: Attendance | null;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const DECISIONS: Array<{ value: AttendanceVerificationStatus; label: string; description: string }> = [
  { value: 'Approved', label: 'Setujui Kehadiran', description: 'Status kehadiran mengikuti usulan sistem (hadir/terlambat).' },
  { value: 'Rejected', label: 'Tolak Kehadiran', description: 'Kehadiran tidak diakui.' },
];

// Siswa lupa absen pulang: jam pulang dapat diisi pembimbing saat menyetujui (check_out_time)
const needsCheckout = computed(() => !!props.attendance?.check_in_at && !props.attendance?.check_out_at);

const schema = toTypedSchema(z.object({
  verification_status: z.enum(['Approved', 'Rejected'], {
    required_error: 'Pilih keputusan validasi',
    invalid_type_error: 'Pilih keputusan validasi',
  }),
  is_overtime: z.enum(['yes', 'no']),
  check_out_time: z.string().regex(/^(\d{2}:\d{2})?$/, 'Format jam tidak valid'),
  notes: z.string().max(2000, 'Catatan maksimal 2000 karakter'),
}));

interface VerifyFormValues {
  verification_status: 'Approved' | 'Rejected' | undefined;
  is_overtime: 'yes' | 'no';
  check_out_time: string;
  notes: string;
}

const { handleSubmit, setFieldValue, resetForm, values } = useForm<VerifyFormValues>({
  validationSchema: schema,
  initialValues: { verification_status: undefined, is_overtime: 'no', check_out_time: '', notes: '' },
});

// Backend mewajibkan tanda tangan tersimpan untuk menyetujui absensi
const { data: signatureUrl } = useMasterSignatureQuery();
const missingSignature = computed(() => values.verification_status === 'Approved' && !signatureUrl.value);

const { mutate: verifyAttendance, isPending } = useVerifyAttendanceMutation();

watch(() => props.open, (isOpen) => {
  if (!isOpen) return;
  resetForm({
    values: {
      verification_status: undefined,
      is_overtime: props.attendance?.is_overtime ? 'yes' : 'no',
      check_out_time: '',
      notes: props.attendance?.notes ?? '',
    },
  });
});

const onSubmit = handleSubmit((formValues) => {
  if (!props.attendance || !formValues.verification_status) return;
  const approved = formValues.verification_status === 'Approved';

  verifyAttendance(
    {
      id: props.attendance.id,
      payload: {
        verification_status: formValues.verification_status,
        is_overtime: approved && formValues.is_overtime === 'yes',
        notes: formValues.notes.trim() || null,
        check_out_time: approved && needsCheckout.value && formValues.check_out_time ? formValues.check_out_time : null,
      },
    },
    { onSuccess: () => emit('update:open', false) }
  );
});
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-lg max-h-screen overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Validasi Absensi</DialogTitle>
        <DialogDescription>
          {{ attendance?.internship_placement?.student?.full_name || 'Siswa' }} &middot; {{ formatAttendanceDate(attendance?.attendance_date ?? attendance?.created_at) }}
        </DialogDescription>
      </DialogHeader>

      <form id="verify-attendance-form" class="space-y-4" @submit.prevent="onSubmit">
        <FormField name="verification_status">
          <FormItem>
            <FormLabel>Keputusan</FormLabel>
            <RadioGroup
              :model-value="values.verification_status"
              class="grid grid-cols-1 gap-2"
              @update:model-value="(val) => setFieldValue('verification_status', val === 'Approved' ? 'Approved' : 'Rejected')"
            >
              <label
                v-for="option in DECISIONS"
                :key="option.value"
                class="flex cursor-pointer items-start gap-3 rounded-md border p-3 transition-colors"
                :class="values.verification_status === option.value ? 'border-teal-internity bg-teal-50' : 'border-slate-200 bg-white hover:bg-slate-50'"
              >
                <RadioGroupItem :value="option.value" class="mt-1" />
                <div>
                  <p class="text-sm font-bold text-navy-internity">{{ option.label }}</p>
                  <p class="text-xs text-slate-500">{{ option.description }}</p>
                </div>
              </label>
            </RadioGroup>
            <FormMessage />
          </FormItem>
        </FormField>

        <template v-if="values.verification_status === 'Approved'">
          <div v-if="missingSignature" class="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <TriangleAlert class="w-4 h-4 mt-0.5 shrink-0" />
            <p>
              Anda belum memiliki tanda tangan tersimpan, sehingga persetujuan akan ditolak.
              <RouterLink :to="{ name: 'settings' }" class="font-semibold underline">Atur tanda tangan</RouterLink>
            </p>
          </div>

          <FormField v-if="needsCheckout" v-slot="{ componentField }" name="check_out_time">
            <FormItem>
              <FormLabel>Jam Pulang (Siswa Belum Absen Pulang)</FormLabel>
              <FormControl>
                <Input v-bind="componentField" type="time" class="w-full" />
              </FormControl>
              <FormDescription>Isi jam pulang sebenarnya bila siswa lupa absen pulang. Kosongkan bila tidak perlu.</FormDescription>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField name="is_overtime">
            <FormItem>
              <FormLabel>Lembur</FormLabel>
              <Select :model-value="values.is_overtime" @update:model-value="(val) => setFieldValue('is_overtime', val === 'yes' ? 'yes' : 'no')">
                <FormControl>
                  <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="no">Tidak lembur</SelectItem>
                  <SelectItem value="yes">Setujui sebagai lembur</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          </FormField>
        </template>

        <FormField v-slot="{ componentField }" name="notes">
          <FormItem>
            <FormLabel>Catatan Pembimbing (Opsional)</FormLabel>
            <FormControl>
              <Textarea v-bind="componentField" rows="3" placeholder="Tuliskan catatan validasi..." />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </form>

      <DialogFooter>
        <Button type="button" variant="outline" @click="emit('update:open', false)">Batal</Button>
        <Button type="submit" form="verify-attendance-form" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <CheckCheck v-else class="w-4 h-4" />
          Simpan Validasi
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
