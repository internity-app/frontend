<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { useAuthStore } from '@/stores/auth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useAllocationFormOptionsQuery } from '@/hooks/Company/Allocations/allocation.queries';
import { Loader2, Save, X } from 'lucide-vue-next';
import { PLACEMENT_STATUS_OPTIONS, PLACEMENT_STATUS_LABELS } from '@/types/School/Placements/placement';
import type { PlacementStatus } from '@/types/School/Placements/placement';
import type { Allocation, AllocationPayload } from '@/types/Company/Allocations/allocation';

const props = defineProps<{
  allocation: Allocation;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: AllocationPayload): void;
}>();

const router = useRouter();
const authStore = useAuthStore();

const a = props.allocation;

// Mengikuti UpdateAllocationRequest: cabang, pembimbing, dan jadwal kerja wajib; status & alasan opsional (maks 255)
const schema = toTypedSchema(z.object({
  company_branch_id: z.number({ message: 'Cabang wajib dipilih' }).nullable().refine((val) => val !== null, 'Cabang wajib dipilih'),
  company_supervisor_id: z.number({ message: 'Pembimbing perusahaan wajib dipilih' }).nullable().refine((val) => val !== null, 'Pembimbing perusahaan wajib dipilih'),
  default_work_schedule_id: z.number({ message: 'Jadwal kerja wajib dipilih' }).nullable().refine((val) => val !== null, 'Jadwal kerja wajib dipilih'),
  status: z.enum(['Draft', 'Pending', 'Active', 'Completed', 'Cancelled', 'Dropped']),
  status_reason: z.string().trim().max(255, 'Alasan maksimal 255 karakter'),
}));

interface AllocationFormValues {
  company_branch_id: number | null;
  company_supervisor_id: number | null;
  default_work_schedule_id: number | null;
  status: PlacementStatus;
  status_reason: string;
}

const { handleSubmit, setFieldValue, values } = useForm<AllocationFormValues>({
  validationSchema: schema,
  initialValues: {
    company_branch_id: a.company_branch?.id ?? null,
    company_supervisor_id: a.company_supervisor?.id ?? null,
    default_work_schedule_id: a.default_work_schedule_id ?? null,
    status: a.status,
    status_reason: '',
  },
});

// Pilihan pembimbing & jadwal mengikuti cabang terpilih (backend memfilter lewat company_branch_id)
const selectedBranch = computed(() => values.company_branch_id ?? undefined);
const { data: optionsData, isLoading: isLoadingOptions } = useAllocationFormOptionsQuery(selectedBranch);

const branches = computed(() => optionsData.value?.data?.branches ?? []);
const supervisors = computed(() => optionsData.value?.data?.supervisors ?? []);
const schedules = computed(() => optionsData.value?.data?.work_schedules ?? []);

const statusChanged = computed(() => values.status !== a.status);

const toStr = (value: number | null | undefined) => (value ? String(value) : undefined);

const handleBranchChange = (val: unknown) => {
  setFieldValue('company_branch_id', Number(val));
  setFieldValue('company_supervisor_id', null);
  setFieldValue('default_work_schedule_id', null);
};

const onSubmit = handleSubmit((formValues) => {
  if (
    formValues.company_branch_id === null ||
    formValues.company_supervisor_id === null ||
    formValues.default_work_schedule_id === null
  ) return;

  const payload: AllocationPayload = {
    company_branch_id: formValues.company_branch_id,
    company_supervisor_id: formValues.company_supervisor_id,
    default_work_schedule_id: formValues.default_work_schedule_id,
    status: formValues.status,
  };
  if (formValues.status_reason.trim()) payload.status_reason = formValues.status_reason.trim();
  if (!authStore.isCompanyUser && a.company?.id) payload.company_id = a.company.id;

  emit('submit', payload);
});
</script>

<template>
  <div class="space-y-6 w-full">
    <div class="bg-white rounded-md border shadow-sm p-6 space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">Informasi Siswa</h3>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div class="flex flex-col">
          <span class="text-xs text-slate-500">Siswa</span>
          <span class="font-bold text-navy-internity">{{ allocation.student?.full_name || '-' }}</span>
          <span class="text-xs text-slate-500">{{ allocation.student?.student_number || '-' }}</span>
        </div>
        <div class="flex flex-col">
          <span class="text-xs text-slate-500">Kelas</span>
          <span class="text-sm text-slate-700">{{ allocation.student?.class?.name || '-' }}</span>
          <span class="text-xs text-slate-500">{{ allocation.student?.class?.major?.name || '-' }}</span>
        </div>
        <div class="flex flex-col">
          <span class="text-xs text-slate-500">Perusahaan</span>
          <span class="text-sm text-slate-700">{{ allocation.company?.name || '-' }}</span>
        </div>
        <div class="flex flex-col">
          <span class="text-xs text-slate-500">Periode</span>
          <span class="text-sm text-slate-700">{{ allocation.internship_period?.name || '-' }}</span>
        </div>
        <div class="flex flex-col">
          <span class="text-xs text-slate-500">Waktu PKL</span>
          <span class="text-sm text-slate-700">{{ allocation.start_date || '-' }} s.d. {{ allocation.end_date || '-' }}</span>
        </div>
        <div class="flex flex-col gap-1">
          <span class="text-xs text-slate-500">Status Saat Ini</span>
          <Badge variant="secondary">{{ PLACEMENT_STATUS_LABELS[allocation.status] ?? allocation.status }}</Badge>
        </div>
      </div>
    </div>

    <form class="bg-white rounded-md border shadow-sm p-6 space-y-8" @submit.prevent="onSubmit">
      <div class="space-y-4">
        <h3 class="text-lg font-bold text-slate-800 border-b pb-2">Alokasi</h3>
        <div v-if="isLoadingOptions" class="flex justify-center p-6">
          <Loader2 class="w-6 h-6 animate-spin text-teal-600" />
        </div>
        <div v-else class="grid grid-cols-1 md:grid-cols-3 gap-6">
          <FormField name="company_branch_id">
            <FormItem>
              <FormLabel>Cabang</FormLabel>
              <Select :model-value="toStr(values.company_branch_id)" @update:model-value="handleBranchChange">
                <FormControl>
                  <SelectTrigger class="w-full"><SelectValue placeholder="Pilih Cabang" /></SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem v-for="branch in branches" :key="branch.id" :value="String(branch.id)">
                    {{ branch.name }}
                  </SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField name="company_supervisor_id">
            <FormItem>
              <FormLabel>Pembimbing Perusahaan</FormLabel>
              <Select
                :model-value="toStr(values.company_supervisor_id)"
                @update:model-value="(val) => setFieldValue('company_supervisor_id', Number(val))"
              >
                <FormControl>
                  <SelectTrigger class="w-full"><SelectValue placeholder="Pilih Pembimbing" /></SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem v-for="sv in supervisors" :key="sv.id" :value="String(sv.id)">
                    {{ sv.name || '-' }}{{ sv.employee_number ? ` (${sv.employee_number})` : '' }}
                  </SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField name="default_work_schedule_id">
            <FormItem>
              <FormLabel>Jadwal Kerja</FormLabel>
              <Select
                :model-value="toStr(values.default_work_schedule_id)"
                @update:model-value="(val) => setFieldValue('default_work_schedule_id', Number(val))"
              >
                <FormControl>
                  <SelectTrigger class="w-full"><SelectValue placeholder="Pilih Jadwal Kerja" /></SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem v-for="sc in schedules" :key="sc.id" :value="String(sc.id)">
                    {{ sc.name }}
                  </SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          </FormField>
        </div>
      </div>

      <div class="space-y-4">
        <h3 class="text-lg font-bold text-slate-800 border-b pb-2">Status Penempatan</h3>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField name="status">
            <FormItem>
              <FormLabel>Status</FormLabel>
              <Select :model-value="values.status" @update:model-value="(val) => setFieldValue('status', val as PlacementStatus)">
                <FormControl>
                  <SelectTrigger class="w-full"><SelectValue placeholder="Pilih Status" /></SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem v-for="st in PLACEMENT_STATUS_OPTIONS" :key="st" :value="st">
                    {{ PLACEMENT_STATUS_LABELS[st] }}
                  </SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ componentField }" name="status_reason">
            <FormItem>
              <FormLabel>Alasan Perubahan Status {{ statusChanged ? '' : '(opsional)' }}</FormLabel>
              <FormControl>
                <Textarea placeholder="Contoh: Penyesuaian penempatan" class="w-full" v-bind="componentField" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>
        </div>
      </div>

      <div class="pt-6 flex justify-end gap-3 border-t border-slate-100">
        <Button type="button" variant="outline" @click="router.push({ name: 'company.allocations' })">
          <X class="w-4 h-4 " />
          Batal
        </Button>
        <Button type="submit" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
          <Save v-else class="w-4 h-4 " />
          Simpan Alokasi
        </Button>
      </div>
    </form>
  </div>
</template>
