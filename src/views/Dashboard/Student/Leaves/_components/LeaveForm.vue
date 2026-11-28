<script setup lang="ts">
import InfoNote from '@/components/shared/InfoNote.vue';
import { computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { formatClock } from '@/lib/date';
import { formatFileSize } from '@/lib/file';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DateInput } from '@/components/ui/date-input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Save, X } from '@lucide/vue';
import FileAttachmentPicker from '@/components/shared/FileAttachmentPicker.vue';
import FileAttachmentLink from '@/components/shared/FileAttachmentLink.vue';
import { useAuthStore } from '@/lib/stores/auth';
import { useOwnPlacementOptionsQuery } from '@/hooks/Student/Placements/ownPlacement.queries';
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
const isStudent = authStore.hasRoleType('Student');
const canPickPlacement = !props.leave && authStore.hasPermission('placements:read');
const { options: placementOptions } = canPickPlacement ? useOwnPlacementOptionsQuery() : { options: computed(() => []) };
const needsChildPicker = computed(() => canPickPlacement && (!isStudent || placementOptions.value.length > 1));

const typeLabel = (type: LeaveType) => {
  const key = `studentServices.leaves.type.${type}`;
  return te(key) ? t(key) : type;
};

const schema = computed(() => {
  const timeField = z.string().regex(/^(\d{2}:\d{2})?$/, t('studentServices.leaves.form.validation.timeInvalid'));

  return z.object({
    internship_placement_id: z.number().int().nullable().optional(),
    leave_type: z.enum(LEAVE_TYPE_OPTIONS as [LeaveType, ...LeaveType[]], {
      error: t('studentServices.leaves.form.validation.leaveTypeRequired'),
    }),
    start_date: z.string(),
    end_date: z.string(),
    start_time: timeField,
    end_time: timeField,
    target_work_date: z.string().optional(),
    exchange_holiday_date: z.string().optional(),
    reason: z.string({ error: t('studentServices.leaves.form.validation.reasonRequired') }).trim().min(1, t('studentServices.leaves.form.validation.reasonRequired')).max(2000, t('studentServices.leaves.form.validation.reasonMax')),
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
    const v = 'studentServices.leaves.form.validation';
    if (needsChildPicker.value && !data.internship_placement_id) {
      ctx.addIssue({ code: 'custom', path: ['internship_placement_id'], message: t(isStudent ? `${v}.placementRequired` : `${v}.studentRequired`) });
    }
    if (data.leave_type === 'Compensation') {
      if (!data.target_work_date) ctx.addIssue({ code: 'custom', path: ['target_work_date'], message: t(`${v}.targetWorkDateRequired`) });
      if (!data.exchange_holiday_date) ctx.addIssue({ code: 'custom', path: ['exchange_holiday_date'], message: t(`${v}.exchangeHolidayDateRequired`) });
      else if (data.exchange_holiday_date === data.target_work_date) ctx.addIssue({ code: 'custom', path: ['exchange_holiday_date'], message: t(`${v}.exchangeHolidayDateDifferent`) });
    } else {
      if (!data.start_date) ctx.addIssue({ code: 'custom', path: ['start_date'], message: t(`${v}.startDateRequired`) });
      if (!data.end_date) ctx.addIssue({ code: 'custom', path: ['end_date'], message: t(`${v}.endDateRequired`) });
    }
    if (data.start_date && data.end_date && data.end_date < data.start_date) {
      ctx.addIssue({ code: 'custom', path: ['end_date'], message: t(`${v}.endDateBeforeStart`) });
    }
    if (data.leave_type && START_TIME_REQUIRED_LEAVE_TYPES.includes(data.leave_type) && !data.start_time) {
      ctx.addIssue({ code: 'custom', path: ['start_time'], message: t(`${v}.startTimeRequired`) });
    }
    if (data.leave_type && END_TIME_REQUIRED_LEAVE_TYPES.includes(data.leave_type) && !data.end_time) {
      ctx.addIssue({ code: 'custom', path: ['end_time'], message: t(`${v}.endTimeRequired`) });
    }
  });
});

interface LeaveFormValues {
  internship_placement_id?: number | null;
  leave_type: LeaveType | undefined;
  start_date: string;
  end_date: string;
  start_time: string;
  end_time: string;
  target_work_date?: string;
  exchange_holiday_date?: string;
  reason: string;
  attachments: File[];
}

const l = props.leave;

const { handleSubmit, values } = useZodForm<LeaveFormValues>({
  schema,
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
    if (needsChildPicker.value && options.length === 1 && !values.internship_placement_id) {
      values.internship_placement_id = options[0].placementId;
    }
  },
  { immediate: true },
);

watch(
  [() => values.leave_type, () => values.start_date],
  () => {
    if (isSingleDay.value && values.start_date && values.end_date !== values.start_date) {
      values.end_date = values.start_date;
    }
  },
);

watch(
  [isCompensation, () => values.exchange_holiday_date],
  () => {
    if (isCompensation.value && values.exchange_holiday_date) {
      values.start_date = values.exchange_holiday_date;
      values.end_date = values.exchange_holiday_date;
    }
  },
);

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
  } else if (isEdit.value) {
    payload.target_work_date = null;
    payload.exchange_holiday_date = null;
  }
  if (formValues.attachments.length > 0) payload.attachments = formValues.attachments;
  if (needsChildPicker.value && formValues.internship_placement_id) payload.internship_placement_id = formValues.internship_placement_id;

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
        <div v-if="needsChildPicker" class="space-y-2 md:col-span-2">
          <Label>{{ t(isStudent ? 'studentServices.leaves.form.placement' : 'studentServices.leaves.form.student') }}</Label>
          <Select
            :model-value="values.internship_placement_id ? String(values.internship_placement_id) : undefined"
            @update:model-value="(val) => { values.internship_placement_id = Number(val); }"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t(isStudent ? 'studentServices.leaves.form.placementPlaceholder' : 'studentServices.leaves.form.studentPlaceholder')" /></SelectTrigger>
            <SelectContent>
              <SelectItem v-for="option in placementOptions" :key="option.placementId" :value="String(option.placementId)">
                {{ isStudent ? option.companyName : `${option.studentName} · ${option.companyName}` }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="space-y-2 md:col-span-2">
          <Label>{{ t('studentServices.leaves.form.leaveType') }}</Label>
          <Select
            :model-value="values.leave_type"
            @update:model-value="(val) => { values.leave_type = String(val) as LeaveType; }"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('studentServices.leaves.form.leaveTypePlaceholder')" /></SelectTrigger>
            <SelectContent>
              <SelectItem v-for="type in LEAVE_TYPE_OPTIONS" :key="type" :value="type">{{ typeLabel(type) }}</SelectItem>
            </SelectContent>
          </Select>
          <p v-if="isCompensation" class="text-sm text-muted-foreground">{{ t('studentServices.leaves.form.compensationHint') }}</p>
          <p v-else-if="isSingleDay" class="text-sm text-muted-foreground">{{ t('studentServices.leaves.form.singleDayHint') }}</p>
        </div>

        <template v-if="isCompensation">
          <div class="space-y-2">
            <Label>{{ t('studentServices.leaves.form.exchangeHolidayDate') }}</Label>
            <DateInput v-model="values.exchange_holiday_date" class="w-full" />
          </div>

          <div class="space-y-2">
            <Label>{{ t('studentServices.leaves.form.targetWorkDate') }}</Label>
            <DateInput v-model="values.target_work_date" class="w-full" />
          </div>
        </template>

        <template v-else>
          <div class="space-y-2">
            <Label>{{ t('studentServices.leaves.form.startDate') }}</Label>
            <DateInput v-model="values.start_date" class="w-full" />
          </div>

          <div class="space-y-2">
            <Label>{{ t('studentServices.leaves.form.endDate') }}</Label>
            <DateInput v-model="values.end_date" :min="values.start_date || undefined" :disabled="isSingleDay" class="w-full" />
          </div>
        </template>

        <div v-if="showStartTime" class="space-y-2">
          <Label>{{ startTimeLabel }}</Label>
          <Input v-model="values.start_time" type="time" class="w-full" />
        </div>

        <div v-if="showEndTime" class="space-y-2">
          <Label>{{ endTimeLabel }}</Label>
          <Input v-model="values.end_time" type="time" class="w-full" />
        </div>
      </div>

      <div class="space-y-2">
        <Label>{{ t('studentServices.leaves.form.reason') }}</Label>
        <Textarea v-model="values.reason" rows="4" :placeholder="t('studentServices.leaves.form.reasonPlaceholder')" />
        <p class="text-sm text-muted-foreground">{{ t('studentServices.leaves.form.reasonCount', { count: values.reason?.length ?? 0 }) }}</p>
      </div>
    </div>

    <div class="bg-white rounded-md border shadow-sm p-6 space-y-4">
      <h3 class="text-lg font-bold text-navy-internity">{{ t('studentServices.leaves.form.attachmentTitle') }}</h3>

      <div v-if="leave && leave.attachments.length" class="rounded-md border border-slate-200 bg-slate-50 p-3 space-y-2">
        <p class="text-xs font-semibold text-slate-600">{{ t('studentServices.leaves.form.currentAttachments') }}</p>
        <ul class="space-y-1">
          <li v-for="file in leave.attachments" :key="file.id" class="flex items-center gap-2 text-sm">
            <FileAttachmentLink :file="file" :gallery="leave.attachments" :label="file.file_name || t('studentServices.leaves.form.currentAttachment')" />
            <span class="text-xs text-slate-400">{{ formatFileSize(file.file_size) }}</span>
          </li>
        </ul>
        <InfoNote variant="warning">{{ t('studentServices.leaves.form.replaceNotice') }}</InfoNote>
      </div>

      <FileAttachmentPicker
        :model-value="values.attachments"
        :hint="t('studentServices.leaves.form.attachmentHint')"
        :max-files="LEAVE_MAX_ATTACHMENTS"
        @update:model-value="(files) => { values.attachments = files; }"
      />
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
