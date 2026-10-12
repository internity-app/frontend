<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { usePlacementFormOptionsQuery } from '@/hooks/School/Placements/placement.queries';
import { useCompanyDetailQuery } from '@/hooks/School/Companies/company.queries';
import RecommendedCompaniesDialog from './RecommendedCompaniesDialog.vue';
import { Loader2, Save, X, Sparkles } from 'lucide-vue-next';
import {
  type RecommendedCompany,
  PLACEMENT_STATUS_LABELS,
  PLACEMENT_STATUS_OPTIONS,
  PLACEMENT_TYPE_OPTIONS,
  type Placement,
  type PlacementPayload,
  type PlacementStatus,
  type PlacementType,
} from '@/types/School/Placements/placement';

const props = defineProps<{
  placement?: Placement | null;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: PlacementPayload): void;
}>();

const router = useRouter();
const isEdit = computed(() => !!props.placement);

// Status Completed hanya lewat Finalisasi: backend tidak menjalankan cek sertifikat, tanggal selesai aktual,
// dan pengarsipan alumni bila status diubah lewat edit. Tetap tampil jika penempatan memang sudah Completed.
const statusOptions = computed(() =>
  PLACEMENT_STATUS_OPTIONS.filter((st) => st !== 'Completed' || props.placement?.status === 'Completed')
);

// Mengikuti StorePlacementRequest / UpdatePlacementRequest di backend:
// - company_id wajib hanya untuk tipe Industry (InternshipPlacementService::validatePlacementEligibility)
// - end_date >= start_date, status & notes opsional
const schema = toTypedSchema(z.object({
  placement_type: z.enum(['Industry', 'Entrepreneurship', 'School'], { message: 'Tipe penempatan wajib dipilih' }),
  internship_period_id: z.number({ message: 'Periode wajib dipilih' }).min(1, 'Periode wajib dipilih'),
  student_id: z.number({ message: 'Siswa wajib dipilih' }).min(1, 'Siswa wajib dipilih'),
  school_supervisor_id: z.number({ message: 'Guru pembimbing wajib dipilih' }).min(1, 'Guru pembimbing wajib dipilih'),
  school_assessment_template_id: z.number({ message: 'Template penilaian wajib dipilih' }).min(1, 'Template penilaian wajib dipilih'),
  start_date: z.string().min(1, 'Tanggal mulai wajib diisi'),
  end_date: z.string().min(1, 'Tanggal selesai wajib diisi'),
  company_id: z.number().nullable().optional(),
  company_branch_id: z.number().nullable().optional(),
  company_supervisor_id: z.number().nullable().optional(),
  status: z.enum(['Draft', 'Pending', 'Active', 'Completed', 'Cancelled', 'Dropped']).optional(),
  notes: z.string().nullable().optional(),
}).superRefine((data, ctx) => {
  if (data.placement_type === 'Industry' && !data.company_id) {
    ctx.addIssue({ code: 'custom', path: ['company_id'], message: 'Perusahaan wajib dipilih untuk tipe Industri' });
  }
  if (data.start_date && data.end_date && data.end_date < data.start_date) {
    ctx.addIssue({ code: 'custom', path: ['end_date'], message: 'Tanggal selesai harus sama atau setelah tanggal mulai' });
  }
}));

interface PlacementFormValues {
  placement_type: PlacementType;
  internship_period_id: number;
  student_id: number;
  school_supervisor_id: number;
  school_assessment_template_id: number;
  start_date: string;
  end_date: string;
  company_id: number | null;
  company_branch_id: number | null;
  company_supervisor_id: number | null;
  status?: PlacementStatus;
  notes: string | null;
}

const p = props.placement;
const { handleSubmit, setFieldValue, values } = useForm<PlacementFormValues>({
  validationSchema: schema,
  initialValues: {
    placement_type: p?.placement_type ?? 'Industry',
    internship_period_id: p?.internship_period?.id ?? 0,
    student_id: p?.student?.id ?? 0,
    school_supervisor_id: p?.school_supervisor?.id ?? 0,
    school_assessment_template_id: p?.school_assessment_template?.id ?? 0,
    start_date: p?.start_date?.split('T')[0] ?? '',
    end_date: p?.end_date?.split('T')[0] ?? '',
    company_id: p?.company?.id ?? null,
    company_branch_id: p?.company_branch?.id ?? null,
    company_supervisor_id: p?.company_supervisor?.id ?? null,
    status: p?.status,
    notes: p?.notes ?? null,
  },
});

const { data: formOptions, isLoading: isLoadingOptions } = usePlacementFormOptionsQuery();

const isIndustry = computed(() => values.placement_type === 'Industry');
const selectedType = computed(() => PLACEMENT_TYPE_OPTIONS.find(o => o.value === values.placement_type));

const companyIdRef = computed(() => (isIndustry.value && values.company_id ? values.company_id : 0));
const { data: companyDetail, isFetching: isLoadingCompany } = useCompanyDetailQuery(companyIdRef);

// Opsi dari backend hanya memuat periode aktif & siswa tanpa penempatan aktif,
// jadi saat edit nilai yang sedang dipakai ditambahkan agar tetap terpilih.
const periodOptions = computed(() => {
  const list = (formOptions.value?.data?.internship_periods ?? []).map(o => ({ id: o.id, name: o.name }));
  const current = props.placement?.internship_period;
  if (current && !list.some(o => o.id === current.id)) list.unshift({ id: current.id, name: current.name });
  return list;
});

const studentOptions = computed(() => {
  const list = (formOptions.value?.data?.available_students ?? []).map(o => ({
    id: o.id,
    label: [o.student_number, o.name].filter(Boolean).join(' - ') + (o.class_name ? ` (${o.class_name})` : ''),
  }));
  const current = props.placement?.student;
  if (current && !list.some(o => o.id === current.id)) {
    list.unshift({ id: current.id, label: [current.student_number, current.full_name].filter(Boolean).join(' - ') });
  }
  return list;
});

const supervisorOptions = computed(() => {
  const list = (formOptions.value?.data?.supervisors ?? []).map(o => ({
    id: o.id,
    label: [o.employee_number, o.name].filter(Boolean).join(' - '),
  }));
  const current = props.placement?.school_supervisor;
  if (current && !list.some(o => o.id === current.id)) {
    list.unshift({ id: current.id, label: [current.employee_number, current.full_name].filter(Boolean).join(' - ') });
  }
  return list;
});

const templateOptions = computed(() => {
  const list = (formOptions.value?.data?.assessment_templates ?? []).map(o => ({ id: o.id, name: o.name }));
  const current = props.placement?.school_assessment_template;
  if (current && !list.some(o => o.id === current.id)) list.unshift({ id: current.id, name: current.name });
  return list;
});

// Perusahaan yang dipilih dari rekomendasi bisa saja tidak ada di opsi form
const showRecommendations = ref(false);
const pickedCompany = ref<{ id: number; name: string } | null>(null);

const companyOptions = computed(() => {
  const list = (formOptions.value?.data?.companies ?? []).map(o => ({ id: o.id, name: o.name }));
  const current = props.placement?.company;
  if (current && !list.some(o => o.id === current.id)) list.unshift({ id: current.id, name: current.name });
  const picked = pickedCompany.value;
  if (picked && !list.some(o => o.id === picked.id)) list.unshift({ id: picked.id, name: picked.name });
  return list;
});

const branchOptions = computed(() => {
  const list = (companyDetail.value?.data?.branches ?? []).map(b => ({ id: b.id, name: b.name }));
  const current = props.placement?.company_branch;
  if (current && values.company_id === props.placement?.company?.id && !list.some(o => o.id === current.id)) {
    list.unshift({ id: current.id, name: current.name });
  }
  return list;
});

const companySupervisorOptions = computed(() => {
  const list: Array<{ id: number; name: string }> = [];
  const admin = companyDetail.value?.data?.admin_supervisor;
  if (admin) list.push({ id: admin.id, name: admin.full_name ?? `Supervisor #${admin.id}` });
  const current = props.placement?.company_supervisor;
  if (current && values.company_id === props.placement?.company?.id && !list.some(o => o.id === current.id)) {
    list.unshift({ id: current.id, name: current.full_name ?? `Supervisor #${current.id}` });
  }
  return list;
});

const toStr = (v: number | null | undefined) => (v ? String(v) : undefined);

const onTypeChange = (val: unknown) => {
  setFieldValue('placement_type', String(val) as PlacementType);
  if (val !== 'Industry') {
    setFieldValue('company_id', null);
    setFieldValue('company_branch_id', null);
    setFieldValue('company_supervisor_id', null);
  }
};

const onCompanyChange = (val: unknown) => {
  setFieldValue('company_id', Number(val));
  setFieldValue('company_branch_id', null);
  setFieldValue('company_supervisor_id', null);
};

const onRecommendedSelect = (company: RecommendedCompany) => {
  pickedCompany.value = { id: company.id, name: company.name };
  onCompanyChange(company.id);
};

// Reset cabang/supervisor jika opsi perusahaan belum memuat (hindari nilai usang)
watch(() => values.company_id, (id) => {
  if (!id) {
    setFieldValue('company_branch_id', null);
    setFieldValue('company_supervisor_id', null);
  }
});

const onSubmit = handleSubmit((formValues) => {
  const industry = formValues.placement_type === 'Industry';
  const payload: PlacementPayload = {
    placement_type: formValues.placement_type,
    internship_period_id: formValues.internship_period_id,
    student_id: formValues.student_id,
    school_supervisor_id: formValues.school_supervisor_id,
    school_assessment_template_id: formValues.school_assessment_template_id,
    start_date: formValues.start_date,
    end_date: formValues.end_date,
    company_id: industry ? formValues.company_id ?? null : null,
    company_branch_id: industry ? formValues.company_branch_id ?? null : null,
    company_supervisor_id: industry ? formValues.company_supervisor_id ?? null : null,
    notes: formValues.notes || null,
  };
  if (isEdit.value && formValues.status) payload.status = formValues.status;
  emit('submit', payload);
});
</script>

<template>
  <div v-if="isLoadingOptions" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
    <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
  </div>

  <form v-else class="bg-white rounded-md border shadow-sm p-6 space-y-8" @submit.prevent="onSubmit">
    <!-- Bagian 1: Informasi Dasar & Sekolah -->
    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">Informasi Dasar &amp; Sekolah</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField name="placement_type">
          <FormItem class="md:col-span-2">
            <FormLabel>Tipe Penempatan</FormLabel>
            <Select :model-value="values.placement_type" @update:model-value="onTypeChange">
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue placeholder="Pilih Tipe Penempatan" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="opt in PLACEMENT_TYPE_OPTIONS" :key="opt.value" :value="opt.value">
                  {{ opt.label }}
                </SelectItem>
              </SelectContent>
            </Select>
            <p v-if="selectedType" class="text-xs text-slate-500">{{ selectedType.description }}</p>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="internship_period_id">
          <FormItem>
            <FormLabel>Periode PKL</FormLabel>
            <Select
              :model-value="toStr(values.internship_period_id)"
              @update:model-value="(val) => setFieldValue('internship_period_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue placeholder="Pilih Periode" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="opt in periodOptions" :key="opt.id" :value="String(opt.id)">
                  {{ opt.name }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="student_id">
          <FormItem>
            <FormLabel>Siswa</FormLabel>
            <Select
              :model-value="toStr(values.student_id)"
              @update:model-value="(val) => setFieldValue('student_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue placeholder="Pilih Siswa" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="opt in studentOptions" :key="opt.id" :value="String(opt.id)">
                  {{ opt.label }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="school_supervisor_id">
          <FormItem>
            <FormLabel>Guru Pembimbing</FormLabel>
            <Select
              :model-value="toStr(values.school_supervisor_id)"
              @update:model-value="(val) => setFieldValue('school_supervisor_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue placeholder="Pilih Guru Pembimbing" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="opt in supervisorOptions" :key="opt.id" :value="String(opt.id)">
                  {{ opt.label }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="school_assessment_template_id">
          <FormItem>
            <FormLabel>Template Penilaian</FormLabel>
            <Select
              :model-value="toStr(values.school_assessment_template_id)"
              @update:model-value="(val) => setFieldValue('school_assessment_template_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue placeholder="Pilih Template" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="opt in templateOptions" :key="opt.id" :value="String(opt.id)">
                  {{ opt.name }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-if="isEdit" name="status">
          <FormItem>
            <FormLabel>Status (Opsional)</FormLabel>
            <Select
              :model-value="values.status"
              @update:model-value="(val) => setFieldValue('status', String(val) as PlacementStatus)"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue placeholder="Pilih Status" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="st in statusOptions" :key="st" :value="st">{{ PLACEMENT_STATUS_LABELS[st] }}</SelectItem>
              </SelectContent>
            </Select>
            <p class="text-xs text-slate-500">Untuk menyelesaikan penempatan, gunakan menu Finalisasi Penempatan.</p>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <!-- Bagian 2: Informasi Mitra (hanya tipe Industri) -->
    <div v-if="isIndustry" class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">Informasi Mitra</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField name="company_id">
          <FormItem class="md:col-span-2">
            <FormLabel>Perusahaan / Mitra</FormLabel>
            <div class="flex flex-col sm:flex-row gap-2">
              <Select :model-value="toStr(values.company_id)" @update:model-value="onCompanyChange">
                <FormControl>
                  <SelectTrigger class="w-full"><SelectValue placeholder="Pilih Mitra" /></SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem v-for="opt in companyOptions" :key="opt.id" :value="String(opt.id)">
                    {{ opt.name }}
                  </SelectItem>
                </SelectContent>
              </Select>
              <Button type="button" variant="outline" @click="showRecommendations = true">
                <Sparkles class="w-4 h-4 " /> Lihat Rekomendasi
              </Button>
            </div>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="company_branch_id">
          <FormItem>
            <FormLabel>Cabang (Opsional)</FormLabel>
            <Select
              :model-value="toStr(values.company_branch_id)"
              :disabled="!values.company_id || isLoadingCompany"
              @update:model-value="(val) => setFieldValue('company_branch_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue :placeholder="isLoadingCompany ? 'Memuat...' : 'Pilih Cabang'" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="opt in branchOptions" :key="opt.id" :value="String(opt.id)">
                  {{ opt.name }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="company_supervisor_id">
          <FormItem>
            <FormLabel>Supervisor Mitra (Opsional)</FormLabel>
            <Select
              :model-value="toStr(values.company_supervisor_id)"
              :disabled="!values.company_id || isLoadingCompany"
              @update:model-value="(val) => setFieldValue('company_supervisor_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue :placeholder="isLoadingCompany ? 'Memuat...' : 'Pilih Supervisor'" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="opt in companySupervisorOptions" :key="opt.id" :value="String(opt.id)">
                  {{ opt.name }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <!-- Bagian 3: Jadwal & Catatan -->
    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">Jadwal &amp; Catatan</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="start_date">
          <FormItem>
            <FormLabel>Tanggal Mulai</FormLabel>
            <FormControl>
              <Input type="date" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="end_date">
          <FormItem>
            <FormLabel>Tanggal Selesai Target</FormLabel>
            <FormControl>
              <Input type="date" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="notes">
          <FormItem class="md:col-span-2">
            <FormLabel>Catatan Tambahan (Opsional)</FormLabel>
            <FormControl>
              <Textarea v-bind="componentField" rows="3" placeholder="Keterangan..." />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <div class="pt-6 flex justify-end gap-3 border-t border-slate-100">
      <Button type="button" variant="outline" @click="router.push('/dashboard/school/placements')">
        <X class="w-4 h-4 " />
        Batal
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
        <Save v-else class="w-4 h-4 " />
        Simpan Data
      </Button>
    </div>

    <RecommendedCompaniesDialog v-model:open="showRecommendations" @select="onRecommendedSelect" />
  </form>
</template>
