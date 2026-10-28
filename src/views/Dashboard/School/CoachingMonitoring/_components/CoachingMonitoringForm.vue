<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import ImageAttachmentPicker from '@/components/ui/ImageAttachmentPicker.vue';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useCoachingMonitoringFilterOptionsQuery } from '@/hooks/School/CoachingMonitoring/coachingMonitoring.queries';
import { usePlacementsQuery } from '@/hooks/School/Placements/placement.queries';
import { useAuthStore } from '@/stores/auth';
import { getPlacementLocation } from '@/lib/placement';
import { Loader2, Paperclip, Save, X } from 'lucide-vue-next';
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

const formatSize = (size: number) => (size >= 1024 * 1024 ? `${(size / (1024 * 1024)).toFixed(1)} MB` : `${Math.ceil(size / 1024)} KB`);

const schema = computed(() => toTypedSchema(z.object({
  internship_placement_id: z.number().optional(),
  category: z.enum(COACHING_MONITORING_CATEGORIES, {
    required_error: t('schoolFeedback.coachingMonitoring.validation.categoryRequired'),
    invalid_type_error: t('schoolFeedback.coachingMonitoring.validation.categoryInvalid'),
  }),
  content: z.string({ required_error: t('schoolFeedback.coachingMonitoring.validation.contentRequired') }).trim().min(1, t('schoolFeedback.coachingMonitoring.validation.contentRequired')),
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
})));

interface CoachingMonitoringFormValues {
  internship_placement_id?: number;
  category?: CoachingMonitoringCategory;
  content: string;
  follow_up: string;
  attachments: File[];
}

const { handleSubmit, setFieldValue, values } = useForm<CoachingMonitoringFormValues>({
  validationSchema: schema,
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
  /** Pada edit, foto hanya dikirim bila ada gambar baru karena backend menggantikan seluruh foto lama. */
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

      <FormField v-else v-slot="{ componentField }" name="internship_placement_id">
        <FormItem class="md:col-span-2">
          <FormLabel>{{ t('schoolFeedback.common.placementLabel') }}</FormLabel>
          <FormControl>
            <AsyncSelect
              v-model:search="placementSearch"
              :model-value="componentField.modelValue ?? null"
              :options="placementOptions"
              :loading="isFetchingPlacements"
              :placeholder="t('schoolFeedback.common.placementPlaceholder')"
              @update:model-value="(val) => setFieldValue('internship_placement_id', val === null ? undefined : Number(val))"
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField v-slot="{ componentField }" name="category">
        <FormItem class="md:col-span-2">
          <FormLabel>{{ t('schoolFeedback.coachingMonitoring.form.category') }}</FormLabel>
          <Select
            :model-value="componentField.modelValue ? String(componentField.modelValue) : undefined"
            @update:model-value="(val) => setFieldValue('category', String(val) as CoachingMonitoringCategory)"
          >
            <FormControl>
              <SelectTrigger><SelectValue :placeholder="t('schoolFeedback.coachingMonitoring.form.categoryPlaceholder')" /></SelectTrigger>
            </FormControl>
            <SelectContent>
              <SelectItem v-for="cat in formOptions?.data?.categories || []" :key="cat.value" :value="cat.value">
                {{ categoryLabel(cat.value, cat.label) }}
              </SelectItem>
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField v-slot="{ componentField }" name="content">
        <FormItem class="md:col-span-2">
          <FormLabel>{{ t('schoolFeedback.coachingMonitoring.form.content') }}</FormLabel>
          <FormControl>
            <Textarea
              v-bind="componentField"
              rows="5"
              :placeholder="t('schoolFeedback.coachingMonitoring.form.contentPlaceholder')"
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField v-slot="{ componentField }" name="follow_up">
        <FormItem class="md:col-span-2">
          <FormLabel>{{ t('schoolFeedback.coachingMonitoring.form.followUp') }}</FormLabel>
          <FormControl>
            <Textarea
              v-bind="componentField"
              rows="4"
              :placeholder="t('schoolFeedback.coachingMonitoring.form.followUpPlaceholder')"
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>
    </div>

    <div class="bg-white rounded-md border shadow-sm p-6 space-y-4">
      <h3 class="text-lg font-bold text-navy-internity">{{ t('schoolFeedback.coachingMonitoring.form.photoSection') }}</h3>

      <div v-if="record && record.attachments.length" class="rounded-md border border-slate-200 bg-slate-50 p-3 space-y-2">
        <p class="text-xs font-semibold text-slate-600">{{ t('schoolFeedback.coachingMonitoring.form.currentAttachments') }}</p>
        <ul class="space-y-1">
          <li v-for="file in record.attachments" :key="file.id" class="flex items-center gap-2 text-sm">
            <Paperclip class="w-4 h-4 text-slate-400" />
            <a :href="file.file_path" target="_blank" rel="noopener noreferrer" class="text-teal-internity hover:underline">
              {{ file.file_name || t('schoolFeedback.coachingMonitoring.form.attachmentFallback') }}
            </a>
            <span class="text-xs text-slate-400">{{ formatSize(file.file_size) }}</span>
          </li>
        </ul>
        <p class="text-xs text-amber-700">{{ t('schoolFeedback.coachingMonitoring.form.replaceNote') }}</p>
      </div>

      <FormField name="attachments">
        <FormItem>
          <ImageAttachmentPicker
            :model-value="values.attachments"
            :hint="t('schoolFeedback.coachingMonitoring.form.photoHint', { max: COACHING_MONITORING_MAX_ATTACHMENTS })"
            @update:model-value="(files) => setFieldValue('attachments', files)"
          />
          <FormMessage />
        </FormItem>
      </FormField>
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
