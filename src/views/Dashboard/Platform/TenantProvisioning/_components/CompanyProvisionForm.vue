<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import MapPicker from '@/components/ui/MapPicker.vue';
import { Textarea } from '@/components/ui/textarea';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2, Save, X } from 'lucide-vue-next';
import type { ProvisionCompanyPayload } from '@/types/Platform/TenantProvisioning/tenantProvisioning';
import type { ApiErrorResponse } from '@/types/api';
import type { MapCoordinate } from '@/types/map';

defineProps<{
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: ProvisionCompanyPayload, onInvalid: (errors: ApiErrorResponse['errors']) => void): void;
}>();

const router = useRouter();
const { t } = useI18n();

const optionalNumber = (schema: z.ZodNumber) =>
  z.preprocess(
    (value) => (value === '' || value === null || value === undefined || (typeof value === 'number' && Number.isNaN(value)) ? null : Number(value)),
    schema.nullable()
  );

const schema = computed(() => toTypedSchema(z.object({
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
})));

interface CompanyProvisionValues {
  name: string;
  email: string | null;
  website: string | null;
  description: string | null;
  headquarter: {
    name: string;
    address: string | null;
    latitude: number | null;
    longitude: number | null;
    geofence_radius: number | null;
  };
  admin: {
    username: string;
    full_name: string;
    email: string;
    password: string;
    position: string | null;
  };
}

const { handleSubmit, setFieldValue, setFieldError, values } = useForm<CompanyProvisionValues>({
  validationSchema: schema,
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
  setFieldValue('headquarter.latitude', latitude);
  setFieldValue('headquarter.longitude', longitude);
};

const applyBackendErrors = (errors: ApiErrorResponse['errors']) => {
  if (!errors) return;
  const paths = [
    'name', 'email', 'website', 'description',
    'headquarter.name', 'headquarter.address', 'headquarter.latitude', 'headquarter.longitude', 'headquarter.geofence_radius',
    'admin.username', 'admin.full_name', 'admin.email', 'admin.password', 'admin.position',
  ] as const;
  for (const path of paths) {
    const message = errors[path]?.[0];
    if (message) setFieldError(path, message);
  }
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

  emit('submit', payload, applyBackendErrors);
});
</script>

<template>
  <form class="bg-white rounded-md border shadow-sm p-6 space-y-8" @submit.prevent="onSubmit">
    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('platform.tenantProvisioning.company.sectionCompany') }}</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="name">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('platform.tenantProvisioning.company.nameLabel') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t('platform.tenantProvisioning.company.namePlaceholder')" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="email">
          <FormItem>
            <FormLabel>{{ t('platform.tenantProvisioning.company.emailLabel') }}</FormLabel>
            <FormControl>
              <Input type="email" :placeholder="t('platform.tenantProvisioning.company.emailPlaceholder')" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="website">
          <FormItem>
            <FormLabel>{{ t('platform.tenantProvisioning.company.websiteLabel') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t('platform.tenantProvisioning.company.websitePlaceholder')" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="description">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('platform.tenantProvisioning.company.descriptionLabel') }}</FormLabel>
            <FormControl>
              <Textarea rows="3" :placeholder="t('platform.tenantProvisioning.company.descriptionPlaceholder')" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('platform.tenantProvisioning.company.sectionHeadquarter') }}</h3>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="headquarter.name">
          <FormItem>
            <FormLabel>{{ t('platform.tenantProvisioning.company.hqNameLabel') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t('platform.tenantProvisioning.company.hqNamePlaceholder')" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="headquarter.address">
          <FormItem>
            <FormLabel>{{ t('platform.tenantProvisioning.common.addressLabel') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t('platform.tenantProvisioning.company.hqAddressPlaceholder')" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <MapPicker
        :latitude="values.headquarter.latitude"
        :longitude="values.headquarter.longitude"
        :radius="values.headquarter.geofence_radius"
        @select="onMapSelect"
      />

      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <FormField v-slot="{ componentField }" name="headquarter.latitude">
          <FormItem>
            <FormLabel>{{ t('platform.tenantProvisioning.common.latitudeLabel') }}</FormLabel>
            <FormControl>
              <Input type="number" step="any" placeholder="-6.2088" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="headquarter.longitude">
          <FormItem>
            <FormLabel>{{ t('platform.tenantProvisioning.common.longitudeLabel') }}</FormLabel>
            <FormControl>
              <Input type="number" step="any" placeholder="106.8456" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="headquarter.geofence_radius">
          <FormItem>
            <FormLabel>{{ t('platform.tenantProvisioning.common.radiusLabel') }}</FormLabel>
            <FormControl>
              <Input type="number" min="10" max="1000" step="1" placeholder="100" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('platform.tenantProvisioning.company.sectionAdmin') }}</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="admin.full_name">
          <FormItem>
            <FormLabel>{{ t('platform.tenantProvisioning.common.fullNameLabel') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t('platform.tenantProvisioning.company.adminNamePlaceholder')" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="admin.username">
          <FormItem>
            <FormLabel>{{ t('platform.tenantProvisioning.common.usernameLabel') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t('platform.tenantProvisioning.common.usernamePlaceholder')" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="admin.email">
          <FormItem>
            <FormLabel>{{ t('platform.tenantProvisioning.common.emailLabel') }}</FormLabel>
            <FormControl>
              <Input type="email" :placeholder="t('platform.tenantProvisioning.company.adminEmailPlaceholder')" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="admin.position">
          <FormItem>
            <FormLabel>{{ t('platform.tenantProvisioning.company.positionLabel') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t('platform.tenantProvisioning.company.positionPlaceholder')" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="admin.password">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('platform.tenantProvisioning.common.passwordLabel') }}</FormLabel>
            <FormControl>
              <PasswordInput :placeholder="t('platform.tenantProvisioning.common.passwordPlaceholder')" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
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
