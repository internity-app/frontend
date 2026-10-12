<script setup lang="ts">
import { computed, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useMasterSignatureQuery } from '@/hooks/Authentication/settings.queries';
import { useSignWeeklyApprovalMutation } from '@/hooks/Student/WeeklyApprovals/weeklyApproval.mutations';
import { Loader2, PenLine, TriangleAlert } from 'lucide-vue-next';
import { WEEKLY_SIGNATURE_MAX_SIZE, WEEKLY_SIGNATURE_TYPES } from '@/types/Student/WeeklyApprovals/weeklyApproval';
import type { WeeklyApproval } from '@/types/Student/WeeklyApprovals/weeklyApproval';
import { getWeekRangeLabel } from './weeklyApprovalHelpers';

const props = defineProps<{
  open: boolean;
  approval: WeeklyApproval | null;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const schema = toTypedSchema(z.object({
  signature_file: z
    .instanceof(File)
    .refine((file) => WEEKLY_SIGNATURE_TYPES.includes(file.type), 'Tanda tangan harus berformat JPG atau PNG')
    .refine((file) => file.size <= WEEKLY_SIGNATURE_MAX_SIZE, 'Ukuran berkas maksimal 5 MB')
    .nullable()
    .optional(),
}));

const { handleSubmit, setFieldValue, resetForm, values } = useForm<{ signature_file: File | null }>({
  validationSchema: schema,
  initialValues: { signature_file: null },
});

// Tanpa berkas, backend memakai tanda tangan tersimpan pada akun (wajib salah satu)
const { data: signatureUrl } = useMasterSignatureQuery();
const hasSignature = computed(() => !!signatureUrl.value || !!values.signature_file);

const { mutate: signApproval, isPending } = useSignWeeklyApprovalMutation();

watch(() => props.open, (isOpen) => {
  if (isOpen) resetForm();
});

const onFileChange = (event: Event) => {
  const input = event.target as HTMLInputElement;
  setFieldValue('signature_file', input.files?.[0] ?? null);
};

const onSubmit = handleSubmit((formValues) => {
  if (!props.approval) return;
  signApproval(
    { id: props.approval.id, payload: { signature_file: formValues.signature_file } },
    { onSuccess: () => emit('update:open', false) }
  );
});
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Tanda Tangan Persetujuan Mingguan</DialogTitle>
        <DialogDescription>
          {{ approval?.internship_placement?.student?.full_name || 'Siswa' }}
          <template v-if="approval"> &middot; Minggu ke-{{ approval.week_number }}</template>
          <template v-if="approval && getWeekRangeLabel(approval)"> ({{ getWeekRangeLabel(approval) }})</template>
        </DialogDescription>
      </DialogHeader>

      <form id="sign-weekly-approval-form" class="space-y-4" @submit.prevent="onSubmit">
        <div class="rounded-md border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
          Menandatangani akan menyetujui kegiatan siswa pada minggu ini. Setelah seluruh pembimbing menandatangani, absensi dan jurnal minggu tersebut ikut disetujui.
        </div>

        <div v-if="signatureUrl && !values.signature_file" class="space-y-2">
          <p class="text-xs font-semibold text-slate-600">Tanda tangan tersimpan akan dipakai</p>
          <div class="flex h-28 items-center justify-center rounded-md border border-slate-200 bg-white">
            <img :src="signatureUrl" alt="Tanda tangan tersimpan" class="max-h-24 object-contain" />
          </div>
        </div>

        <div v-else-if="!hasSignature" class="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <TriangleAlert class="w-4 h-4 mt-0.5 shrink-0" />
          <p>
            Anda belum memiliki tanda tangan tersimpan. Unggah berkas tanda tangan di bawah atau
            <RouterLink :to="{ name: 'settings' }" class="font-semibold underline">atur tanda tangan</RouterLink>.
          </p>
        </div>

        <FormField name="signature_file">
          <FormItem>
            <FormLabel>{{ signatureUrl ? 'Gunakan Tanda Tangan Lain (Opsional)' : 'Unggah Tanda Tangan' }}</FormLabel>
            <FormControl>
              <Input type="file" accept="image/jpeg,image/png" class="w-full" @change="onFileChange" />
            </FormControl>
            <FormDescription>Format JPG atau PNG, maksimal 5 MB.</FormDescription>
            <FormMessage />
          </FormItem>
        </FormField>
      </form>

      <DialogFooter>
        <Button type="button" variant="outline" @click="emit('update:open', false)">Batal</Button>
        <Button type="submit" form="sign-weekly-approval-form" variant="navy" :disabled="isPending || !hasSignature">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <PenLine v-else class="w-4 h-4" />
          Tandatangani
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
