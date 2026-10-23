<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';

import { useAuthStore } from '@/stores/auth';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DateInput } from '@/components/ui/date-input';
import { Textarea } from '@/components/ui/textarea';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCompanyDetailQuery } from '@/hooks/School/Companies/company.queries';
import { useUpdateCompanyMutation } from '@/hooks/School/Companies/company.mutations';
import { Building2, Save, Loader2, X } from 'lucide-vue-next';
import type { UpdateCompanyPayload } from '@/types/School/Companies/company';

const router = useRouter();
const { t } = useI18n();
const route = useRoute();
const authStore = useAuthStore();
const companyId = computed(() => Number(route.params.id));

/**
 * Data umum perusahaan (nama, email, website) dipakai bersama banyak sekolah; backend hanya mengizinkan Super Admin mengubahnya.
 */
const canEditGlobalFields = computed(() => authStore.isSuperAdmin);

const schema = computed(() => toTypedSchema(
  z.object({
    name: z.string().min(1, t('schoolPlacement.companies.form.validation.nameRequired')).max(150, t('schoolPlacement.companies.form.validation.nameMax')),
    email: z.string().email(t('schoolPlacement.companies.form.validation.emailInvalid')).max(150, t('schoolPlacement.companies.form.validation.emailMax')).nullable().optional().or(z.literal('')),
    website: z.string().max(255, t('schoolPlacement.companies.form.validation.websiteMax')).nullable().optional(),
    partnership_status: z.enum(['Active', 'Pending', 'Expired', 'Suspended']).nullable().optional(),
    student_quota: z.preprocess(
      (val) => (val === '' || val === undefined ? null : val),
      z.number({ invalid_type_error: t('schoolPlacement.companies.form.validation.quotaNumber') })
        .int(t('schoolPlacement.companies.form.validation.quotaInt'))
        .min(0, t('schoolPlacement.companies.form.validation.quotaMin'))
        .nullable(),
    ).optional(),
    mou_number: z.string().max(100, t('schoolPlacement.companies.form.validation.mouNumberMax')).nullable().optional(),
    mou_starts_at: z.string().nullable().optional(),
    mou_ends_at: z.string().nullable().optional(),
    notes: z.string().max(1000, t('schoolPlacement.companies.form.validation.notesMax')).nullable().optional(),
  }).refine(
    (val) => !val.mou_starts_at || !val.mou_ends_at || val.mou_ends_at >= val.mou_starts_at,
    { message: t('schoolPlacement.companies.form.validation.mouEndBeforeStart'), path: ['mou_ends_at'] },
  )
));

const { handleSubmit, resetForm } = useForm({
  validationSchema: schema,
});

const { data: detailData, isLoading } = useCompanyDetailQuery(companyId);
const { mutate: updateCompany, isPending } = useUpdateCompanyMutation();

watch(detailData, (newVal) => {
  if (newVal?.data) {
    const item = newVal.data;
    resetForm({
      values: {
        name: item.name,
        email: item.email || null,
        website: item.website || null,
        partnership_status: item.partnership_status ?? 'Pending',
        student_quota: item.student_quota ?? null,
        mou_number: item.mou_number || null,
        mou_starts_at: item.mou_starts_at ? String(item.mou_starts_at).split('T')[0] : null,
        mou_ends_at: item.mou_ends_at ? String(item.mou_ends_at).split('T')[0] : null,
        notes: item.partnership_notes || null,
      }
    });
  }
}, { immediate: true });

const onSubmit = handleSubmit((values) => {
  const payload: UpdateCompanyPayload = {
    partnership_status: values.partnership_status ?? null,
    student_quota: typeof values.student_quota === 'number' ? values.student_quota : null,
    mou_number: values.mou_number?.trim() || null,
    mou_starts_at: values.mou_starts_at || null,
    mou_ends_at: values.mou_ends_at || null,
    notes: values.notes?.trim() || null,
  };

  if (canEditGlobalFields.value) {
    payload.name = values.name.trim();
    payload.email = values.email?.trim() || null;
    payload.website = values.website?.trim() || null;
  }

  updateCompany({ id: companyId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'school.companies' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolPlacement.companies.form.editTitle')"
      :subtitle="t('schoolPlacement.companies.form.editSubtitle')"
      backUrl="/dashboard/school/companies"
      :icon="Building2"
    />

    <div v-if="isLoading" class="flex justify-center p-12">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <form v-else @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="name">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('schoolPlacement.companies.form.name') }} <span class="text-red-500">*</span></FormLabel>
            <FormControl>
              <Input :placeholder="t('schoolPlacement.companies.form.namePlaceholder')" :disabled="!canEditGlobalFields" v-bind="componentField" />
            </FormControl>
            <p v-if="!canEditGlobalFields" class="text-xs text-slate-500">
              {{ t('schoolPlacement.companies.form.globalHint') }}
            </p>
            <FormMessage />
          </FormItem>
        </FormField>
        
        <FormField v-slot="{ componentField }" name="email">
          <FormItem>
            <FormLabel>{{ t('schoolPlacement.companies.form.email') }}</FormLabel>
            <FormControl>
              <Input type="email" :placeholder="t('schoolPlacement.companies.form.emailPlaceholder')" :disabled="!canEditGlobalFields" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
        
        <FormField v-slot="{ componentField }" name="website">
          <FormItem>
            <FormLabel>{{ t('schoolPlacement.companies.form.website') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t('schoolPlacement.companies.form.websitePlaceholder')" :disabled="!canEditGlobalFields" v-bind="componentField" />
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
        
        <FormField v-slot="{ componentField }" name="notes">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('schoolPlacement.companies.form.notes') }}</FormLabel>
            <FormControl>
              <Textarea :placeholder="t('schoolPlacement.companies.form.notesPlaceholder')" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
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