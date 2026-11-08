<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import * as z from 'zod';

import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import FileAttachmentPicker from '@/components/ui/FileAttachmentPicker.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DateInput } from '@/components/ui/date-input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCreateCompanyMutation } from '@/hooks/School/Companies/company.mutations';
import { useSchoolCategoriesListQuery } from '@/hooks/School/Categories/category.queries';
import { useAuthStore } from '@/stores/auth';
import { Building2, Loader2, Save, X } from '@lucide/vue';
import type { CreateCompanyPayload } from '@/types/School/Companies/company';
import type { Category } from '@/types/School/Categories/category';

/** Mengikuti StoreCompanyRequest di backend: mimes:pdf, max:20480 (KB). */
const MAX_MOU_FILE_SIZE = 20480 * 1024;

const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();

const canUploadMou = authStore.hasPermission('mous:create');
const canMapCategories = authStore.hasPermission('categories:read') && authStore.hasPermission('categories:update');

const schema = computed(() =>
  z.object({
    name: z.string().min(1, t('schoolPlacement.companies.form.validation.nameRequired')).max(150, t('schoolPlacement.companies.form.validation.nameMax')),
    email: z.string().email(t('schoolPlacement.companies.form.validation.emailInvalid')).max(150, t('schoolPlacement.companies.form.validation.emailMax')).nullable().optional().or(z.literal('')),
    website: z.string().max(255, t('schoolPlacement.companies.form.validation.websiteMax')).nullable().optional(),
    partnership_status: z.enum(['Active', 'Pending', 'Expired', 'Suspended']).nullable().optional(),
    student_quota: z.preprocess(
      (val) => (val === '' || val === null || val === undefined ? null : Number(val)),
      z.number({ invalid_type_error: t('schoolPlacement.companies.form.validation.quotaNumber') })
        .int(t('schoolPlacement.companies.form.validation.quotaInt'))
        .min(1, t('schoolPlacement.companies.form.validation.quotaMin'))
        .nullable(),
    ).optional(),
    mou_number: z.string().max(100, t('schoolPlacement.companies.form.validation.mouNumberMax')).nullable().optional(),
    mou_starts_at: z.string().nullable().optional(),
    mou_ends_at: z.string().nullable().optional(),
    notes: z.string().max(1000, t('schoolPlacement.companies.form.validation.notesMax')).nullable().optional(),
    send_invitation: z.boolean().optional(),
    category_ids: z.array(z.number()).optional(),
    mou_file: z.custom<File>((value) => value === undefined || value instanceof File)
      .refine((file) => !file || /\.pdf$/i.test(file.name), t('schoolPlacement.companies.form.validation.mouFileInvalidFormat'))
      .refine((file) => !file || file.size <= MAX_MOU_FILE_SIZE, t('schoolPlacement.companies.form.validation.mouFileTooLarge'))
      .optional(),
  }).refine(
    (val) => !val.mou_starts_at || !val.mou_ends_at || val.mou_ends_at >= val.mou_starts_at,
    { message: t('schoolPlacement.companies.form.validation.mouEndBeforeStart'), path: ['mou_ends_at'] },
  ).refine(
    (val) => !val.send_invitation || !!val.email?.trim(),
    { message: t('schoolPlacement.companies.form.validation.emailRequiredForInvitation'), path: ['email'] },
  ).refine(
    (val) => !val.mou_file || (!!val.mou_number?.trim() && !!val.mou_starts_at && !!val.mou_ends_at),
    { message: t('schoolPlacement.companies.form.validation.mouFileFields'), path: ['mou_file'] },
  ).refine(
    (val) => !val.mou_file || !val.mou_starts_at || !val.mou_ends_at || val.mou_ends_at > val.mou_starts_at,
    { message: t('schoolPlacement.companies.form.validation.mouEndBeforeStart'), path: ['mou_ends_at'] },
  )
);

const { handleSubmit, values, setFieldValue } = useForm({
  validationSchema: schema,
  initialValues: {
    partnership_status: 'Pending',
    send_invitation: false,
    category_ids: [] as number[],
  }
});

const { data: categoriesData, isLoading: isLoadingCategories } = canMapCategories ? useSchoolCategoriesListQuery() : { data: ref(undefined), isLoading: ref(false) };
const allCategories = computed<Category[]>(() => {
  const data = categoriesData.value?.data;
  return Array.isArray(data) ? data : (data?.data || []);
});

const toggleCategory = (id: number) => {
  const current = values.category_ids ?? [];
  setFieldValue('category_ids', current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
};

const onMouFilePicked = (files: File[]) => {
  setFieldValue('mou_file', files[0]);
};

const { mutate: createCompany, isPending } = useCreateCompanyMutation();

const onSubmit = handleSubmit((values) => {
  const payload: CreateCompanyPayload = {
    name: values.name.trim(),
    email: values.email?.trim() || null,
    website: values.website?.trim() || null,
    partnership_status: values.partnership_status ?? null,
    student_quota: typeof values.student_quota === 'number' ? values.student_quota : null,
    mou_number: values.mou_number?.trim() || null,
    mou_starts_at: values.mou_starts_at || null,
    mou_ends_at: values.mou_ends_at || null,
    mou_file: values.mou_file,
    category_ids: values.category_ids?.length ? values.category_ids : undefined,
    notes: values.notes?.trim() || null,
    send_invitation: !!values.send_invitation && !!values.email?.trim(),
  };

  createCompany(payload, {
    onSuccess: () => {
      router.push({ name: 'school.companies' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolPlacement.companies.form.createTitle')"
      :subtitle="t('schoolPlacement.companies.form.createSubtitle')"
      backUrl="/dashboard/school/companies"
      :icon="Building2"
    />

    <form @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="name">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('schoolPlacement.companies.form.name') }} <span class="text-red-500">*</span></FormLabel>
            <FormControl>
              <Input :placeholder="t('schoolPlacement.companies.form.namePlaceholder')" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
        
        <FormField v-slot="{ componentField }" name="email">
          <FormItem>
            <FormLabel>{{ t('schoolPlacement.companies.form.email') }}</FormLabel>
            <FormControl>
              <Input type="email" :placeholder="t('schoolPlacement.companies.form.emailPlaceholder')" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
        
        <FormField v-slot="{ componentField }" name="website">
          <FormItem>
            <FormLabel>{{ t('schoolPlacement.companies.form.website') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t('schoolPlacement.companies.form.websitePlaceholder')" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="partnership_status">
          <FormItem>
            <FormLabel>{{ t('schoolPlacement.companies.form.partnershipStatus') }}</FormLabel>
            <Select v-bind="componentField">
              <FormControl>
                <SelectTrigger>
                  <SelectValue :placeholder="t('schoolPlacement.companies.form.statusPlaceholder')" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="Active">{{ t('schoolPlacement.companies.partnershipStatus.Active') }}</SelectItem>
                <SelectItem value="Pending">{{ t('schoolPlacement.companies.partnershipStatus.Pending') }}</SelectItem>
                <SelectItem value="Expired">{{ t('schoolPlacement.companies.partnershipStatus.Expired') }}</SelectItem>
                <SelectItem value="Suspended">{{ t('schoolPlacement.companies.partnershipStatus.Suspended') }}</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="student_quota">
          <FormItem>
            <FormLabel>{{ t('schoolPlacement.companies.form.quota') }}</FormLabel>
            <FormControl>
              <Input type="number" :placeholder="t('schoolPlacement.companies.form.quotaPlaceholder')" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="mou_number">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('schoolPlacement.companies.form.mouNumber') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t('schoolPlacement.companies.form.mouNumberPlaceholder')" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="mou_starts_at">
          <FormItem>
            <FormLabel>{{ t('schoolPlacement.companies.form.mouStart') }}</FormLabel>
            <FormControl>
              <DateInput v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="mou_ends_at">
          <FormItem>
            <FormLabel>{{ t('schoolPlacement.companies.form.mouEnd') }}</FormLabel>
            <FormControl>
              <DateInput v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
        
        <FormField v-if="canUploadMou" name="mou_file">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('schoolPlacement.companies.form.mouFile') }}</FormLabel>
            <FileAttachmentPicker
              :model-value="values.mou_file ? [values.mou_file] : []"
              accept=".pdf"
              :hint="t('schoolPlacement.companies.form.mouFileHint')"
              :max-files="1"
              :disabled="isPending"
              @update:model-value="onMouFilePicked"
            />
            <FormMessage />
          </FormItem>
        </FormField>

        <div v-if="canMapCategories" class="md:col-span-2 space-y-2">
          <Label>{{ t('schoolPlacement.companies.form.categories') }}</Label>
          <p class="text-xs text-slate-500">{{ t('schoolPlacement.companies.form.categoriesHint') }}</p>
          <Loader2 v-if="isLoadingCategories" class="w-4 h-4 animate-spin text-teal-internity" />
          <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label v-for="category in allCategories" :key="category.id" class="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                class="size-4 accent-teal-600"
                :checked="(values.category_ids ?? []).includes(category.id)"
                :disabled="isPending"
                @change="toggleCategory(category.id)"
              />
              {{ category.name }}
            </label>
          </div>
        </div>

        <FormField v-slot="{ componentField }" name="notes">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('schoolPlacement.companies.form.notes') }}</FormLabel>
            <FormControl>
              <Textarea :placeholder="t('schoolPlacement.companies.form.notesPlaceholder')" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <div class="md:col-span-2 flex items-start gap-2">
          <input
            id="send_invitation"
            type="checkbox"
            class="mt-1 size-4 accent-teal-600"
            :checked="values.send_invitation"
            :disabled="isPending"
            @change="setFieldValue('send_invitation', ($event.target as HTMLInputElement).checked)"
          />
          <div class="space-y-1">
            <Label for="send_invitation">{{ t('schoolPlacement.companies.form.sendInvitation') }}</Label>
            <p class="text-xs text-slate-500">{{ t('schoolPlacement.companies.form.sendInvitationHint') }}</p>
          </div>
        </div>
      </div>

      <div class="flex justify-end gap-3 pt-4 border-t">
        <Button type="button" variant="outline" @click="router.push('/dashboard/school/companies')">
          <X class="w-4 h-4" />
          {{ t('schoolPlacement.companies.form.cancel') }}
        </Button>
        <Button type="submit" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <Save v-else class="w-4 h-4" />
          {{ t('schoolPlacement.companies.form.save') }}
        </Button>
      </div>
    </form>
  </div>
</template>