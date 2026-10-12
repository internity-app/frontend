<script setup lang="ts">
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useExportAssessmentReportMutation } from '@/hooks/School/Reports/Assessments/assessmentReport.mutations';
import { ASSESSMENT_EXPORT_FORMAT_OPTIONS } from '@/types/School/Reports/Assessments/assessmentReport';
import type { AssessmentExportParams, AssessmentExportFormat } from '@/types/School/Reports/Assessments/assessmentReport';
import { Download, Loader2 } from 'lucide-vue-next';

const props = defineProps<{
  open: boolean;
  // Filter aktif pada halaman (tanpa paginasi)
  filters: AssessmentExportParams;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const schema = toTypedSchema(
  z.object({
    format: z.enum(['excel', 'pdf'], {
      required_error: 'Format wajib dipilih',
      invalid_type_error: 'Format tidak valid',
    }),
  }),
);

const { handleSubmit, resetForm } = useForm({
  validationSchema: schema,
  initialValues: { format: 'excel' as AssessmentExportFormat },
});

const { mutate: exportReport, isPending } = useExportAssessmentReportMutation();

const onSubmit = handleSubmit((values) => {
  exportReport(
    { ...props.filters, format: values.format },
    {
      onSuccess: () => {
        resetForm();
        emit('update:open', false);
      },
    },
  );
});
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle class="flex items-center gap-2">
          <Download class="w-5 h-5 text-teal-600" />
          Ekspor Laporan Penilaian
        </DialogTitle>
        <DialogDescription>
          Rekap nilai akan diekspor sesuai filter yang sedang aktif dan diproses di latar belakang.
        </DialogDescription>
      </DialogHeader>

      <form class="space-y-4 py-4" @submit.prevent="onSubmit">
        <FormField v-slot="{ componentField }" name="format">
          <FormItem>
            <FormLabel>Format Berkas</FormLabel>
            <Select v-bind="componentField">
              <FormControl>
                <SelectTrigger class="w-full">
                  <SelectValue placeholder="Pilih format" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="opt in ASSESSMENT_EXPORT_FORMAT_OPTIONS" :key="opt.value" :value="opt.value">
                  {{ opt.label }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <div class="flex justify-end gap-2 pt-2">
          <DialogClose as-child>
            <Button type="button" variant="outline" :disabled="isPending">Batal</Button>
          </DialogClose>
          <Button type="submit" variant="navy" :disabled="isPending">
            <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
            <Download v-else class="w-4 h-4 " />
            Ekspor
          </Button>
        </div>
      </form>
    </DialogContent>
  </Dialog>
</template>
