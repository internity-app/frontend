<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';

import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DateInput } from '@/components/ui/date-input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCompanyDetailQuery } from '@/hooks/School/Companies/company.queries';
import { useUpdateCompanyMutation } from '@/hooks/School/Companies/company.mutations';
import { Building2, Save, Loader2, X } from '@lucide/vue';
import type { PartnershipStatus, UpdateCompanyPayload } from '@/types/School/Companies/company';

const router = useRouter();
const { t } = useI18n();
const route = useRoute();
const companyId = computed(() => Number(route.params.id));

const schema = computed(() =>
  z.object({
    name: z.string().min(1, t('schoolPlacement.companies.form.validation.nameRequired')).max(150, t('schoolPlacement.companies.form.validation.nameMax')),
    email: z.string().email(t('schoolPlacement.companies.form.validation.emailInvalid')).max(150, t('schoolPlacement.companies.form.validation.emailMax')).nullable().optional().or(z.literal('')),
    website: z.string().max(255, t('schoolPlacement.companies.form.validation.websiteMax')).nullable().optional(),
    partnership_status: z.enum(['Active', 'Pending', 'Expired', 'Suspended']).nullable().optional(),
    student_quota: z.preprocess(
      (val) => (val === '' || val === null || val === undefined ? null : Number(val)),
      z.number({ error: t('schoolPlacement.companies.form.validation.quotaNumber') })
        .int(t('schoolPlacement.companies.form.validation.quotaInt'))
        .min(1, t('schoolPlacement.companies.form.validation.quotaMin'))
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
);

const { handleSubmit, resetForm, values } = useZodForm({
  schema,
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
    name: values.name.trim(),
    email: values.email?.trim() || null,
    website: values.website?.trim() || null,
    partnership_status: values.partnership_status ?? null,
    student_quota: typeof values.student_quota === 'number' ? values.student_quota : null,
    mou_number: values.mou_number?.trim() || null,
    mou_starts_at: values.mou_starts_at || null,
    mou_ends_at: values.mou_ends_at || null,
    notes: values.notes?.trim() || null,
  };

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
        <div class="space-y-2 md:col-span-2">
          <Label>{{ t('schoolPlacement.companies.form.name') }} <span class="text-red-500">*</span></Label>
          <Input
            :model-value="values.name ?? ''"
            :placeholder="t('schoolPlacement.companies.form.namePlaceholder')"
            @update:model-value="(val) => (values.name = String(val ?? ''))"
          />
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolPlacement.companies.form.email') }}</Label>
          <Input
            type="email"
            :model-value="values.email ?? ''"
            :placeholder="t('schoolPlacement.companies.form.emailPlaceholder')"
            @update:model-value="(val) => (values.email = String(val ?? ''))"
          />
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolPlacement.companies.form.website') }}</Label>
          <Input
            :model-value="values.website ?? ''"
            :placeholder="t('schoolPlacement.companies.form.websitePlaceholder')"
            @update:model-value="(val) => (values.website = String(val ?? ''))"
          />
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolPlacement.companies.form.partnershipStatus') }}</Label>
          <Select
            :model-value="values.partnership_status ?? undefined"
            @update:model-value="(val) => (values.partnership_status = val as PartnershipStatus)"
          >
            <SelectTrigger>
              <SelectValue :placeholder="t('schoolPlacement.companies.form.statusPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Active">{{ t('schoolPlacement.companies.partnershipStatus.Active') }}</SelectItem>
              <SelectItem value="Pending">{{ t('schoolPlacement.companies.partnershipStatus.Pending') }}</SelectItem>
              <SelectItem value="Expired">{{ t('schoolPlacement.companies.partnershipStatus.Expired') }}</SelectItem>
              <SelectItem value="Suspended">{{ t('schoolPlacement.companies.partnershipStatus.Suspended') }}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolPlacement.companies.form.quota') }}</Label>
          <Input
            type="number"
            :model-value="values.student_quota ?? ''"
            :placeholder="t('schoolPlacement.companies.form.quotaPlaceholder')"
            @update:model-value="(val) => (values.student_quota = val === '' ? null : Number(val))"
          />
        </div>

        <div class="space-y-2 md:col-span-2">
          <Label>{{ t('schoolPlacement.companies.form.mouNumber') }}</Label>
          <Input
            :model-value="values.mou_number ?? ''"
            :placeholder="t('schoolPlacement.companies.form.mouNumberPlaceholder')"
            @update:model-value="(val) => (values.mou_number = String(val ?? ''))"
          />
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolPlacement.companies.form.mouStart') }}</Label>
          <DateInput
            :model-value="values.mou_starts_at ?? ''"
            @update:model-value="(val) => (values.mou_starts_at = val)"
          />
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolPlacement.companies.form.mouEnd') }}</Label>
          <DateInput
            :model-value="values.mou_ends_at ?? ''"
            @update:model-value="(val) => (values.mou_ends_at = val)"
          />
        </div>

        <div class="space-y-2 md:col-span-2">
          <Label>{{ t('schoolPlacement.companies.form.notes') }}</Label>
          <Textarea
            :model-value="values.notes ?? ''"
            :placeholder="t('schoolPlacement.companies.form.notesPlaceholder')"
            @update:model-value="(val) => (values.notes = String(val ?? ''))"
          />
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