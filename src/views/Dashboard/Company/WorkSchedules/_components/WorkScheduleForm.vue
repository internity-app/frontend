<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { useAuthStore } from '@/stores/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useBranchesQuery } from '@/hooks/Company/Branches/branch.queries';
import { Loader2, Save, X } from 'lucide-vue-next';
import type { BranchFilters } from '@/types/Company/Branches/branch';
import {
  WORK_SCHEDULE_DAYS,
  type WorkSchedule,
  type WorkSchedulePayload,
  type WorkScheduleDayKey,
} from '@/types/Company/WorkSchedules/workSchedule';

const props = defineProps<{
  schedule?: WorkSchedule | null;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: WorkSchedulePayload): void;
}>();

const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();

const canListBranches = computed(() => authStore.hasPermission('company-branches:read'));
const branchFilters = ref<BranchFilters>({ per_page: 100 });
const { data: branchesData } = useBranchesQuery(branchFilters, canListBranches);

const branchOptions = computed(() => {
  const list = (branchesData.value?.data?.data ?? []).map((branch) => ({
    id: branch.id,
    name: branch.name,
    companyName: authStore.isCompanyUser ? null : branch.company?.name ?? null,
  }));
  const current = props.schedule?.company_branch;
  if (current && !list.some((item) => item.id === current.id)) {
    list.unshift({ id: current.id, name: current.name, companyName: null });
  }
  return list;
});

const timeField = (requiredMessage: string) =>
  z.string({ message: requiredMessage }).min(1, requiredMessage).regex(/^\d{2}:\d{2}$/, t('companyOps.workSchedules.form.validation.timeFormat'));

const schema = computed(() => toTypedSchema(z.object({
  company_branch_id: z.number({ message: t('companyOps.workSchedules.form.validation.branchRequired') }).nullable().refine((val) => val !== null, t('companyOps.workSchedules.form.validation.branchRequired')),
  name: z.string().trim().min(1, t('companyOps.workSchedules.form.validation.nameRequired')).max(100, t('companyOps.workSchedules.form.validation.nameMax')),
  work_start_time: timeField(t('companyOps.workSchedules.form.validation.startRequired')),
  work_end_time: timeField(t('companyOps.workSchedules.form.validation.endRequired')),
  late_after: timeField(t('companyOps.workSchedules.form.validation.lateAfterRequired')),
  is_monday: z.boolean(),
  is_tuesday: z.boolean(),
  is_wednesday: z.boolean(),
  is_thursday: z.boolean(),
  is_friday: z.boolean(),
  is_saturday: z.boolean(),
  is_sunday: z.boolean(),
  is_active: z.boolean(),
})));

interface WorkScheduleFormValues {
  company_branch_id: number | null;
  name: string;
  work_start_time: string;
  work_end_time: string;
  late_after: string;
  is_monday: boolean;
  is_tuesday: boolean;
  is_wednesday: boolean;
  is_thursday: boolean;
  is_friday: boolean;
  is_saturday: boolean;
  is_sunday: boolean;
  is_active: boolean;
}

const s = props.schedule;
const toTime = (value: string | null | undefined) => (value ? value.slice(0, 5) : '');

const { handleSubmit, setFieldValue, values } = useForm<WorkScheduleFormValues>({
  validationSchema: schema,
  initialValues: {
    company_branch_id: s?.company_branch_id ?? null,
    name: s?.name ?? '',
    work_start_time: toTime(s?.work_start_time),
    work_end_time: toTime(s?.work_end_time),
    late_after: toTime(s?.late_after),
    is_monday: s?.is_monday ?? true,
    is_tuesday: s?.is_tuesday ?? true,
    is_wednesday: s?.is_wednesday ?? true,
    is_thursday: s?.is_thursday ?? true,
    is_friday: s?.is_friday ?? true,
    is_saturday: s?.is_saturday ?? false,
    is_sunday: s?.is_sunday ?? false,
    is_active: s?.is_active ?? true,
  },
});

const hasWorkingDay = computed(() => WORK_SCHEDULE_DAYS.some((day) => values[day.key]));

const toggleDay = (key: WorkScheduleDayKey, event: Event) => {
  setFieldValue(key, (event.target as HTMLInputElement).checked);
};

const onSubmit = handleSubmit((formValues) => {
  if (formValues.company_branch_id === null) return;

  emit('submit', {
    company_branch_id: formValues.company_branch_id,
    name: formValues.name.trim(),
    work_start_time: formValues.work_start_time,
    work_end_time: formValues.work_end_time,
    late_after: formValues.late_after,
    is_monday: formValues.is_monday,
    is_tuesday: formValues.is_tuesday,
    is_wednesday: formValues.is_wednesday,
    is_thursday: formValues.is_thursday,
    is_friday: formValues.is_friday,
    is_saturday: formValues.is_saturday,
    is_sunday: formValues.is_sunday,
    is_active: formValues.is_active,
  });
});

const toStr = (value: number | null | undefined) => (value ? String(value) : undefined);
</script>

<template>
  <form class="bg-white rounded-md border shadow-sm p-6 space-y-8" @submit.prevent="onSubmit">
    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('companyOps.workSchedules.form.info') }}</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField name="company_branch_id">
          <FormItem>
            <FormLabel>{{ t('companyOps.shared.branch') }}</FormLabel>
            <Select
              v-if="branchOptions.length > 0"
              :model-value="toStr(values.company_branch_id)"
              @update:model-value="(val) => setFieldValue('company_branch_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue :placeholder="t('companyOps.shared.selectBranch')" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="branch in branchOptions" :key="branch.id" :value="String(branch.id)">
                  {{ branch.companyName ? `${branch.name} - ${branch.companyName}` : branch.name }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormControl v-else>
              <Input
                type="number"
                min="1"
                :placeholder="t('companyOps.workSchedules.form.branchIdPlaceholder')"
                class="w-full"
                :model-value="values.company_branch_id ?? ''"
                @update:model-value="(val) => setFieldValue('company_branch_id', val === '' ? null : Number(val))"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="name">
          <FormItem>
            <FormLabel>{{ t('companyOps.workSchedules.form.name') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t('companyOps.workSchedules.form.namePlaceholder')" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('companyOps.workSchedules.form.workHours') }}</h3>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <FormField v-slot="{ componentField }" name="work_start_time">
          <FormItem>
            <FormLabel>{{ t('companyOps.workSchedules.form.startTime') }}</FormLabel>
            <FormControl>
              <Input type="time" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="work_end_time">
          <FormItem>
            <FormLabel>{{ t('companyOps.workSchedules.form.endTime') }}</FormLabel>
            <FormControl>
              <Input type="time" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="late_after">
          <FormItem>
            <FormLabel>{{ t('companyOps.workSchedules.form.lateAfter') }}</FormLabel>
            <FormControl>
              <Input type="time" class="w-full" v-bind="componentField" />
            </FormControl>
            <p class="text-xs text-slate-500">{{ t('companyOps.workSchedules.form.lateAfterHint') }}</p>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('companyOps.workSchedules.form.workDays') }}</h3>
      <div class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        <div v-for="day in WORK_SCHEDULE_DAYS" :key="day.key" class="flex items-center gap-2">
          <input
            :id="`schedule-${day.key}`"
            type="checkbox"
            :checked="values[day.key]"
            class="h-4 w-4 rounded border-slate-300 text-teal-internity focus:ring-teal-internity"
            @change="(e) => toggleDay(day.key, e)"
          />
          <label :for="`schedule-${day.key}`" class="text-sm font-medium cursor-pointer">{{ t(`companyOps.workSchedules.days.${day.key}.label`) }}</label>
        </div>
      </div>
      <p v-if="!hasWorkingDay" class="text-xs text-amber-600">{{ t('companyOps.workSchedules.form.noWorkDayWarning') }}</p>
    </div>

    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('companyOps.workSchedules.form.statusSection') }}</h3>
      <div class="flex items-center gap-2">
        <input
          id="schedule-active"
          type="checkbox"
          :checked="values.is_active"
          class="h-4 w-4 rounded border-slate-300 text-teal-internity focus:ring-teal-internity"
          @change="(e) => setFieldValue('is_active', (e.target as HTMLInputElement).checked)"
        />
        <label for="schedule-active" class="text-sm font-medium cursor-pointer">{{ t('companyOps.workSchedules.form.activeLabel') }}</label>
      </div>
    </div>

    <div class="pt-6 flex justify-end gap-3 border-t border-slate-100">
      <Button type="button" variant="outline" @click="router.push({ name: 'company.work-schedules' })">
        <X class="w-4 h-4 " />
        {{ t('common.actions.cancel') }}
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
        <Save v-else class="w-4 h-4 " />
        {{ t('companyOps.shared.saveData') }}
      </Button>
    </div>
  </form>
</template>
