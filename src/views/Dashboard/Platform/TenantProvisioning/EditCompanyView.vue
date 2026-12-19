<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import * as z from 'zod';
import { Building2, Save, Loader2, X } from '@lucide/vue';
import { useZodForm } from '@/composables/Common/useZodForm';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { usePlatformCompanyDetailQuery } from '@/hooks/Platform/TenantProvisioning/tenantProvisioning.queries';
import { useUpdatePlatformCompanyMutation } from '@/hooks/Platform/TenantProvisioning/tenantProvisioning.mutations';
import type { UpdatePlatformCompanyPayload } from '@/types/Platform/TenantProvisioning/tenantProvisioning';

const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const companyId = computed(() => Number(route.params.id));

const schema = computed(() => z.object({
  name: z.string().trim().min(1, t('platform.tenantProvisioning.company.validation.nameRequired')).max(150, t('platform.tenantProvisioning.company.validation.nameMax')),
  email: z.string().trim().email(t('platform.tenantProvisioning.common.validation.emailInvalid')).max(150, t('platform.tenantProvisioning.company.validation.emailMax')).nullable().optional().or(z.literal('')),
  website: z.string().trim().url(t('platform.tenantProvisioning.company.validation.urlInvalid')).max(255, t('platform.tenantProvisioning.company.validation.websiteMax')).nullable().optional().or(z.literal('')),
  description: z.string().nullable().optional(),
}));

interface EditCompanyValues {
  name: string;
  email?: string | null;
  website?: string | null;
  description?: string | null;
}

const { handleSubmit, resetForm, values } = useZodForm<EditCompanyValues>({
  schema,
  initialValues: {
    name: '',
    email: null,
    website: null,
    description: null,
  },
});

const { data: detailData, isLoading } = usePlatformCompanyDetailQuery(companyId);
const { mutate: updateCompany, isPending } = useUpdatePlatformCompanyMutation();

watch(detailData, (newVal) => {
  if (newVal?.data) {
    const item = newVal.data;
    resetForm({
      values: {
        name: item.name,
        email: item.email ?? null,
        website: item.website ?? null,
        description: item.description ?? null,
      },
    });
  }
}, { immediate: true });

const onSubmit = handleSubmit((formValues) => {
  const payload: UpdatePlatformCompanyPayload = {
    name: formValues.name.trim(),
    email: formValues.email?.trim() || null,
    website: formValues.website?.trim() || null,
    description: formValues.description?.trim() || null,
  };

  updateCompany({ id: companyId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'platform.companies' });
    },
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('platform.tenantProvisioning.editCompany.title')"
      :subtitle="t('platform.tenantProvisioning.editCompany.subtitle')"
      back-url="/dashboard/platform/companies"
      :icon="Building2"
    />

    <div v-if="isLoading" class="flex justify-center p-12">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <form v-else class="bg-white rounded-md border shadow-sm p-6 space-y-6" @submit.prevent="onSubmit">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="space-y-2 md:col-span-2">
          <Label>{{ t('platform.tenantProvisioning.company.nameLabel') }} <span class="text-red-500">*</span></Label>
          <Input v-model="values.name" :placeholder="t('platform.tenantProvisioning.company.namePlaceholder')" class="w-full" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('platform.tenantProvisioning.company.emailLabel') }}</Label>
          <Input
            type="email"
            :model-value="values.email ?? ''"
            :placeholder="t('platform.tenantProvisioning.company.emailPlaceholder')"
            @update:model-value="(val) => (values.email = String(val ?? ''))"
          />
        </div>

        <div class="space-y-2">
          <Label>{{ t('platform.tenantProvisioning.company.websiteLabel') }}</Label>
          <Input
            :model-value="values.website ?? ''"
            :placeholder="t('platform.tenantProvisioning.company.websitePlaceholder')"
            @update:model-value="(val) => (values.website = String(val ?? ''))"
          />
        </div>

        <div class="space-y-2 md:col-span-2">
          <Label>{{ t('platform.tenantProvisioning.company.descriptionLabel') }}</Label>
          <Textarea
            :model-value="values.description ?? ''"
            rows="4"
            :placeholder="t('platform.tenantProvisioning.company.descriptionPlaceholder')"
            @update:model-value="(val) => (values.description = String(val ?? ''))"
          />
        </div>
      </div>

      <div class="flex justify-end gap-3 pt-4 border-t">
        <Button type="button" variant="outline" @click="router.push({ name: 'platform.companies' })">
          <X class="w-4 h-4" />
          {{ t('common.actions.cancel') }}
        </Button>
        <Button type="submit" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <Save v-else class="w-4 h-4" />
          {{ t('platform.tenantProvisioning.editCompany.submit') }}
        </Button>
      </div>
    </form>
  </div>
</template>
