<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';

import SubpageHeader from '@/components/ui/SubpageHeader.vue';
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
import { Building2, Loader2, Save, X } from 'lucide-vue-next';
import type { CreateCompanyPayload } from '@/types/School/Companies/company';

const router = useRouter();
const { t } = useI18n();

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
    send_invitation: z.boolean().optional(),
  }).refine(
    (val) => !val.mou_starts_at || !val.mou_ends_at || val.mou_ends_at >= val.mou_starts_at,
    { message: t('schoolPlacement.companies.form.validation.mouEndBeforeStart'), path: ['mou_ends_at'] },
  )
));

const { handleSubmit, values, setFieldValue } = useForm({
  validationSchema: schema,
  initialValues: {
    partnership_status: 'Pending',
    send_invitation: false,
  }
});

const hasEmail = computed(() => !!values.email?.trim());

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
            :disabled="!hasEmail || isPending"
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