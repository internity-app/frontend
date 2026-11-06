<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import MapPicker from '@/components/ui/MapPicker.vue';
import { Textarea } from '@/components/ui/textarea';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2, Save, X } from '@lucide/vue';
import TimezoneSelect from '@/components/ui/TimezoneSelect.vue';
import { SCHOOL_DEFAULT_TIMEZONE } from '@/types/School/Profile/schoolProfile';
import type { ProvisionSchoolPayload } from '@/types/Platform/TenantProvisioning/tenantProvisioning';
import type { ApiErrorResponse } from '@/types/api';
import type { MapCoordinate } from '@/types/map';

defineProps<{
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: ProvisionSchoolPayload, onInvalid: (errors: ApiErrorResponse['errors']) => void): void;
}>();

const router = useRouter();
const { t } = useI18n();

const optionalNumber = (schema: z.ZodNumber) =>
  z.preprocess(
    (value) => (value === '' || value === null || value === undefined || (typeof value === 'number' && Number.isNaN(value)) ? null : Number(value)),
    schema.nullable()
  );

const schema = computed(() => z.object({
  name: z.string().trim().min(1, t('platform.tenantProvisioning.school.validation.nameRequired')).max(150, t('platform.tenantProvisioning.school.validation.nameMax')),
  npsn: z.string().trim().min(1, t('platform.tenantProvisioning.school.validation.npsnRequired')).max(50, t('platform.tenantProvisioning.school.validation.npsnMax')),
  address: z.string().nullable().optional(),
  latitude: optionalNumber(z.number({ message: t('platform.tenantProvisioning.common.validation.latitudeNumber') }).min(-90, t('platform.tenantProvisioning.common.validation.latitudeMin')).max(90, t('platform.tenantProvisioning.common.validation.latitudeMax'))),
  longitude: optionalNumber(z.number({ message: t('platform.tenantProvisioning.common.validation.longitudeNumber') }).min(-180, t('platform.tenantProvisioning.common.validation.longitudeMin')).max(180, t('platform.tenantProvisioning.common.validation.longitudeMax'))),
  geofence_radius: optionalNumber(z.number({ message: t('platform.tenantProvisioning.common.validation.radiusNumber') }).int(t('platform.tenantProvisioning.common.validation.radiusInteger')).min(10, t('platform.tenantProvisioning.common.validation.radiusMin')).max(1000, t('platform.tenantProvisioning.common.validation.radiusMax'))),
  timezone: z.string().min(1),
  admin: z.object({
    username: z.string().trim().min(3, t('platform.tenantProvisioning.common.validation.usernameMin')).max(50, t('platform.tenantProvisioning.common.validation.usernameMax')),
    full_name: z.string().trim().min(1, t('platform.tenantProvisioning.common.validation.fullNameRequired')).max(150, t('platform.tenantProvisioning.common.validation.fullNameMax')),
    email: z.string().trim().min(1, t('platform.tenantProvisioning.common.validation.emailRequired')).email(t('platform.tenantProvisioning.common.validation.emailInvalid')).max(150, t('platform.tenantProvisioning.school.validation.emailMax')),
    password: z.string().min(8, t('platform.tenantProvisioning.common.validation.passwordMin')),
    phone_number: z.string().max(30, t('platform.tenantProvisioning.school.validation.phoneMax')).nullable().optional(),
  }),
}));

interface SchoolProvisionValues {
  name: string;
  npsn: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  geofence_radius: number | null;
  timezone: string;
  admin: {
    username: string;
    full_name: string;
    email: string;
    password: string;
    phone_number: string | null;
  };
}

const { handleSubmit, setFieldValue, setFieldError, values } = useForm<SchoolProvisionValues>({
  validationSchema: schema,
  initialValues: {
    name: '',
    npsn: '',
    address: null,
    latitude: null,
    longitude: null,
    geofence_radius: null,
    timezone: SCHOOL_DEFAULT_TIMEZONE,
    admin: { username: '', full_name: '', email: '', password: '', phone_number: null },
  },
});

const onMapSelect = ({ latitude, longitude }: MapCoordinate) => {
  setFieldValue('latitude', latitude);
  setFieldValue('longitude', longitude);
};

const applyBackendErrors = (errors: ApiErrorResponse['errors']) => {
  if (!errors) return;
  const paths = ['name', 'npsn', 'address', 'latitude', 'longitude', 'geofence_radius', 'timezone', 'admin.username', 'admin.full_name', 'admin.email', 'admin.password', 'admin.phone_number'] as const;
  for (const path of paths) {
    const message = errors[path]?.[0];
    if (message) setFieldError(path, message);
  }
};

const onSubmit = handleSubmit((formValues) => {
  const payload: ProvisionSchoolPayload = {
    name: formValues.name.trim(),
    npsn: formValues.npsn.trim(),
    address: formValues.address?.trim() || null,
    latitude: formValues.latitude ?? null,
    longitude: formValues.longitude ?? null,
    geofence_radius: formValues.geofence_radius ?? null,
    timezone: formValues.timezone,
    admin: {
      username: formValues.admin.username.trim(),
      full_name: formValues.admin.full_name.trim(),
      email: formValues.admin.email.trim(),
      password: formValues.admin.password,
      phone_number: formValues.admin.phone_number?.trim() || null,
    },
  };

  emit('submit', payload, applyBackendErrors);
});
</script>

<template>
  <form class="bg-white rounded-md border shadow-sm p-6 space-y-8" @submit.prevent="onSubmit">
    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('platform.tenantProvisioning.school.sectionSchool') }}</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="name">
          <FormItem>
            <FormLabel>{{ t('platform.tenantProvisioning.school.nameLabel') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t('platform.tenantProvisioning.school.namePlaceholder')" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="npsn">
          <FormItem>
            <FormLabel>{{ t('platform.tenantProvisioning.school.npsnLabel') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t('platform.tenantProvisioning.school.npsnPlaceholder')" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="address">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('platform.tenantProvisioning.common.addressLabel') }}</FormLabel>
            <FormControl>
              <Textarea rows="3" :placeholder="t('platform.tenantProvisioning.school.addressPlaceholder')" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('platform.tenantProvisioning.school.sectionLocation') }}</h3>

      <MapPicker
        :latitude="values.latitude"
        :longitude="values.longitude"
        :radius="values.geofence_radius"
        @select="onMapSelect"
      />

      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <FormField v-slot="{ componentField }" name="latitude">
          <FormItem>
            <FormLabel>{{ t('platform.tenantProvisioning.common.latitudeLabel') }}</FormLabel>
            <FormControl>
              <Input type="number" step="any" placeholder="-6.2088" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="longitude">
          <FormItem>
            <FormLabel>{{ t('platform.tenantProvisioning.common.longitudeLabel') }}</FormLabel>
            <FormControl>
              <Input type="number" step="any" placeholder="106.8456" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="geofence_radius">
          <FormItem>
            <FormLabel>{{ t('platform.tenantProvisioning.common.radiusLabel') }}</FormLabel>
            <FormControl>
              <Input type="number" min="10" max="1000" step="1" placeholder="100" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="timezone">
          <FormItem>
            <FormLabel>{{ t('platform.tenantProvisioning.common.timezoneLabel') }}</FormLabel>
            <FormControl>
              <TimezoneSelect v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('platform.tenantProvisioning.school.sectionAdmin') }}</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="admin.full_name">
          <FormItem>
            <FormLabel>{{ t('platform.tenantProvisioning.common.fullNameLabel') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t('platform.tenantProvisioning.school.adminNamePlaceholder')" class="w-full" v-bind="componentField" />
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
              <Input type="email" :placeholder="t('platform.tenantProvisioning.school.adminEmailPlaceholder')" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="admin.phone_number">
          <FormItem>
            <FormLabel>{{ t('platform.tenantProvisioning.school.phoneLabel') }}</FormLabel>
            <FormControl>
              <Input placeholder="08xxxxxxxxxx" class="w-full" v-bind="componentField" />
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
        {{ t('platform.tenantProvisioning.school.submit') }}
      </Button>
    </div>
  </form>
</template>
