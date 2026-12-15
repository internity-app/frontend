<script setup lang="ts">
import { computed, defineAsyncComponent } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { nullableNumericInput as optionalNumber } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Loader2, Save, X } from '@lucide/vue';
import type { ProvisionCompanyPayload } from '@/types/Platform/TenantProvisioning/tenantProvisioning';
import type { MapCoordinate } from '@/types/map';

const MapPicker = defineAsyncComponent(() => import('@/components/shared/MapPicker.vue'));

defineProps<{
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: ProvisionCompanyPayload): void;
}>();

const router = useRouter();
const { t } = useI18n();

const schema = computed(() => z.object({
  name: z.string().trim().min(1, t('platform.tenantProvisioning.company.validation.nameRequired')).max(150, t('platform.tenantProvisioning.company.validation.nameMax')),
  email: z.string().trim().email(t('platform.tenantProvisioning.common.validation.emailInvalid')).max(150, t('platform.tenantProvisioning.company.validation.emailMax')).or(z.literal('')).nullable().optional(),
  website: z.string().trim().url(t('platform.tenantProvisioning.company.validation.urlInvalid')).max(255, t('platform.tenantProvisioning.company.validation.websiteMax')).or(z.literal('')).nullable().optional(),
  description: z.string().nullable().optional(),
  headquarter: z.object({
    name: z.string().trim().min(1, t('platform.tenantProvisioning.company.validation.hqNameRequired')).max(150, t('platform.tenantProvisioning.company.validation.hqNameMax')),
    address: z.string().nullable().optional(),
    latitude: optionalNumber(z.number({ message: t('platform.tenantProvisioning.common.validation.latitudeNumber') }).min(-90, t('platform.tenantProvisioning.common.validation.latitudeMin')).max(90, t('platform.tenantProvisioning.common.validation.latitudeMax'))),
    longitude: optionalNumber(z.number({ message: t('platform.tenantProvisioning.common.validation.longitudeNumber') }).min(-180, t('platform.tenantProvisioning.common.validation.longitudeMin')).max(180, t('platform.tenantProvisioning.common.validation.longitudeMax'))),
    geofence_radius: optionalNumber(z.number({ message: t('platform.tenantProvisioning.common.validation.radiusNumber') }).int(t('platform.tenantProvisioning.common.validation.radiusInteger')).min(10, t('platform.tenantProvisioning.common.validation.radiusMin')).max(1000, t('platform.tenantProvisioning.common.validation.radiusMax'))),
  }),
  admin: z.object({
    username: z.string().trim().min(3, t('platform.tenantProvisioning.common.validation.usernameMin')).max(50, t('platform.tenantProvisioning.common.validation.usernameMax')),
    full_name: z.string().trim().min(1, t('platform.tenantProvisioning.common.validation.fullNameRequired')).max(150, t('platform.tenantProvisioning.common.validation.fullNameMax')),
    email: z.string().trim().min(1, t('platform.tenantProvisioning.common.validation.emailRequired')).email(t('platform.tenantProvisioning.common.validation.emailInvalid')).max(150, t('platform.tenantProvisioning.company.validation.emailMax')),
    password: z.string().min(8, t('platform.tenantProvisioning.common.validation.passwordMin')),
    position: z.string().max(100, t('platform.tenantProvisioning.company.validation.positionMax')).nullable().optional(),
  }),
}));

interface CompanyProvisionValues {
  name: string;
  email?: string | null;
  website?: string | null;
  description?: string | null;
  headquarter: {
    name: string;
    address?: string | null;
    latitude: number | null;
    longitude: number | null;
    geofence_radius: number | null;
  };
  admin: {
    username: string;
    full_name: string;
    email: string;
    password: string;
    position?: string | null;
  };
}

const toNumber = (value: number | string | null | undefined) => (value === null || value === undefined || value === '' ? null : Number(value));

const { handleSubmit, values } = useZodForm<CompanyProvisionValues>({
  schema,
  initialValues: {
    name: '',
    email: null,
    website: null,
    description: null,
    headquarter: { name: '', address: null, latitude: null, longitude: null, geofence_radius: null },
    admin: { username: '', full_name: '', email: '', password: '', position: null },
  },
});

const onMapSelect = ({ latitude, longitude }: MapCoordinate) => {
  values.headquarter.latitude = latitude;
  values.headquarter.longitude = longitude;
};

const onSubmit = handleSubmit((formValues) => {
  const payload: ProvisionCompanyPayload = {
    name: formValues.name.trim(),
    email: formValues.email?.trim() || null,
    website: formValues.website?.trim() || null,
    description: formValues.description?.trim() || null,
    headquarter: {
      name: formValues.headquarter.name.trim(),
      address: formValues.headquarter.address?.trim() || null,
      latitude: formValues.headquarter.latitude ?? null,
      longitude: formValues.headquarter.longitude ?? null,
      geofence_radius: formValues.headquarter.geofence_radius ?? null,
    },
    admin: {
      username: formValues.admin.username.trim(),
      full_name: formValues.admin.full_name.trim(),
      email: formValues.admin.email.trim(),
      password: formValues.admin.password,
      position: formValues.admin.position?.trim() || null,
    },
  };

  emit('submit', payload);
});
</script>

<template>
  <form class="bg-white rounded-md border shadow-sm p-6 space-y-8" @submit.prevent="onSubmit">
    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('platform.tenantProvisioning.company.sectionCompany') }}</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="space-y-2 md:col-span-2">
          <Label>{{ t('platform.tenantProvisioning.company.nameLabel') }}</Label>
          <Input v-model="values.name" :placeholder="t('platform.tenantProvisioning.company.namePlaceholder')" class="w-full" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('platform.tenantProvisioning.company.emailLabel') }}</Label>
          <Input v-model="values.email" type="email" :placeholder="t('platform.tenantProvisioning.company.emailPlaceholder')" class="w-full" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('platform.tenantProvisioning.company.websiteLabel') }}</Label>
          <Input v-model="values.website" :placeholder="t('platform.tenantProvisioning.company.websitePlaceholder')" class="w-full" />
        </div>

        <div class="space-y-2 md:col-span-2">
          <Label>{{ t('platform.tenantProvisioning.company.descriptionLabel') }}</Label>
          <Textarea v-model="values.description" rows="3" :placeholder="t('platform.tenantProvisioning.company.descriptionPlaceholder')" />
        </div>
      </div>
    </div>

    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('platform.tenantProvisioning.company.sectionHeadquarter') }}</h3>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="space-y-2">
          <Label>{{ t('platform.tenantProvisioning.company.hqNameLabel') }}</Label>
          <Input v-model="values.headquarter.name" :placeholder="t('platform.tenantProvisioning.company.hqNamePlaceholder')" class="w-full" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('platform.tenantProvisioning.common.addressLabel') }}</Label>
          <Input v-model="values.headquarter.address" :placeholder="t('platform.tenantProvisioning.company.hqAddressPlaceholder')" class="w-full" />
        </div>
      </div>

      <MapPicker
        :latitude="values.headquarter.latitude"
        :longitude="values.headquarter.longitude"
        :radius="values.headquarter.geofence_radius"
        @select="onMapSelect"
      />

      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div class="space-y-2">
          <Label>{{ t('platform.tenantProvisioning.common.latitudeLabel') }}</Label>
          <Input
            :model-value="values.headquarter.latitude"
            type="number"
            step="any"
            placeholder="-6.2088"
            class="w-full"
            @update:model-value="(val) => (values.headquarter.latitude = toNumber(val))"
          />
        </div>

        <div class="space-y-2">
          <Label>{{ t('platform.tenantProvisioning.common.longitudeLabel') }}</Label>
          <Input
            :model-value="values.headquarter.longitude"
            type="number"
            step="any"
            placeholder="106.8456"
            class="w-full"
            @update:model-value="(val) => (values.headquarter.longitude = toNumber(val))"
          />
        </div>

        <div class="space-y-2">
          <Label>{{ t('platform.tenantProvisioning.common.radiusLabel') }}</Label>
          <Input
            :model-value="values.headquarter.geofence_radius"
            type="number"
            min="10"
            max="1000"
            step="1"
            placeholder="100"
            class="w-full"
            @update:model-value="(val) => (values.headquarter.geofence_radius = toNumber(val))"
          />
        </div>
      </div>
    </div>

    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('platform.tenantProvisioning.company.sectionAdmin') }}</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="space-y-2">
          <Label>{{ t('platform.tenantProvisioning.common.fullNameLabel') }}</Label>
          <Input v-model="values.admin.full_name" :placeholder="t('platform.tenantProvisioning.company.adminNamePlaceholder')" class="w-full" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('platform.tenantProvisioning.common.usernameLabel') }}</Label>
          <Input v-model="values.admin.username" :placeholder="t('platform.tenantProvisioning.common.usernamePlaceholder')" class="w-full" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('platform.tenantProvisioning.common.emailLabel') }}</Label>
          <Input v-model="values.admin.email" type="email" :placeholder="t('platform.tenantProvisioning.company.adminEmailPlaceholder')" class="w-full" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('platform.tenantProvisioning.company.positionLabel') }}</Label>
          <Input v-model="values.admin.position" :placeholder="t('platform.tenantProvisioning.company.positionPlaceholder')" class="w-full" />
        </div>

        <div class="space-y-2 md:col-span-2">
          <Label>{{ t('platform.tenantProvisioning.common.passwordLabel') }}</Label>
          <PasswordInput v-model="values.admin.password" :placeholder="t('platform.tenantProvisioning.common.passwordPlaceholder')" class="w-full" />
        </div>
      </div>
    </div>

    <div class="pt-6 flex justify-end gap-3 border-t border-slate-100">
      <Button type="button" variant="outline" @click="router.push({ name: 'dashboard' })">
        <X class="w-4 h-4" />
        {{ t('common.actions.cancel') }}
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
        <Save v-else class="w-4 h-4" />
        {{ t('platform.tenantProvisioning.company.submit') }}
      </Button>
    </div>
  </form>
</template>
