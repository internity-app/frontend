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
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useAllocationsQuery } from '@/hooks/Company/Allocations/allocation.queries';
import { usePlacementsQuery } from '@/hooks/School/Placements/placement.queries';
import { Loader2, Save, X, Paperclip } from 'lucide-vue-next';
import {
  DOCUMENTATION_CATEGORY_OPTIONS,
  DOCUMENTATION_FILE_ACCEPT,
  DOCUMENTATION_FILE_EXTENSIONS,
  DOCUMENTATION_MAX_FILE_SIZE,
} from '@/types/Student/Documentations/documentation';
import type {
  Documentation,
  DocumentationCategory,
  DocumentationPayload,
  UpdateDocumentationPayload,
} from '@/types/Student/Documentations/documentation';
import type { AllocationFilters } from '@/types/Company/Allocations/allocation';
import type { PlacementFilters } from '@/types/School/Placements/placement';

const props = defineProps<{
  documentation?: Documentation | null;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'create', payload: DocumentationPayload): void;
  (e: 'update', payload: UpdateDocumentationPayload): void;
}>();

const { t, te } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const isEdit = computed(() => !!props.documentation);
const needsPlacement = computed(() => !isEdit.value && !authStore.hasRoleType('Student'));

const allocationFilters = ref<AllocationFilters>({ page: 1, per_page: 100 });
const placementFilters = ref<PlacementFilters>({ page: 1, per_page: 100 });
const useAllocations = computed(() => needsPlacement.value && authStore.isCompanyUser);
const usePlacements = computed(() => needsPlacement.value && !authStore.isCompanyUser && authStore.hasPermission('placements:read'));
const { data: allocationsData, isLoading: isLoadingAllocations } = useAllocationsQuery(allocationFilters, useAllocations);
const { data: placementsData, isLoading: isLoadingPlacements } = usePlacementsQuery(placementFilters, usePlacements);

interface PlacementChoice {
  id: number;
  label: string;
}
const placementChoices = computed<PlacementChoice[]>(() => {
  const source = authStore.isCompanyUser ? allocationsData.value?.data?.data : placementsData.value?.data?.data;
  return (source ?? []).map((pl) => ({
    id: pl.id,
    label: `${pl.student?.full_name || '-'} - ${pl.company?.name || pl.company_branch?.name || t('studentJournal.documentations.form.noCompany')}`,
  }));
});
const isLoadingChoices = computed(() => isLoadingAllocations.value || isLoadingPlacements.value);

const categoryLabel = (value: DocumentationCategory): string => {
  const key = `studentJournal.documentations.category.${value}`;
  return te(key) ? t(key) : value;
};

const schema = computed(() => toTypedSchema(z.object({
  internship_placement_id: z.number().nullable().optional(),
  category: z.enum(DOCUMENTATION_CATEGORY_OPTIONS as [DocumentationCategory, ...DocumentationCategory[]], {
    required_error: t('studentJournal.documentations.form.validation.categoryRequired'),
    invalid_type_error: t('studentJournal.documentations.form.validation.categoryRequired'),
  }),
  title: z
    .string({ required_error: t('studentJournal.documentations.form.validation.titleRequired') })
    .trim()
    .min(1, t('studentJournal.documentations.form.validation.titleRequired'))
    .max(200, t('studentJournal.documentations.form.validation.titleMax')),
  description: z.string(),
  attachment_file: z
    .instanceof(File)
    .refine((file) => DOCUMENTATION_FILE_EXTENSIONS.includes(file.name.split('.').pop()?.toLowerCase() ?? ''), t('studentJournal.documentations.form.validation.fileFormat'))
    .refine((file) => file.size <= DOCUMENTATION_MAX_FILE_SIZE, t('studentJournal.documentations.form.validation.fileSize'))
    .nullable()
    .optional(),
}).superRefine((data, ctx) => {
  if (needsPlacement.value && !data.internship_placement_id) {
    ctx.addIssue({ code: 'custom', path: ['internship_placement_id'], message: t('studentJournal.documentations.form.validation.studentRequired') });
  }
  if (!isEdit.value && !data.attachment_file) {
    ctx.addIssue({ code: 'custom', path: ['attachment_file'], message: t('studentJournal.documentations.form.validation.fileRequired') });
  }
})));

interface DocumentationFormValues {
  internship_placement_id: number | null;
  category: DocumentationCategory | undefined;
  title: string;
  description: string;
  attachment_file: File | null;
}

const d = props.documentation;

const { handleSubmit, setFieldValue, values } = useForm<DocumentationFormValues>({
  validationSchema: schema,
  initialValues: {
    internship_placement_id: null,
    category: d?.category,
    title: d?.title ?? '',
    description: d?.description ?? '',
    attachment_file: null,
  },
});

const onFileChange = (event: Event) => {
  const input = event.target as HTMLInputElement;
  setFieldValue('attachment_file', input.files?.[0] ?? null);
};

const onSubmit = handleSubmit((formValues) => {
  if (!formValues.category) return;

  const payload: UpdateDocumentationPayload = {
    category: formValues.category,
    title: formValues.title.trim(),
    description: formValues.description.trim() || null,
  };
  if (needsPlacement.value && formValues.internship_placement_id) payload.internship_placement_id = formValues.internship_placement_id;
  if (formValues.attachment_file) payload.attachment_file = formValues.attachment_file;

  if (isEdit.value) {
    emit('update', payload);
    return;
  }

  emit('create', { ...payload, category: formValues.category, title: formValues.title.trim() });
});
</script>

<template>
  <form class="space-y-6" @submit.prevent="onSubmit">
    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <h3 class="text-lg font-bold text-navy-internity">{{ t('studentJournal.documentations.form.infoSection') }}</h3>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-if="needsPlacement" name="internship_placement_id">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('studentJournal.documentations.form.placement') }}</FormLabel>
            <Select
              :model-value="values.internship_placement_id ? String(values.internship_placement_id) : undefined"
              @update:model-value="(val) => setFieldValue('internship_placement_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger class="w-full">
                  <SelectValue :placeholder="isLoadingChoices ? t('studentJournal.documentations.form.loadingStudents') : t('studentJournal.documentations.form.selectStudent')" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="choice in placementChoices" :key="choice.id" :value="String(choice.id)">{{ choice.label }}</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="title">
          <FormItem>
            <FormLabel>{{ t('studentJournal.documentations.form.title') }}</FormLabel>
            <FormControl>
              <Input v-bind="componentField" class="w-full" :placeholder="t('studentJournal.documentations.form.titlePlaceholder')" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="category">
          <FormItem>
            <FormLabel>{{ t('studentJournal.documentations.form.category') }}</FormLabel>
            <Select
              :model-value="values.category"
              @update:model-value="(val) => setFieldValue('category', String(val) as DocumentationCategory)"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue :placeholder="t('studentJournal.documentations.form.selectCategory')" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="c in DOCUMENTATION_CATEGORY_OPTIONS" :key="c" :value="c">{{ categoryLabel(c) }}</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="description">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('studentJournal.documentations.form.description') }}</FormLabel>
            <FormControl>
              <Textarea v-bind="componentField" rows="4" :placeholder="t('studentJournal.documentations.form.descriptionPlaceholder')" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <div class="bg-white rounded-md border shadow-sm p-6 space-y-4">
      <h3 class="text-lg font-bold text-navy-internity">{{ t('studentJournal.documentations.form.fileSection') }}</h3>

      <div v-if="documentation?.attachment" class="flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 p-3 text-sm">
        <Paperclip class="w-4 h-4 text-slate-400" />
        <a :href="documentation.attachment.file_path" target="_blank" rel="noopener noreferrer" class="text-teal-internity hover:underline">
          {{ documentation.attachment.file_name || t('studentJournal.documentations.form.currentFile') }}
        </a>
        <span class="text-xs text-amber-700">{{ t('studentJournal.documentations.form.replaceNote') }}</span>
      </div>

      <FormField name="attachment_file">
        <FormItem>
          <FormControl>
            <Input type="file" :accept="DOCUMENTATION_FILE_ACCEPT" class="w-full" @change="onFileChange" />
          </FormControl>
          <FormDescription>
            {{ isEdit ? t('studentJournal.documentations.form.fileHintEdit') : t('studentJournal.documentations.form.fileHintCreate') }}
          </FormDescription>
          <FormMessage />
        </FormItem>
      </FormField>
    </div>

    <div class="pt-2 flex justify-end gap-3">
      <Button type="button" variant="outline" @click="router.push({ name: 'student.documentations' })">
        <X class="w-4 h-4" />
        {{ t('common.actions.cancel') }}
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
        <Save v-else class="w-4 h-4" />
        {{ isEdit ? t('studentJournal.documentations.form.saveChanges') : t('studentJournal.documentations.form.submit') }}
      </Button>
    </div>
  </form>
</template>
