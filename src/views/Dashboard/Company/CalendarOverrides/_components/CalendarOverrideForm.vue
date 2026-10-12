<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useAuthStore } from '@/stores/auth';
import { useBranchesQuery } from '@/hooks/Company/Branches/branch.queries';
import { Loader2, Save, X } from 'lucide-vue-next';
import type { BranchFilters } from '@/types/Company/Branches/branch';
import {
  OVERRIDE_TYPE_OPTIONS,
  type CalendarOverride,
  type CalendarOverridePayload,
  type OverrideType,
} from '@/types/Company/CalendarOverrides/calendarOverride';

const props = defineProps<{
  override?: CalendarOverride | null;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: CalendarOverridePayload): void;
}>();

const router = useRouter();

const branchFilters = computed<BranchFilters>(() => ({ per_page: 100 }));
// GET company/branches butuh company-branches:read; tanpa izin itu pilihan cabang tidak dimuat (bukan 403)
const authStore = useAuthStore();
const canReadBranches = computed(() => authStore.hasPermission('company-branches:read'));
const { data: branchesData } = useBranchesQuery(branchFilters, canReadBranches);
const branchOptions = computed(() => branchesData.value?.data?.data ?? []);

// Mengikuti StoreBranchCalendarOverrideRequest / UpdateBranchCalendarOverrideRequest
const schema = toTypedSchema(z.object({
  company_branch_id: z.number({ message: 'Cabang wajib dipilih' }).int().min(1, 'Cabang wajib dipilih'),
  start_date: z.string().min(1, 'Tanggal mulai wajib diisi'),
  end_date: z.string().min(1, 'Tanggal selesai wajib diisi'),
  override_type: z.enum(['Holiday', 'Workday'], { message: 'Tipe wajib dipilih' }),
  notes: z.string().max(500, 'Catatan maksimal 500 karakter').nullable().optional(),
}).superRefine((data, ctx) => {
  if (data.start_date && data.end_date && data.end_date < data.start_date) {
    ctx.addIssue({ code: 'custom', path: ['end_date'], message: 'Tanggal selesai tidak boleh sebelum tanggal mulai' });
  }
}));

interface CalendarOverrideFormValues {
  company_branch_id: number | null;
  start_date: string;
  end_date: string;
  override_type: OverrideType;
  notes: string | null;
}

const o = props.override;

const { handleSubmit, setFieldValue, values } = useForm<CalendarOverrideFormValues>({
  validationSchema: schema,
  initialValues: {
    company_branch_id: o?.company_branch_id ?? null,
    start_date: o?.start_date ?? '',
    end_date: o?.end_date ?? '',
    override_type: o?.override_type ?? 'Holiday',
    notes: o?.notes ?? null,
  },
});

const onSubmit = handleSubmit((formValues) => {
  if (!formValues.company_branch_id) return;

  emit('submit', {
    company_branch_id: formValues.company_branch_id,
    start_date: formValues.start_date,
    end_date: formValues.end_date,
    override_type: formValues.override_type,
    notes: formValues.notes?.trim() || null,
  });
});

const toStr = (value: number | null | undefined) => (value ? String(value) : undefined);
</script>

<template>
  <form class="bg-white rounded-md border shadow-sm p-6 space-y-8" @submit.prevent="onSubmit">
    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">Informasi Pengecualian</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField name="company_branch_id">
          <FormItem class="md:col-span-2">
            <FormLabel>Cabang</FormLabel>
            <Select
              :model-value="toStr(values.company_branch_id)"
              @update:model-value="(val) => setFieldValue('company_branch_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue placeholder="Pilih Cabang" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="branch in branchOptions" :key="branch.id" :value="String(branch.id)">
                  {{ branch.name }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="start_date">
          <FormItem>
            <FormLabel>Tanggal Mulai</FormLabel>
            <FormControl>
              <Input type="date" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="end_date">
          <FormItem>
            <FormLabel>Tanggal Selesai</FormLabel>
            <FormControl>
              <Input type="date" class="w-full" :min="values.start_date || undefined" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="override_type">
          <FormItem class="md:col-span-2">
            <FormLabel>Tipe</FormLabel>
            <Select
              :model-value="values.override_type"
              @update:model-value="(val) => setFieldValue('override_type', String(val) as OverrideType)"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue placeholder="Pilih tipe" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="opt in OVERRIDE_TYPE_OPTIONS" :key="opt.value" :value="opt.value">
                  {{ opt.label }}
                </SelectItem>
              </SelectContent>
            </Select>
            <p class="text-xs text-slate-500">{{ OVERRIDE_TYPE_OPTIONS.find(opt => opt.value === values.override_type)?.description }}</p>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="notes">
          <FormItem class="md:col-span-2">
            <FormLabel>Catatan (Opsional)</FormLabel>
            <FormControl>
              <Textarea rows="3" placeholder="Contoh: Cuti bersama Idul Fitri" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <div class="pt-6 flex justify-end gap-3 border-t border-slate-100">
      <Button type="button" variant="outline" @click="router.push({ name: 'company.calendar-overrides' })">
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
