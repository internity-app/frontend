<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { toStr } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { DateInput } from '@/components/ui/date-input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { usePlacementFormOptionsQuery, useRecommendedCompaniesQuery } from '@/hooks/School/Placements/placement.queries';
import { useCompanyDetailQuery } from '@/hooks/School/Companies/company.queries';
import { FileText, Loader2, Save, X } from 'lucide-vue-next';
import {
  PLACEMENT_STATUS_OPTIONS,
  PLACEMENT_STATUS_TRANSITIONS,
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
const { t, te } = useI18n();
const isEdit = computed(() => !!props.placement);

/**
 * Penempatan baru dan penempatan berstatus Draft memakai dua tombol (Save As Draft dan Submit Penempatan),
 * bukan dropdown status. Penempatan lain tetap memilih status lewat dropdown.
 */
const isDraftMode = computed(() => !isEdit.value || props.placement?.status === 'Draft');

/**
 * Draft hanya lewat tombol. Status Completed hanya lewat Finalisasi: backend tidak menjalankan cek sertifikat,
 * tanggal selesai aktual, dan pengarsipan alumni bila status diubah lewat edit. Tetap tampil jika penempatan
 * memang sudah Completed. Pilihan dibatasi ke status saat ini dan transisi yang diizinkan backend.
 */
const statusOptions = computed(() => {
  const current = props.placement?.status;
  const reachable = current ? [current, ...PLACEMENT_STATUS_TRANSITIONS[current]] : PLACEMENT_STATUS_OPTIONS;
  return PLACEMENT_STATUS_OPTIONS.filter((st) => reachable.includes(st) && st !== 'Draft' && (st !== 'Completed' || current === 'Completed'));
});

const getStatusLabel = (status: PlacementStatus) => {
  const key = `companyOps.allocations.status.${status}`;
  return te(key) ? t(key) : status;
};

const schema = computed(() => toTypedSchema(z.object({
  placement_type: z.enum(['Industry', 'School'], { message: t('schoolPlacement.placements.form.validation.typeRequired') }),
  internship_period_id: z.number({ message: t('schoolPlacement.placements.form.validation.periodRequired') }).min(1, t('schoolPlacement.placements.form.validation.periodRequired')),
  student_id: z.number({ message: t('schoolPlacement.placements.form.validation.studentRequired') }).min(1, t('schoolPlacement.placements.form.validation.studentRequired')),
  school_supervisor_id: z.number({ message: t('schoolPlacement.placements.form.validation.supervisorRequired') }).min(1, t('schoolPlacement.placements.form.validation.supervisorRequired')),
  school_assessment_template_id: z.number({ message: t('schoolPlacement.placements.form.validation.templateRequired') }).min(1, t('schoolPlacement.placements.form.validation.templateRequired')),
  start_date: z.string().min(1, t('schoolPlacement.placements.form.validation.startDateRequired')),
  end_date: z.string().min(1, t('schoolPlacement.placements.form.validation.endDateRequired')),
  company_id: z.number().nullable().optional(),
  company_branch_id: z.number().nullable().optional(),
  company_supervisor_id: z.number().nullable().optional(),
  default_work_schedule_id: z.number().nullable().optional(),
  status: z.enum(['Draft', 'Pending', 'Active', 'Completed', 'Cancelled', 'Dropped']).optional(),
  notes: z.string().nullable().optional(),
}).superRefine((data, ctx) => {
  if (data.placement_type === 'Industry' && !data.company_id) {
    ctx.addIssue({ code: 'custom', path: ['company_id'], message: t('schoolPlacement.placements.form.validation.companyRequired') });
  }
  if (data.placement_type !== 'Industry' && !data.default_work_schedule_id) {
    ctx.addIssue({ code: 'custom', path: ['default_work_schedule_id'], message: t('schoolPlacement.placements.form.validation.workScheduleRequired') });
  }
  if (data.start_date && data.end_date && data.end_date < data.start_date) {
    ctx.addIssue({ code: 'custom', path: ['end_date'], message: t('schoolPlacement.placements.form.validation.endBeforeStart') });
  }
})));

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
  default_work_schedule_id: number | null;
  status?: PlacementStatus;
  notes: string | null;
}

const p = props.placement;
const { handleSubmit, setFieldValue, values, errors } = useForm<PlacementFormValues>({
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
    default_work_schedule_id: p?.default_work_schedule_id ?? null,
    status: p?.status,
    notes: p?.notes ?? null,
  },
});

const canReadFormOptions = computed(() => useAuthStore().hasPermission('placements:create'));
const { data: formOptions, isLoading: isLoadingOptions } = canReadFormOptions.value ? usePlacementFormOptionsQuery() : { data: ref(undefined), isLoading: ref(false) };

const isIndustry = computed(() => values.placement_type === 'Industry');
const selectedType = computed(() => PLACEMENT_TYPE_OPTIONS.find(o => o.value === values.placement_type));

const companyIdRef = computed(() => (isIndustry.value && values.company_id ? values.company_id : 0));
const { data: companyDetail, isFetching: isLoadingCompany } = useAuthStore().hasPermission('companies:read')
  ? useCompanyDetailQuery(companyIdRef)
  : { data: ref(undefined), isFetching: ref(false) };

watch(formOptions, (options) => {
  if (values.internship_period_id) return;
  const activePeriod = options?.data?.internship_periods.find(o => o.is_active);
  if (activePeriod) setFieldValue('internship_period_id', activePeriod.id);
}, { immediate: true });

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

const studentMajorId = computed(() =>
  (formOptions.value?.data?.available_students ?? []).find(o => o.id === values.student_id)?.major_id ?? null
);

// Template mengikuti jurusan siswa; sebelum siswa dipilih semua template ditampilkan.
const templateOptions = computed(() => {
  const list = (formOptions.value?.data?.assessment_templates ?? [])
    .filter(o => studentMajorId.value === null || o.major_id === studentMajorId.value)
    .map(o => ({ id: o.id, name: o.name }));
  const current = props.placement?.school_assessment_template;
  if (current && !list.some(o => o.id === current.id)) list.unshift({ id: current.id, name: current.name });
  return list;
});

watch(studentMajorId, () => {
  if (templateOptions.value.some(o => o.id === values.school_assessment_template_id)) return;
  setFieldValue('school_assessment_template_id', templateOptions.value.length === 1 ? templateOptions.value[0].id : 0);
});

const workScheduleOptions = computed(() =>
  (formOptions.value?.data?.work_schedules ?? []).map(o => ({
    id: o.id,
    label: `${o.name} (${o.work_start_time.slice(0, 5)} - ${o.work_end_time.slice(0, 5)})`,
  }))
);

// Satu-satunya jadwal langsung dipilih agar siswa tidak perlu memilih manual.
watch([workScheduleOptions, isIndustry], ([options, industry]) => {
  if (!industry && !values.default_work_schedule_id && options.length === 1) {
    setFieldValue('default_work_schedule_id', options[0].id);
  }
}, { immediate: true });

const { data: recommendedData, isFetching: isLoadingRecommended } = useAuthStore().hasPermission('placements:read')
  ? useRecommendedCompaniesQuery(studentMajorId)
  : { data: ref(undefined), isFetching: ref(false) };

const companyPlaceholder = computed(() => {
  if (!studentMajorId.value) return t('schoolPlacement.placements.form.companyStudentFirst');
  if (isLoadingRecommended.value) return t('common.state.loading');
  return companyOptions.value.length === 0
    ? t('schoolPlacement.placements.form.companyEmpty')
    : t('schoolPlacement.placements.form.companyPlaceholder');
});

// Mitra diambil dari rekomendasi sesuai jurusan siswa yang dipilih.
const companyOptions = computed(() => {
  const list = (recommendedData.value?.data ?? []).map(o => ({ id: o.id, name: o.name }));
  const current = props.placement?.company;
  if (current && !list.some(o => o.id === current.id)) list.unshift({ id: current.id, name: current.name });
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
  if (admin) list.push({ id: admin.id, name: admin.full_name ?? t('schoolPlacement.placements.form.supervisorFallback', { id: admin.id }) });
  const current = props.placement?.company_supervisor;
  if (current && values.company_id === props.placement?.company?.id && !list.some(o => o.id === current.id)) {
    list.unshift({ id: current.id, name: current.full_name ?? t('schoolPlacement.placements.form.supervisorFallback', { id: current.id }) });
  }
  return list;
});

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

watch(() => values.company_id, (id) => {
  if (!id) {
    setFieldValue('company_branch_id', null);
    setFieldValue('company_supervisor_id', null);
  }
});

/** `status` dari tombol (Draft atau Pending) menggantikan dropdown; tanpa argumen dipakai status dari dropdown. */
const submitForm = (status?: PlacementStatus) => handleSubmit((formValues) => {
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
    default_work_schedule_id: industry ? null : formValues.default_work_schedule_id ?? null,
    notes: formValues.notes || null,
  };
  const targetStatus = status ?? formValues.status;
  if (targetStatus) payload.status = targetStatus;
  emit('submit', payload);
})();
</script>

<template>
  <div v-if="isLoadingOptions" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
    <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
  </div>

  <form v-else class="bg-white rounded-md border shadow-sm p-6 space-y-8" @submit.prevent="submitForm(isDraftMode ? 'Pending' : undefined)">
    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('schoolPlacement.placements.form.sections.basic') }}</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField name="placement_type">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('schoolPlacement.placements.form.placementType') }}</FormLabel>
            <Select :model-value="values.placement_type" @update:model-value="onTypeChange">
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolPlacement.placements.form.placementTypePlaceholder')" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="opt in PLACEMENT_TYPE_OPTIONS" :key="opt.value" :value="opt.value">
                  {{ t(`schoolPlacement.placements.type.${opt.value}.label`) }}
                </SelectItem>
              </SelectContent>
            </Select>
            <p v-if="selectedType" class="text-xs text-slate-500">{{ t(`schoolPlacement.placements.type.${selectedType.value}.description`) }}</p>
            <FormMessage />
          </FormItem>
        </FormField>

        <p v-if="errors.internship_period_id" class="text-sm text-destructive md:col-span-2">{{ errors.internship_period_id }}</p>

        <FormField name="student_id">
          <FormItem>
            <FormLabel>{{ t('schoolPlacement.placements.form.student') }}</FormLabel>
            <Select
              :model-value="toStr(values.student_id)"
              @update:model-value="(val) => setFieldValue('student_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolPlacement.placements.form.studentPlaceholder')" /></SelectTrigger>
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
            <FormLabel>{{ t('schoolPlacement.placements.form.supervisor') }}</FormLabel>
            <Select
              :model-value="toStr(values.school_supervisor_id)"
              @update:model-value="(val) => setFieldValue('school_supervisor_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolPlacement.placements.form.supervisorPlaceholder')" /></SelectTrigger>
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
            <FormLabel>{{ t('schoolPlacement.placements.form.template') }}</FormLabel>
            <Select
              :model-value="toStr(values.school_assessment_template_id)"
              @update:model-value="(val) => setFieldValue('school_assessment_template_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolPlacement.placements.form.templatePlaceholder')" /></SelectTrigger>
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

        <FormField v-if="!isIndustry" name="default_work_schedule_id">
          <FormItem>
            <FormLabel>{{ t('schoolPlacement.placements.form.workSchedule') }}</FormLabel>
            <Select
              :model-value="toStr(values.default_work_schedule_id)"
              @update:model-value="(val) => setFieldValue('default_work_schedule_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolPlacement.placements.form.workSchedulePlaceholder')" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="opt in workScheduleOptions" :key="opt.id" :value="String(opt.id)">
                  {{ opt.label }}
                </SelectItem>
              </SelectContent>
            </Select>
            <p class="text-xs text-slate-500">{{ t('schoolPlacement.placements.form.workScheduleHint') }}</p>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-if="!isDraftMode" name="status">
          <FormItem>
            <FormLabel>{{ t('schoolPlacement.placements.form.status') }}</FormLabel>
            <Select
              :model-value="values.status"
              @update:model-value="(val) => setFieldValue('status', String(val) as PlacementStatus)"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue :placeholder="t('schoolPlacement.placements.form.statusPlaceholder')" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="st in statusOptions" :key="st" :value="st">{{ getStatusLabel(st) }}</SelectItem>
              </SelectContent>
            </Select>
            <p class="text-xs text-slate-500">{{ t('schoolPlacement.placements.form.statusHint') }}</p>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <div v-if="isIndustry" class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('schoolPlacement.placements.form.sections.partner') }}</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField name="company_id">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('schoolPlacement.placements.form.company') }}</FormLabel>
            <Select
              :model-value="toStr(values.company_id)"
              :disabled="!studentMajorId && !values.company_id"
              @update:model-value="onCompanyChange"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue :placeholder="companyPlaceholder" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="opt in companyOptions" :key="opt.id" :value="String(opt.id)">
                  {{ opt.name }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="company_branch_id">
          <FormItem>
            <FormLabel>{{ t('schoolPlacement.placements.form.branch') }}</FormLabel>
            <Select
              :model-value="toStr(values.company_branch_id)"
              :disabled="!values.company_id || isLoadingCompany"
              @update:model-value="(val) => setFieldValue('company_branch_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue :placeholder="isLoadingCompany ? t('common.state.loading') : t('schoolPlacement.placements.form.branchPlaceholder')" /></SelectTrigger>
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
            <FormLabel>{{ t('schoolPlacement.placements.form.companySupervisor') }}</FormLabel>
            <Select
              :model-value="toStr(values.company_supervisor_id)"
              :disabled="!values.company_id || isLoadingCompany"
              @update:model-value="(val) => setFieldValue('company_supervisor_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue :placeholder="isLoadingCompany ? t('common.state.loading') : t('schoolPlacement.placements.form.companySupervisorPlaceholder')" /></SelectTrigger>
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

    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('schoolPlacement.placements.form.sections.schedule') }}</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="start_date">
          <FormItem>
            <FormLabel>{{ t('schoolPlacement.placements.form.startDate') }}</FormLabel>
            <FormControl>
              <DateInput v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="end_date">
          <FormItem>
            <FormLabel>{{ t('schoolPlacement.placements.form.endDate') }}</FormLabel>
            <FormControl>
              <DateInput v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="notes">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('schoolPlacement.placements.form.notes') }}</FormLabel>
            <FormControl>
              <Textarea v-bind="componentField" rows="3" :placeholder="t('schoolPlacement.placements.form.notesPlaceholder')" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <div class="pt-6 flex flex-col gap-3 border-t border-slate-100 md:flex-row md:items-center md:justify-end">
      <p v-if="isDraftMode" class="text-xs text-slate-500 md:mr-auto">{{ t('schoolPlacement.placements.form.statusHintCreate') }}</p>
      <Button type="button" variant="outline" @click="router.push('/dashboard/school/placements')">
        <X class="w-4 h-4 " />
        {{ t('schoolPlacement.placements.form.cancel') }}
      </Button>
      <Button v-if="isDraftMode" type="button" variant="outline" :disabled="isPending" @click="submitForm('Draft')">
        <FileText class="w-4 h-4" />
        {{ t('schoolPlacement.placements.form.saveAsDraft') }}
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
        <Save v-else class="w-4 h-4 " />
        {{ t(isDraftMode ? 'schoolPlacement.placements.form.submit' : 'schoolPlacement.placements.form.saveChanges') }}
      </Button>
    </div>
  </form>
</template>
