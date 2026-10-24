<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2, Save, X } from 'lucide-vue-next';
import {
  WORK_SCHEDULE_DAYS,
  type SchoolWorkSchedule,
  type SchoolWorkSchedulePayload,
  type WorkScheduleDayKey,
} from '@/types/School/WorkSchedules/workSchedule';

const props = defineProps<{
  schedule?: SchoolWorkSchedule | null;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: SchoolWorkSchedulePayload): void;
}>();

const router = useRouter();
const { t } = useI18n();

const timeField = (requiredMessage: string) =>
  z.string({ message: requiredMessage }).min(1, requiredMessage).regex(/^\d{2}:\d{2}$/, t('companyOps.workSchedules.form.validation.timeFormat'));

const schema = computed(() => toTypedSchema(z.object({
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
  emit('submit', { ...formValues, name: formValues.name.trim() });
});
</script>

<template>
  <form class="bg-white rounded-md border shadow-sm p-6 space-y-8" @submit.prevent="onSubmit">
    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('companyOps.workSchedules.form.info') }}</h3>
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
            :id="`school-schedule-${day.key}`"
            type="checkbox"
            :checked="values[day.key]"
            class="h-4 w-4 rounded border-slate-300 text-teal-internity focus:ring-teal-internity"
            @change="(e) => toggleDay(day.key, e)"
          />
          <label :for="`school-schedule-${day.key}`" class="text-sm font-medium cursor-pointer">{{ t(`companyOps.workSchedules.days.${day.key}.label`) }}</label>
        </div>
      </div>
      <p v-if="!hasWorkingDay" class="text-xs text-amber-600">{{ t('companyOps.workSchedules.form.noWorkDayWarning') }}</p>
    </div>

    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('companyOps.workSchedules.form.statusSection') }}</h3>
      <div class="flex items-center gap-2">
        <input
          id="school-schedule-active"
          type="checkbox"
          :checked="values.is_active"
          class="h-4 w-4 rounded border-slate-300 text-teal-internity focus:ring-teal-internity"
          @change="(e) => setFieldValue('is_active', (e.target as HTMLInputElement).checked)"
        />
        <label for="school-schedule-active" class="text-sm font-medium cursor-pointer">{{ t('companyOps.workSchedules.form.activeLabel') }}</label>
      </div>
    </div>

    <div class="pt-6 flex justify-end gap-3 border-t border-slate-100">
      <Button type="button" variant="outline" @click="router.push({ name: 'school.work-schedules' })">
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
