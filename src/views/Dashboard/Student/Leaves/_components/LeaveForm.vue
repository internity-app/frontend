<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { formatClock } from '@/lib/date';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DateInput } from '@/components/ui/date-input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2, Save, X, Paperclip } from 'lucide-vue-next';
import FileAttachmentPicker from '@/components/ui/FileAttachmentPicker.vue';
import { useAuthStore } from '@/stores/auth';
import { useOwnPlacementOptionsQuery } from '@/hooks/Dashboard/ownPlacement.queries';
import {
  LEAVE_ATTACHMENT_TYPES,
  LEAVE_MAX_ATTACHMENTS,
  LEAVE_MAX_ATTACHMENT_SIZE,
  LEAVE_TYPE_OPTIONS,
  SINGLE_DAY_LEAVE_TYPES,
  START_TIME_REQUIRED_LEAVE_TYPES,
  END_TIME_REQUIRED_LEAVE_TYPES,
} from '@/types/Student/Leaves/leave';
import type { Leave, LeavePayload, LeaveType, UpdateLeavePayload } from '@/types/Student/Leaves/leave';

const props = defineProps<{
  leave?: Leave | null;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'create', payload: LeavePayload): void;
  (e: 'update', payload: UpdateLeavePayload): void;
}>();

const { t, te } = useI18n();
const router = useRouter();
const authStore = useAuthStore();
const isEdit = computed(() => !!props.leave);
const needsChildPicker = !props.leave && !authStore.hasRoleType('Student');
const { options: placementOptions } = needsChildPicker && authStore.hasPermission('placements:read') ? useOwnPlacementOptionsQuery() : { options: computed(() => []) };

const typeLabel = (type: LeaveType) => {
  const key = `studentServices.leaves.type.${type}`;
  return te(key) ? t(key) : type;
};

const schema = computed(() => {
  const timeField = z.string().regex(/^(\d{2}:\d{2})?$/, t('studentServices.leaves.form.validation.timeInvalid'));

  return toTypedSchema(z.object({
    internship_placement_id: z.number().int().nullable().optional(),
    leave_type: z.enum(LEAVE_TYPE_OPTIONS as [LeaveType, ...LeaveType[]], {
      required_error: t('studentServices.leaves.form.validation.leaveTypeRequired'),
      invalid_type_error: t('studentServices.leaves.form.validation.leaveTypeRequired'),
    }),
    start_date: z.string({ required_error: t('studentServices.leaves.form.validation.startDateRequired') }).min(1, t('studentServices.leaves.form.validation.startDateRequired')),
    end_date: z.string({ required_error: t('studentServices.leaves.form.validation.endDateRequired') }).min(1, t('studentServices.leaves.form.validation.endDateRequired')),
    start_time: timeField,
    end_time: timeField,
    target_work_date: z.string().optional(),
    exchange_holiday_date: z.string().optional(),
    reason: z.string({ required_error: t('studentServices.leaves.form.validation.reasonRequired') }).trim().min(1, t('studentServices.leaves.form.validation.reasonRequired')).max(2000, t('studentServices.leaves.form.validation.reasonMax')),
    attachments: z.array(z.instanceof(File)).superRefine((files, ctx) => {
      if (files.length > LEAVE_MAX_ATTACHMENTS) {
        ctx.addIssue({ code: 'custom', message: t('studentServices.leaves.form.validation.attachmentCount', { max: LEAVE_MAX_ATTACHMENTS }) });
      }
      for (const file of files) {
        if (!LEAVE_ATTACHMENT_TYPES.includes(file.type)) {
          ctx.addIssue({ code: 'custom', message: t('studentServices.leaves.form.validation.attachmentType', { name: file.name }) });
        } else if (file.size > LEAVE_MAX_ATTACHMENT_SIZE) {
          ctx.addIssue({ code: 'custom', message: t('studentServices.leaves.form.validation.attachmentSize', { name: file.name }) });
        }
      }
    }),
  }).superRefine((data, ctx) => {
    if (needsChildPicker && !data.internship_placement_id) {
      ctx.addIssue({ code: 'custom', path: ['internship_placement_id'], message: t('studentServices.leaves.form.validation.studentRequired') });
    }
    if (data.end_date < data.start_date) {
      ctx.addIssue({ code: 'custom', path: ['end_date'], message: t('studentServices.leaves.form.validation.endBeforeStart') });
    }
    if (SINGLE_DAY_LEAVE_TYPES.includes(data.leave_type) && data.end_date !== data.start_date) {
      ctx.addIssue({ code: 'custom', path: ['end_date'], message: t('studentServices.leaves.form.validation.singleDayOnly') });
    }
    if (START_TIME_REQUIRED_LEAVE_TYPES.includes(data.leave_type) && !data.start_time) {
      ctx.addIssue({ code: 'custom', path: ['start_time'], message: t('studentServices.leaves.form.validation.startTimeRequired') });
    }
    if (END_TIME_REQUIRED_LEAVE_TYPES.includes(data.leave_type) && !data.end_time) {
      ctx.addIssue({ code: 'custom', path: ['end_time'], message: t('studentServices.leaves.form.validation.endTimeRequired') });
    }
    if (data.leave_type === 'Compensation') {
      if (!data.exchange_holiday_date) {
        ctx.addIssue({ code: 'custom', path: ['exchange_holiday_date'], message: t('studentServices.leaves.form.validation.exchangeHolidayDateRequired') });
      }
      if (!data.target_work_date) {
        ctx.addIssue({ code: 'custom', path: ['target_work_date'], message: t('studentServices.leaves.form.validation.targetWorkDateRequired') });
      }
      if (data.exchange_holiday_date && data.exchange_holiday_date === data.target_work_date) {
        ctx.addIssue({ code: 'custom', path: ['target_work_date'], message: t('studentServices.leaves.form.validation.compensationDatesDifferent') });
      }
    }
    if (data.leave_type === 'HalfDay' && data.start_time && data.end_time && data.end_time <= data.start_time) {
      ctx.addIssue({ code: 'custom', path: ['end_time'], message: t('studentServices.leaves.form.validation.endTimeAfterStart') });
    }
  }));
});

interface LeaveFormValues {
  internship_placement_id: number | null;
  leave_type: LeaveType | undefined;
  start_date: string;
  end_date: string;
  start_time: string;
  end_time: string;
  target_work_date: string;
  exchange_holiday_date: string;
  reason: string;
  attachments: File[];
}

const l = props.leave;

const { handleSubmit, setFieldValue, values } = useForm<LeaveFormValues>({
  validationSchema: schema,
  initialValues: {
    internship_placement_id: null,
    leave_type: l?.leave_type,
    start_date: l?.start_date ?? '',
    end_date: l?.end_date ?? '',
    start_time: formatClock(l?.start_time, ''),
    end_time: formatClock(l?.end_time, ''),
    target_work_date: l?.target_work_date ?? '',
    exchange_holiday_date: l?.exchange_holiday_date ?? '',
    reason: l?.reason ?? '',
    attachments: [],
  },
});

const isSingleDay = computed(() => !!values.leave_type && SINGLE_DAY_LEAVE_TYPES.includes(values.leave_type));
const isCompensation = computed(() => values.leave_type === 'Compensation');
const showStartTime = computed(() => !!values.leave_type && START_TIME_REQUIRED_LEAVE_TYPES.includes(values.leave_type));
const showEndTime = computed(() => !!values.leave_type && END_TIME_REQUIRED_LEAVE_TYPES.includes(values.leave_type));
const startTimeLabel = computed(() => t(values.leave_type === 'LateArrival' ? 'studentServices.leaves.form.startTimeArrival' : 'studentServices.leaves.form.startTime'));
const endTimeLabel = computed(() => t(values.leave_type === 'EarlyLeave' ? 'studentServices.leaves.form.endTimeDeparture' : 'studentServices.leaves.form.endTime'));

watch(
  placementOptions,
  (options) => {
    if (needsChildPicker && options.length === 1 && !values.internship_placement_id) {
      setFieldValue('internship_placement_id', options[0].placementId);
    }
  },
  { immediate: true },
);

watch(
  [() => values.leave_type, () => values.start_date],
  () => {
    if (isSingleDay.value && values.start_date && values.end_date !== values.start_date) {
      setFieldValue('end_date', values.start_date);
    }
  },
);

/** Ganti Hari Kerja tidak punya rentang tanggal sendiri; backend memakai tanggal hari libur yang ditukar. */
watch(
  [isCompensation, () => values.exchange_holiday_date],
  () => {
    if (isCompensation.value && values.exchange_holiday_date) {
      setFieldValue('start_date', values.exchange_holiday_date);
      setFieldValue('end_date', values.exchange_holiday_date);
    }
  },
);

const formatSize = (size: number | null) => (size ? `${Math.ceil(size / 1024)} KB` : '');

const onSubmit = handleSubmit((formValues) => {
  if (!formValues.leave_type) return;

  const payload: LeavePayload = {
    leave_type: formValues.leave_type,
    start_date: formValues.start_date,
    end_date: formValues.end_date,
    reason: formValues.reason.trim(),
    start_time: showStartTime.value ? formValues.start_time || null : null,
    end_time: showEndTime.value ? formValues.end_time || null : null,
  };
  if (isCompensation.value) {
    payload.target_work_date = formValues.target_work_date || null;
    payload.exchange_holiday_date = formValues.exchange_holiday_date || null;
  }
  if (formValues.attachments.length > 0) payload.attachments = formValues.attachments;
  if (needsChildPicker && formValues.internship_placement_id) payload.internship_placement_id = formValues.internship_placement_id;

  if (isEdit.value) {
    emit('update', payload);
  } else {
    emit('create', payload);
  }
});
</script>

<template>
  <form class="space-y-6" @submit.prevent="onSubmit">
    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <h3 class="text-lg font-bold text-navy-internity">{{ t('studentServices.leaves.form.detailsTitle') }}</h3>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-if="needsChildPicker && authStore.hasPermission('placements:read')" name="internship_placement_id">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('studentServices.leaves.form.student') }}</FormLabel>
            <Select
              :model-value="values.internship_placement_id ? String(values.internship_placement_id) : undefined"
              @update:model-value="(val) => setFieldValue('internship_placement_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue :placeholder="t('studentServices.leaves.form.studentPlaceholder')" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="option in placementOptions" :key="option.placementId" :value="String(option.placementId)">
                  {{ option.studentName }} · {{ option.companyName }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="leave_type">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('studentServices.leaves.form.leaveType') }}</FormLabel>
            <Select
              :model-value="values.leave_type"
              @update:model-value="(val) => setFieldValue('leave_type', String(val) as LeaveType)"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue :placeholder="t('studentServices.leaves.form.leaveTypePlaceholder')" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="type in LEAVE_TYPE_OPTIONS" :key="type" :value="type">{{ typeLabel(type) }}</SelectItem>
              </SelectContent>
            </Select>
            <FormDescription v-if="isCompensation">{{ t('studentServices.leaves.form.compensationHint') }}</FormDescription>
            <FormDescription v-else-if="isSingleDay">{{ t('studentServices.leaves.form.singleDayHint') }}</FormDescription>
            <FormMessage />
          </FormItem>
        </FormField>

        <template v-if="isCompensation">
          <FormField v-slot="{ componentField }" name="exchange_holiday_date">
            <FormItem>
              <FormLabel>{{ t('studentServices.leaves.form.exchangeHolidayDate') }}</FormLabel>
              <FormControl>
                <DateInput v-bind="componentField" class="w-full" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ componentField }" name="target_work_date">
            <FormItem>
              <FormLabel>{{ t('studentServices.leaves.form.targetWorkDate') }}</FormLabel>
              <FormControl>
                <DateInput v-bind="componentField" class="w-full" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>
        </template>

        <template v-else>
          <FormField v-slot="{ componentField }" name="start_date">
            <FormItem>
              <FormLabel>{{ t('studentServices.leaves.form.startDate') }}</FormLabel>
              <FormControl>
                <DateInput v-bind="componentField" class="w-full" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ componentField }" name="end_date">
            <FormItem>
              <FormLabel>{{ t('studentServices.leaves.form.endDate') }}</FormLabel>
              <FormControl>
                <DateInput v-bind="componentField" :min="values.start_date || undefined" :disabled="isSingleDay" class="w-full" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>
        </template>

        <FormField v-if="showStartTime" v-slot="{ componentField }" name="start_time">
          <FormItem>
            <FormLabel>{{ startTimeLabel }}</FormLabel>
            <FormControl>
              <Input v-bind="componentField" type="time" class="w-full" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-if="showEndTime" v-slot="{ componentField }" name="end_time">
          <FormItem>
            <FormLabel>{{ endTimeLabel }}</FormLabel>
            <FormControl>
              <Input v-bind="componentField" type="time" class="w-full" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <FormField v-slot="{ componentField }" name="reason">
        <FormItem>
          <FormLabel>{{ t('studentServices.leaves.form.reason') }}</FormLabel>
          <FormControl>
            <Textarea v-bind="componentField" rows="4" :placeholder="t('studentServices.leaves.form.reasonPlaceholder')" />
          </FormControl>
          <FormDescription>{{ t('studentServices.leaves.form.reasonCount', { count: values.reason?.length ?? 0 }) }}</FormDescription>
          <FormMessage />
        </FormItem>
      </FormField>
    </div>

    <div class="bg-white rounded-md border shadow-sm p-6 space-y-4">
      <h3 class="text-lg font-bold text-navy-internity">{{ t('studentServices.leaves.form.attachmentTitle') }}</h3>

      <div v-if="leave && leave.attachments.length" class="rounded-md border border-slate-200 bg-slate-50 p-3 space-y-2">
        <p class="text-xs font-semibold text-slate-600">{{ t('studentServices.leaves.form.currentAttachments') }}</p>
        <ul class="space-y-1">
          <li v-for="file in leave.attachments" :key="file.id" class="flex items-center gap-2 text-sm">
            <Paperclip class="w-4 h-4 text-slate-400" />
            <a :href="file.file_path" target="_blank" rel="noopener noreferrer" class="text-teal-internity hover:underline">
              {{ file.file_name || t('studentServices.leaves.form.currentAttachment') }}
            </a>
            <span class="text-xs text-slate-400">{{ formatSize(file.file_size) }}</span>
          </li>
        </ul>
        <p class="text-xs text-amber-700">{{ t('studentServices.leaves.form.replaceNotice') }}</p>
      </div>

      <FormField name="attachments">
        <FormItem>
          <FileAttachmentPicker
            :model-value="values.attachments"
            :hint="t('studentServices.leaves.form.attachmentHint')"
            :max-files="LEAVE_MAX_ATTACHMENTS"
            @update:model-value="(files) => setFieldValue('attachments', files)"
          />
          <FormMessage />
        </FormItem>
      </FormField>
    </div>

    <div class="pt-2 flex justify-end gap-3">
      <Button type="button" variant="outline" @click="router.push({ name: 'student.leaves' })">
        <X class="w-4 h-4" />
        {{ t('common.actions.cancel') }}
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
        <Save v-else class="w-4 h-4" />
        {{ isEdit ? t('studentServices.leaves.form.submitEdit') : t('studentServices.leaves.form.submitCreate') }}
      </Button>
    </div>
  </form>
</template>
