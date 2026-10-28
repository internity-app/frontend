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
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useOwnActivePlacementsQuery } from '@/hooks/Dashboard/ownPlacement.queries';
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import ImageAttachmentPicker from '@/components/ui/ImageAttachmentPicker.vue';
import { useAuthStore } from '@/stores/auth';
import { Loader2, Save, X, Paperclip } from 'lucide-vue-next';
import {
  DAILY_REPORT_ATTACHMENT_TYPES,
  DAILY_REPORT_MAX_ATTACHMENT_SIZE,
} from '@/types/Student/DailyReports/dailyReport';
import type { DailyReport, DailyReportPayload, UpdateDailyReportPayload } from '@/types/Student/DailyReports/dailyReport';
import { getDailyReportStatusVariant } from '@/views/Dashboard/School/Reports/DailyReports/_components/dailyReportHelpers';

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

const toLocalDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const todayString = toLocalDate(new Date());

const schema = computed(() => {
  const timeField = z.string().regex(/^(\d{2}:\d{2})?$/, t('studentJournal.dailyReports.form.validation.timeInvalid'));

  return toTypedSchema(z.object({
    internship_placement_id: z.number().optional(),
    report_date: z
      .string({ required_error: t('studentJournal.dailyReports.form.validation.dateRequired') })
      .min(1, t('studentJournal.dailyReports.form.validation.dateRequired'))
      .refine((value) => value <= todayString, t('studentJournal.dailyReports.form.validation.dateFuture')),
    start_time: timeField,
    end_time: timeField,
    work_description: z
      .string({ required_error: t('studentJournal.dailyReports.form.validation.descriptionRequired') })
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
  }));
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

const { handleSubmit, setFieldValue, values } = useForm<DailyReportFormValues>({
  validationSchema: schema,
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
      setFieldValue('internship_placement_id', options[0].placementId);
    }
  },
  { immediate: true },
);

const onSubmit = handleSubmit((formValues) => {
  const payload: UpdateDailyReportPayload = {
    report_date: formValues.report_date,
    start_time: formValues.start_time || null,
    end_time: formValues.end_time || null,
    work_description: formValues.work_description.trim(),
    tools: formValues.tools.trim() || null,
    skills: formValues.skills.trim() || null,
    obstacles: formValues.obstacles.trim() || null,
    solutions: formValues.solutions.trim() || null,
  };
  /** Pada edit, lampiran hanya dikirim bila ada gambar baru karena backend menggantikan seluruh lampiran lama. */
  if (formValues.attachments.length > 0) payload.attachments = formValues.attachments;

  if (isEdit.value) {
    emit('update', payload);
    return;
  }

  if (!payload.report_date || !payload.work_description) return;
  emit('create', {
    ...payload,
    report_date: payload.report_date,
    work_description: payload.work_description,
    internship_placement_id: showPlacementPicker.value ? formValues.internship_placement_id : undefined,
  });
});

const formatSize = (size: number | null) => (size ? `${Math.ceil(size / 1024)} KB` : '');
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

      <FormField v-if="showPlacementPicker" name="internship_placement_id">
        <FormItem>
          <FormLabel>{{ t('studentJournal.dailyReports.form.placement') }}</FormLabel>
          <Select
            :model-value="values.internship_placement_id ? String(values.internship_placement_id) : undefined"
            @update:model-value="(val) => setFieldValue('internship_placement_id', Number(val))"
          >
            <FormControl>
              <SelectTrigger class="w-full"><SelectValue :placeholder="t('studentJournal.dailyReports.form.placementPlaceholder')" /></SelectTrigger>
            </FormControl>
            <SelectContent>
              <SelectItem v-for="option in placementOptions" :key="option.placementId" :value="String(option.placementId)">{{ option.label }}</SelectItem>
            </SelectContent>
          </Select>
          <FormDescription>{{ t('studentJournal.dailyReports.form.placementHint') }}</FormDescription>
          <FormMessage />
        </FormItem>
      </FormField>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <FormField v-slot="{ componentField }" name="report_date">
          <FormItem>
            <FormLabel>{{ t('studentJournal.dailyReports.form.date') }}</FormLabel>
            <FormControl>
              <DateInput v-bind="componentField" :max="todayString" class="w-full" />
            </FormControl>
            <FormDescription>{{ t('studentJournal.dailyReports.form.datePerDay') }}</FormDescription>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="start_time">
          <FormItem>
            <FormLabel>{{ t('studentJournal.dailyReports.form.startTime') }}</FormLabel>
            <FormControl>
              <Input v-bind="componentField" type="time" class="w-full" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="end_time">
          <FormItem>
            <FormLabel>{{ t('studentJournal.dailyReports.form.endTime') }}</FormLabel>
            <FormControl>
              <Input v-bind="componentField" type="time" class="w-full" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <h3 class="text-lg font-bold text-navy-internity">{{ t('studentJournal.dailyReports.form.activitySection') }}</h3>

      <FormField v-slot="{ componentField }" name="work_description">
        <FormItem>
          <FormLabel>{{ t('studentJournal.dailyReports.form.workDescription') }}</FormLabel>
          <FormControl>
            <Textarea v-bind="componentField" rows="6" :placeholder="t('studentJournal.dailyReports.form.workDescriptionPlaceholder')" />
          </FormControl>
          <FormDescription>{{ t('studentJournal.dailyReports.form.characters', { count: values.work_description?.length ?? 0, max: 5000 }) }}</FormDescription>
          <FormMessage />
        </FormItem>
      </FormField>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="tools">
          <FormItem>
            <FormLabel>{{ t('studentJournal.dailyReports.form.tools') }}</FormLabel>
            <FormControl>
              <Textarea v-bind="componentField" rows="3" :placeholder="t('studentJournal.dailyReports.form.toolsPlaceholder')" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="skills">
          <FormItem>
            <FormLabel>{{ t('studentJournal.dailyReports.form.skills') }}</FormLabel>
            <FormControl>
              <Textarea v-bind="componentField" rows="3" :placeholder="t('studentJournal.dailyReports.form.skillsPlaceholder')" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="obstacles">
          <FormItem>
            <FormLabel>{{ t('studentJournal.dailyReports.form.obstacles') }}</FormLabel>
            <FormControl>
              <Textarea v-bind="componentField" rows="3" :placeholder="t('studentJournal.dailyReports.form.obstaclesPlaceholder')" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="solutions">
          <FormItem>
            <FormLabel>{{ t('studentJournal.dailyReports.form.solutions') }}</FormLabel>
            <FormControl>
              <Textarea v-bind="componentField" rows="3" :placeholder="t('studentJournal.dailyReports.form.solutionsPlaceholder')" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <div class="bg-white rounded-md border shadow-sm p-6 space-y-4">
      <h3 class="text-lg font-bold text-navy-internity">{{ t('studentJournal.dailyReports.form.photoSection') }}</h3>

      <div v-if="report && report.attachments.length" class="rounded-md border border-slate-200 bg-slate-50 p-3 space-y-2">
        <p class="text-xs font-semibold text-slate-600">{{ t('studentJournal.dailyReports.form.currentAttachments') }}</p>
        <ul class="space-y-1">
          <li v-for="file in report.attachments" :key="file.id" class="flex items-center gap-2 text-sm">
            <Paperclip class="w-4 h-4 text-slate-400" />
            <a :href="file.file_path" target="_blank" rel="noopener noreferrer" class="text-teal-internity hover:underline">
              {{ file.file_name || t('studentJournal.dailyReports.form.attachmentFallback') }}
            </a>
            <span class="text-xs text-slate-400">{{ formatSize(file.file_size) }}</span>
          </li>
        </ul>
        <p class="text-xs text-amber-700">{{ t('studentJournal.dailyReports.form.replaceNote') }}</p>
      </div>

      <FormField name="attachments">
        <FormItem>
          <ImageAttachmentPicker
            :model-value="values.attachments"
            @update:model-value="(files) => setFieldValue('attachments', files)"
          />
          <FormMessage />
        </FormItem>
      </FormField>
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
