<script setup lang="ts">
import InfoNote from '@/components/shared/InfoNote.vue';
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import ImageAttachmentPicker from '@/components/shared/ImageAttachmentPicker.vue';
import { useCoachingMonitoringFilterOptionsQuery } from '@/hooks/School/CoachingMonitoring/coachingMonitoring.queries';
import { usePlacementsQuery } from '@/hooks/School/Placements/placement.queries';
import { useAuthStore } from '@/lib/stores/auth';
import { getPlacementLocation } from '@/lib/display';
import { formatFileSize } from '@/lib/file';
import { Loader2, Save, X } from '@lucide/vue';
import FileAttachmentLink from '@/components/shared/FileAttachmentLink.vue';
import type { PlacementFilters } from '@/types/School/Placements/placement';
import {
  COACHING_MONITORING_ATTACHMENT_TYPES,
  COACHING_MONITORING_CATEGORIES,
  COACHING_MONITORING_MAX_ATTACHMENTS,
  COACHING_MONITORING_MAX_ATTACHMENT_SIZE,
  type CoachingMonitoring,
  type CoachingMonitoringCategory,
  type CoachingMonitoringPayload,
  type CoachingMonitoringUpdatePayload,
} from '@/types/School/CoachingMonitoring/coachingMonitoring';

const props = defineProps<{
  record?: CoachingMonitoring | null;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'create', payload: CoachingMonitoringPayload): void;
  (e: 'update', payload: CoachingMonitoringUpdatePayload): void;
}>();

const { t, te } = useI18n();
const router = useRouter();
const isEdit = computed(() => !!props.record);

const categoryLabel = (value: string, fallback?: string) =>
  te(`schoolFeedback.coachingMonitoring.category.${value}`) ? t(`schoolFeedback.coachingMonitoring.category.${value}`) : (fallback ?? value);

const schema = computed(() => z.object({
  internship_placement_id: z.number().optional(),
  category: z.enum(COACHING_MONITORING_CATEGORIES, {
    error: (issue) => (issue.input === undefined
      ? t('schoolFeedback.coachingMonitoring.validation.categoryRequired')
      : t('schoolFeedback.coachingMonitoring.validation.categoryInvalid')),
  }),
  content: z.string({ error: t('schoolFeedback.coachingMonitoring.validation.contentRequired') }).trim().min(1, t('schoolFeedback.coachingMonitoring.validation.contentRequired')),
  follow_up: z.string(),
  attachments: z.array(z.instanceof(File))
    .max(COACHING_MONITORING_MAX_ATTACHMENTS, t('schoolFeedback.coachingMonitoring.validation.tooMany', { max: COACHING_MONITORING_MAX_ATTACHMENTS }))
    .superRefine((files, ctx) => {
      for (const file of files) {
        if (!COACHING_MONITORING_ATTACHMENT_TYPES.includes(file.type)) {
          ctx.addIssue({ code: 'custom', message: t('schoolFeedback.coachingMonitoring.validation.notImage', { name: file.name }) });
        } else if (file.size > COACHING_MONITORING_MAX_ATTACHMENT_SIZE) {
          ctx.addIssue({ code: 'custom', message: t('schoolFeedback.coachingMonitoring.validation.tooLarge', { name: file.name }) });
        }
      }
    }),
}).refine((data) => isEdit.value || data.internship_placement_id !== undefined, {
  path: ['internship_placement_id'],
  message: t('schoolFeedback.common.placementRequired'),
}));

interface CoachingMonitoringFormValues {
  internship_placement_id?: number;
  category?: CoachingMonitoringCategory;
  content: string;
  follow_up: string;
  attachments: File[];
}

const { handleSubmit, values } = useZodForm<CoachingMonitoringFormValues>({
  schema,
  initialValues: {
    category: props.record?.category,
    content: props.record?.content ?? '',
    follow_up: props.record?.follow_up ?? '',
    attachments: [],
  },
});

const authStore = useAuthStore();
const { data: formOptions, isLoading: isLoadingOptions } = authStore.hasPermission('coaching-monitoring:read')
  ? useCoachingMonitoringFilterOptionsQuery()
  : { data: ref(undefined), isLoading: ref(false) };

const placementSearch = ref('');
const placementFilters = computed<PlacementFilters>(() => ({ per_page: 20, status: 'Active', search: placementSearch.value || undefined }));
const { data: placementsData, isFetching: isFetchingPlacements } = authStore.hasPermission('placements:read')
  ? usePlacementsQuery(placementFilters)
  : { data: ref(undefined), isFetching: ref(false) };
const placementOptions = computed(() => (placementsData.value?.data?.data ?? []).map((pl) => ({
  value: pl.id,
  label: `${pl.student?.full_name || '-'} - ${getPlacementLocation(pl).title}`
})));
const placementLabel = computed(() => `${props.record?.student_name || '-'} - ${props.record?.company_name || '-'}`);

const onSubmit = handleSubmit((formValues) => {
  const attachments = formValues.attachments.length > 0 ? formValues.attachments : undefined;

  if (isEdit.value) {
    emit('update', { category: formValues.category, content: formValues.content, follow_up: formValues.follow_up, attachments });
    return;
  }
  emit('create', {
    internship_placement_id: formValues.internship_placement_id as number,
    category: formValues.category as CoachingMonitoringCategory,
    content: formValues.content,
    follow_up: formValues.follow_up,
    attachments,
  });
});
</script>

<template>
  <form @submit.prevent="onSubmit" class="space-y-6">
    <div class="bg-white rounded-md border shadow-sm p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
      <div v-if="isEdit" class="md:col-span-2 space-y-2">
        <Label>{{ t('schoolFeedback.common.placementLabel') }}</Label>
        <Input :model-value="placementLabel" disabled />
      </div>

      <div v-else class="md:col-span-2 space-y-2">
        <Label>{{ t('schoolFeedback.common.placementLabel') }}</Label>
        <AsyncSelect
          v-model:search="placementSearch"
          :model-value="values.internship_placement_id ?? null"
          :options="placementOptions"
          :loading="isFetchingPlacements"
          :placeholder="t('schoolFeedback.common.placementPlaceholder')"
          @update:model-value="(val) => (values.internship_placement_id = val === null ? undefined : Number(val))"
        />
      </div>

      <div class="md:col-span-2 space-y-2">
        <Label>{{ t('schoolFeedback.coachingMonitoring.form.category') }}</Label>
        <Select
          :model-value="values.category ? String(values.category) : undefined"
          @update:model-value="(val) => (values.category = String(val) as CoachingMonitoringCategory)"
        >
          <SelectTrigger><SelectValue :placeholder="t('schoolFeedback.coachingMonitoring.form.categoryPlaceholder')" /></SelectTrigger>
          <SelectContent>
            <SelectItem v-for="cat in formOptions?.data?.categories || []" :key="cat.value" :value="cat.value">
              {{ categoryLabel(cat.value, cat.label) }}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div class="md:col-span-2 space-y-2">
        <Label>{{ t('schoolFeedback.coachingMonitoring.form.content') }}</Label>
        <Textarea
          :model-value="values.content"
          rows="5"
          :placeholder="t('schoolFeedback.coachingMonitoring.form.contentPlaceholder')"
          @update:model-value="(val) => (values.content = String(val ?? ''))"
        />
      </div>

      <div class="md:col-span-2 space-y-2">
        <Label>{{ t('schoolFeedback.coachingMonitoring.form.followUp') }}</Label>
        <Textarea
          :model-value="values.follow_up"
          rows="4"
          :placeholder="t('schoolFeedback.coachingMonitoring.form.followUpPlaceholder')"
          @update:model-value="(val) => (values.follow_up = String(val ?? ''))"
        />
      </div>
    </div>

    <div class="bg-white rounded-md border shadow-sm p-6 space-y-4">
      <h3 class="text-lg font-bold text-navy-internity">{{ t('schoolFeedback.coachingMonitoring.form.photoSection') }}</h3>

      <div v-if="record && record.attachments.length" class="rounded-md border border-slate-200 bg-slate-50 p-3 space-y-2">
        <p class="text-xs font-semibold text-slate-600">{{ t('schoolFeedback.coachingMonitoring.form.currentAttachments') }}</p>
        <ul class="space-y-1">
          <li v-for="file in record.attachments" :key="file.id" class="flex items-center gap-2 text-sm">
            <FileAttachmentLink :file="file" :gallery="record.attachments" :label="file.file_name || t('schoolFeedback.coachingMonitoring.form.attachmentFallback')" />
            <span class="text-xs text-slate-400">{{ formatFileSize(file.file_size) }}</span>
          </li>
        </ul>
        <InfoNote variant="warning">{{ t('schoolFeedback.coachingMonitoring.form.replaceNote') }}</InfoNote>
      </div>

      <div class="space-y-2">
        <ImageAttachmentPicker
          :model-value="values.attachments"
          :hint="t('schoolFeedback.coachingMonitoring.form.photoHint', { max: COACHING_MONITORING_MAX_ATTACHMENTS })"
          @update:model-value="(files) => (values.attachments = files)"
        />
      </div>
    </div>

    <div class="pt-2 flex justify-end gap-3">
      <Button type="button" variant="outline" @click="router.push({ name: 'school.coaching-monitoring' })">
        <X class="w-4 h-4" />
        {{ t('schoolFeedback.common.cancel') }}
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending || isLoadingOptions">
        <Loader2 v-if="isPending || isLoadingOptions" class="w-4 h-4 mr-2 animate-spin" />
        <Save v-else class="w-4 h-4" />
        {{ isEdit ? t('schoolFeedback.coachingMonitoring.edit.submit') : t('schoolFeedback.coachingMonitoring.create.submit') }}
      </Button>
    </div>
  </form>
</template>
