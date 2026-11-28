<script setup lang="ts">
import InfoNote from '@/components/shared/InfoNote.vue';
import { computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { formatClock, toLocalDate } from '@/lib/date';
import { formatFileSize } from '@/lib/file';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DateInput } from '@/components/ui/date-input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useOwnActivePlacementsQuery } from '@/hooks/Student/Placements/ownPlacement.queries';
import ImageAttachmentPicker from '@/components/shared/ImageAttachmentPicker.vue';
import { useAuthStore } from '@/lib/stores/auth';
import { Loader2, Save, X } from '@lucide/vue';
import FileAttachmentLink from '@/components/shared/FileAttachmentLink.vue';
import {
  DAILY_REPORT_ATTACHMENT_TYPES,
  DAILY_REPORT_MAX_ATTACHMENT_SIZE,
} from '@/types/Student/DailyReports/dailyReport';
import type { DailyReport, DailyReportPayload, UpdateDailyReportPayload } from '@/types/Student/DailyReports/dailyReport';
import { getDailyReportStatusVariant } from '@/lib/display';

const props = defineProps<{
  report?: DailyReport | null;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'create', payload: DailyReportPayload): void;
  (e: 'update', payload: UpdateDailyReportPayload): void;
}>();

const { t } = useI18n();
const router = useRouter();
const isEdit = computed(() => !!props.report);
const todayString = toLocalDate();

const schema = computed(() => {
  const timeField = z.string().regex(/^(\d{2}:\d{2})?$/, t('studentJournal.dailyReports.form.validation.timeInvalid'));

  return z.object({
    internship_placement_id: z.number().optional(),
    report_date: z
      .string({ error: t('studentJournal.dailyReports.form.validation.dateRequired') })
      .min(1, t('studentJournal.dailyReports.form.validation.dateRequired'))
      .refine((value) => value <= todayString, t('studentJournal.dailyReports.form.validation.dateFuture')),
    start_time: timeField,
    end_time: timeField,
    work_description: z
      .string({ error: t('studentJournal.dailyReports.form.validation.descriptionRequired') })
      .trim()
      .min(1, t('studentJournal.dailyReports.form.validation.descriptionRequired'))
      .max(5000, t('studentJournal.dailyReports.form.validation.descriptionMax')),
    tools: z.string().max(1000, t('studentJournal.dailyReports.form.validation.max1000')),
    skills: z.string().max(1000, t('studentJournal.dailyReports.form.validation.max1000')),
    obstacles: z.string().max(1000, t('studentJournal.dailyReports.form.validation.max1000')),
    solutions: z.string().max(1000, t('studentJournal.dailyReports.form.validation.max1000')),
    attachments: z.array(z.instanceof(File)).superRefine((files, ctx) => {
      for (const file of files) {
        if (!DAILY_REPORT_ATTACHMENT_TYPES.includes(file.type)) {
          ctx.addIssue({ code: 'custom', message: t('studentJournal.dailyReports.form.validation.notImage', { name: file.name }) });
        } else if (file.size > DAILY_REPORT_MAX_ATTACHMENT_SIZE) {
          ctx.addIssue({ code: 'custom', message: t('studentJournal.dailyReports.form.validation.tooLarge', { name: file.name }) });
        }
      }
    }),
  }).superRefine((data, ctx) => {
    if (data.start_time && data.end_time && data.end_time <= data.start_time) {
      ctx.addIssue({ code: 'custom', path: ['end_time'], message: t('studentJournal.dailyReports.form.validation.endAfterStart') });
    }
  });
});

interface DailyReportFormValues {
  internship_placement_id?: number;
  report_date: string;
  start_time: string;
  end_time: string;
  work_description: string;
  tools: string;
  skills: string;
  obstacles: string;
  solutions: string;
  attachments: File[];
}

const r = props.report;

const { handleSubmit, values } = useZodForm<DailyReportFormValues>({
  schema,
  initialValues: {
    report_date: r?.report_date ?? todayString,
    start_time: formatClock(r?.start_time, ''),
    end_time: formatClock(r?.end_time, ''),
    work_description: r?.work_description ?? '',
    tools: r?.tools ?? '',
    skills: r?.skills ?? '',
    obstacles: r?.obstacles ?? '',
    solutions: r?.solutions ?? '',
    attachments: [],
  },
});

const { options: placementOptions } = useAuthStore().hasPermission('placements:read') ? useOwnActivePlacementsQuery() : { options: computed(() => []) };
const showPlacementPicker = computed(() => !isEdit.value && placementOptions.value.length > 1);

watch(
  placementOptions,
  (options) => {
    if (options.length > 1 && values.internship_placement_id === undefined) {
      values.internship_placement_id = options[0].placementId;
    }
  },
  { immediate: true },
);

const onSubmit = handleSubmit((formValues) => {
  const payload: UpdateDailyReportPayload = {
    start_time: formValues.start_time || null,
    end_time: formValues.end_time || null,
    work_description: formValues.work_description.trim(),
    tools: formValues.tools.trim() || null,
    skills: formValues.skills.trim() || null,
    obstacles: formValues.obstacles.trim() || null,
    solutions: formValues.solutions.trim() || null,
  };
  if (formValues.attachments.length > 0) payload.attachments = formValues.attachments;

  if (isEdit.value) {
    if (formValues.report_date !== props.report?.report_date) payload.report_date = formValues.report_date;
    emit('update', payload);
    return;
  }

  if (!payload.work_description) return;
  emit('create', {
    ...payload,
    report_date: formValues.report_date,
    work_description: payload.work_description,
    internship_placement_id: showPlacementPicker.value ? formValues.internship_placement_id : undefined,
  });
});
</script>

<template>
  <form class="space-y-6" @submit.prevent="onSubmit">
    <div v-if="report && (report.report_status === 'Revision' || report.report_status === 'Rejected')" class="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 space-y-1">
      <p class="font-bold">
        {{ t('studentJournal.dailyReports.form.statusLabel') }}
        <Badge :variant="getDailyReportStatusVariant(report.report_status)">{{ t(`studentJournal.dailyReports.status.${report.report_status}`) }}</Badge>
      </p>
      <p v-if="report.feedback">{{ t('studentJournal.dailyReports.form.supervisorNote', { note: report.feedback }) }}</p>
      <p class="text-xs">{{ t('studentJournal.dailyReports.form.resubmitInfo') }}</p>
    </div>

    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <h3 class="text-lg font-bold text-navy-internity">{{ t('studentJournal.dailyReports.form.timeSection') }}</h3>

      <div v-if="showPlacementPicker" class="space-y-2">
        <Label>{{ t('studentJournal.dailyReports.form.placement') }}</Label>
        <Select
          :model-value="values.internship_placement_id ? String(values.internship_placement_id) : undefined"
          @update:model-value="(val) => { values.internship_placement_id = Number(val); }"
        >
          <SelectTrigger class="w-full"><SelectValue :placeholder="t('studentJournal.dailyReports.form.placementPlaceholder')" /></SelectTrigger>
          <SelectContent>
            <SelectItem v-for="option in placementOptions" :key="option.placementId" :value="String(option.placementId)">{{ option.label }}</SelectItem>
          </SelectContent>
        </Select>
        <p class="text-sm text-muted-foreground">{{ t('studentJournal.dailyReports.form.placementHint') }}</p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div class="space-y-2">
          <Label>{{ t('studentJournal.dailyReports.form.date') }}</Label>
          <DateInput v-model="values.report_date" :max="todayString" class="w-full" />
          <p class="text-sm text-muted-foreground">{{ t('studentJournal.dailyReports.form.datePerDay') }}</p>
        </div>

        <div class="space-y-2">
          <Label>{{ t('studentJournal.dailyReports.form.startTime') }}</Label>
          <Input v-model="values.start_time" type="time" class="w-full" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('studentJournal.dailyReports.form.endTime') }}</Label>
          <Input v-model="values.end_time" type="time" class="w-full" />
        </div>
      </div>
    </div>

    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <h3 class="text-lg font-bold text-navy-internity">{{ t('studentJournal.dailyReports.form.activitySection') }}</h3>

      <div class="space-y-2">
        <Label>{{ t('studentJournal.dailyReports.form.workDescription') }}</Label>
        <Textarea v-model="values.work_description" rows="6" :placeholder="t('studentJournal.dailyReports.form.workDescriptionPlaceholder')" />
        <p class="text-sm text-muted-foreground">{{ t('studentJournal.dailyReports.form.characters', { count: values.work_description?.length ?? 0, max: 5000 }) }}</p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="space-y-2">
          <Label>{{ t('studentJournal.dailyReports.form.tools') }}</Label>
          <Textarea v-model="values.tools" rows="3" :placeholder="t('studentJournal.dailyReports.form.toolsPlaceholder')" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('studentJournal.dailyReports.form.skills') }}</Label>
          <Textarea v-model="values.skills" rows="3" :placeholder="t('studentJournal.dailyReports.form.skillsPlaceholder')" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('studentJournal.dailyReports.form.obstacles') }}</Label>
          <Textarea v-model="values.obstacles" rows="3" :placeholder="t('studentJournal.dailyReports.form.obstaclesPlaceholder')" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('studentJournal.dailyReports.form.solutions') }}</Label>
          <Textarea v-model="values.solutions" rows="3" :placeholder="t('studentJournal.dailyReports.form.solutionsPlaceholder')" />
        </div>
      </div>
    </div>

    <div class="bg-white rounded-md border shadow-sm p-6 space-y-4">
      <h3 class="text-lg font-bold text-navy-internity">{{ t('studentJournal.dailyReports.form.photoSection') }}</h3>

      <div v-if="report && report.attachments.length" class="rounded-md border border-slate-200 bg-slate-50 p-3 space-y-2">
        <p class="text-xs font-semibold text-slate-600">{{ t('studentJournal.dailyReports.form.currentAttachments') }}</p>
        <ul class="space-y-1">
          <li v-for="file in report.attachments" :key="file.id" class="flex items-center gap-2 text-sm">
            <FileAttachmentLink :file="file" :gallery="report.attachments" :label="file.file_name || t('studentJournal.dailyReports.form.attachmentFallback')" />
            <span class="text-xs text-slate-400">{{ formatFileSize(file.file_size) }}</span>
          </li>
        </ul>
        <InfoNote variant="warning">{{ t('studentJournal.dailyReports.form.replaceNote') }}</InfoNote>
      </div>

      <ImageAttachmentPicker
        :model-value="values.attachments"
        @update:model-value="(files) => { values.attachments = files; }"
      />
    </div>

    <div class="pt-2 flex justify-end gap-3">
      <Button type="button" variant="outline" @click="router.push({ name: 'student.daily-reports' })">
        <X class="w-4 h-4" />
        {{ t('common.actions.cancel') }}
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
        <Save v-else class="w-4 h-4" />
        {{ isEdit ? t('studentJournal.dailyReports.form.saveChanges') : t('studentJournal.dailyReports.form.submit') }}
      </Button>
    </div>
  </form>
</template>
