<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { useI18n } from 'vue-i18n';
import { intlLocale } from '@/lib/locale';
import { useAuthStore } from '@/stores/auth';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DateInput } from '@/components/ui/date-input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import {
  useMonthlyScheduleQuery,
  usePlacementDetailQuery,
  useWorkScheduleOptionsQuery,
} from '@/hooks/Company/StudentSchedules/studentSchedule.queries';
import { useOverrideScheduleMutation } from '@/hooks/Company/StudentSchedules/studentSchedule.mutations';
import { CalendarClock, Clock, Loader2, Save, UserRound, X } from 'lucide-vue-next';
import type {
  MonthlyScheduleParams,
  StudentScheduleDay,
  WorkScheduleOptionFilters,
} from '@/types/Company/StudentSchedules/studentSchedule';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const { t } = useI18n();

const parsePositiveInt = (value: unknown) => {
  const parsed = Number(Array.isArray(value) ? value[0] : value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

const placementId = computed(() => parsePositiveInt(route.params.placementId));
const initialDate = typeof route.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(route.query.date) ? route.query.date : '';

const canReadPlacement = computed(() =>
  authStore.isCompanyUser
    ? authStore.hasPermission('mentor-allocations:read')
    : authStore.hasPermission('placements:read')
);
const canReadWorkSchedules = computed(() => authStore.hasPermission('work-schedules:read'));
const canReadMonthly = computed(() => authStore.hasPermission('schedules-override:read'));

const { data: placementData, isLoading: isLoadingPlacement } = usePlacementDetailQuery(placementId, canReadPlacement);
const placement = computed(() => placementData.value?.data ?? null);

const scheduleFilters = computed<WorkScheduleOptionFilters>(() => {
  const f: WorkScheduleOptionFilters = { per_page: 100 };
  if (placement.value?.company_branch?.id) f.company_branch_id = placement.value.company_branch.id;
  return f;
});
const scheduleOptionsEnabled = computed(() => canReadWorkSchedules.value && !isLoadingPlacement.value);
const { data: scheduleOptionsData, isLoading: isLoadingSchedules } = useWorkScheduleOptionsQuery(scheduleFilters, scheduleOptionsEnabled);
const scheduleOptions = computed(() => (scheduleOptionsData.value?.data?.data ?? []).filter(s => s.is_active));

const { mutate: overrideSchedule, isPending } = useOverrideScheduleMutation();

const schema = computed(() => toTypedSchema(z.object({
  schedule_date: z.string({ message: t('companyAdmin.studentSchedules.override.validation.dateRequired') }).regex(/^\d{4}-\d{2}-\d{2}$/, t('companyAdmin.studentSchedules.override.validation.dateInvalid')),
  work_schedule_id: z.number({ message: t('companyAdmin.studentSchedules.override.validation.scheduleRequired') }).min(1, t('companyAdmin.studentSchedules.override.validation.scheduleRequired')),
  notes: z.string().trim().max(1000, t('companyAdmin.studentSchedules.override.validation.notesMax')).nullable().optional(),
})));

interface OverrideFormValues {
  schedule_date: string;
  work_schedule_id: number;
  notes: string | null;
}

const { handleSubmit, setFieldValue, values, meta } = useForm<OverrideFormValues>({
  validationSchema: schema,
  initialValues: {
    schedule_date: initialDate,
    work_schedule_id: 0,
    notes: null,
  },
});

const dateParts = computed(() => {
  const match = /^(\d{4})-(\d{2})-\d{2}$/.exec(values.schedule_date ?? '');
  return match ? { year: Number(match[1]), month: Number(match[2]) } : null;
});
const monthlyParams = computed<MonthlyScheduleParams | null>(() =>
  placementId.value && dateParts.value && canReadMonthly.value
    ? { placement_id: placementId.value, year: dateParts.value.year, month: dateParts.value.month }
    : null
);
const { data: monthlyData } = useMonthlyScheduleQuery(monthlyParams);
const currentDay = computed<StudentScheduleDay | null>(() =>
  monthlyData.value?.data?.days.find(d => d.date === values.schedule_date) ?? null
);

watch(currentDay, (day) => {
  if (!day || meta.value.dirty) return;
  if (day.override_source === 'student' && day.work_schedule) {
    setFieldValue('work_schedule_id', day.work_schedule.id);
    setFieldValue('notes', day.notes);
  }
}, { immediate: true });

const timeRange = (start: string | null | undefined, end: string | null | undefined) =>
  `${start ? start.slice(0, 5) : '-'} - ${end ? end.slice(0, 5) : '-'}`;

const formatDate = (value: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return value;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    .toLocaleDateString(intlLocale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
};

const backQuery = computed(() => {
  const query: Record<string, string> = {};
  if (placementId.value) query.placement = String(placementId.value);
  if (dateParts.value) {
    query.year = String(dateParts.value.year);
    query.month = String(dateParts.value.month);
  }
  return query;
});
const backUrl = computed(() => router.resolve({ name: 'company.student-schedules', query: backQuery.value }).href);

const goBack = () => router.push({ name: 'company.student-schedules', query: backQuery.value });

const onSubmit = handleSubmit((formValues) => {
  if (!placementId.value) return;
  overrideSchedule({
    internship_placement_id: placementId.value,
    schedule_date: formValues.schedule_date,
    work_schedule_id: formValues.work_schedule_id,
    notes: formValues.notes?.trim() || null,
  }, {
    onSuccess: () => goBack()
  });
});

const toStr = (value: number | null | undefined) => (value ? String(value) : undefined);
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('companyAdmin.studentSchedules.override.title')"
      :subtitle="t('companyAdmin.studentSchedules.override.subtitle')"
      :back-url="backUrl"
      :icon="CalendarClock"
    />

    <div class="bg-white rounded-md border shadow-sm p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div class="flex items-center gap-3">
        <div class="p-2 rounded-lg bg-slate-100 text-teal-internity shrink-0">
          <Loader2 v-if="isLoadingPlacement" class="w-5 h-5 animate-spin" />
          <UserRound v-else class="w-5 h-5" />
        </div>
        <div class="flex flex-col">
          <span class="text-sm font-bold text-navy-internity">{{ placement?.student?.full_name || t('companyAdmin.studentSchedules.override.defaultStudent') }}</span>
          <span class="text-xs text-slate-500">
            <template v-if="placement">
              {{ placement.student?.student_number || '-' }}
              <template v-if="placement.student?.class">&middot; {{ placement.student.class.name }}</template>
              &middot; {{ placement.company?.name || '-' }}
              <template v-if="placement.company_branch">&middot; {{ placement.company_branch.name }}</template>
            </template>
            <template v-else>{{ t('companyAdmin.studentSchedules.override.placementNumber', { id: placementId }) }}</template>
          </span>
        </div>
      </div>

      <div v-if="currentDay" class="flex flex-col md:items-end gap-1">
        <span class="text-xs text-slate-500">{{ t('companyAdmin.studentSchedules.override.currentSchedule', { date: formatDate(currentDay.date) }) }}</span>
        <div class="flex items-center gap-2">
          <Badge v-if="!currentDay.is_working_day" variant="outline" class="border-transparent bg-red-100 text-red-700">{{ t('companyAdmin.studentSchedules.override.holiday') }}</Badge>
          <template v-else>
            <span class="text-sm font-bold text-navy-internity">{{ currentDay.work_schedule?.name || t('companyAdmin.studentSchedules.override.regularSchedule') }}</span>
            <span v-if="currentDay.work_schedule" class="flex items-center gap-1 text-xs font-mono text-slate-600">
              <Clock class="w-3 h-3 text-teal-internity" />
              {{ timeRange(currentDay.work_schedule.work_start_time, currentDay.work_schedule.work_end_time) }}
            </span>
          </template>
          <Badge v-if="currentDay.override_source" variant="warning">
            {{ currentDay.override_source === 'student' ? t('companyAdmin.studentSchedules.override.overrideStudent') : t('companyAdmin.studentSchedules.override.overrideBranch') }}
          </Badge>
        </div>
        <span v-if="currentDay.notes" class="text-xs text-slate-500">{{ t('companyAdmin.studentSchedules.override.notes', { notes: currentDay.notes }) }}</span>
      </div>
    </div>

    <form class="bg-white rounded-md border shadow-sm p-6 space-y-8" @submit.prevent="onSubmit">
      <div class="space-y-4">
        <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('companyAdmin.studentSchedules.override.detailTitle') }}</h3>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField v-slot="{ componentField }" name="schedule_date">
            <FormItem>
              <FormLabel>{{ t('companyAdmin.studentSchedules.override.date') }}</FormLabel>
              <FormControl>
                <DateInput class="w-full" v-bind="componentField" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField name="work_schedule_id">
            <FormItem>
              <FormLabel>{{ t('companyAdmin.studentSchedules.override.workSchedule') }}</FormLabel>
              <Select
                :model-value="toStr(values.work_schedule_id)"
                :disabled="isLoadingSchedules || !canReadWorkSchedules"
                @update:model-value="(val) => setFieldValue('work_schedule_id', Number(val))"
              >
                <FormControl>
                  <SelectTrigger class="w-full">
                    <SelectValue :placeholder="isLoadingSchedules ? t('companyAdmin.studentSchedules.override.loadingSchedules') : t('companyAdmin.studentSchedules.override.selectSchedule')" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem v-for="schedule in scheduleOptions" :key="schedule.id" :value="String(schedule.id)">
                    {{ schedule.name }} ({{ timeRange(schedule.work_start_time, schedule.work_end_time) }})
                  </SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          </FormField>
        </div>

        <FormField v-slot="{ componentField }" name="notes">
          <FormItem>
            <FormLabel>{{ t('companyAdmin.studentSchedules.override.notesOptional') }}</FormLabel>
            <FormControl>
              <Textarea rows="3" :placeholder="t('companyAdmin.studentSchedules.override.notesPlaceholder')" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <div class="pt-6 flex justify-end gap-3 border-t border-slate-100">
        <Button type="button" variant="outline" @click="goBack">
          <X class="w-4 h-4 " />
          {{ t('common.actions.cancel') }}
        </Button>
        <Button type="submit" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
          <Save v-else class="w-4 h-4 " />
          {{ t('companyAdmin.studentSchedules.override.submit') }}
        </Button>
      </div>
    </form>
  </div>
</template>
