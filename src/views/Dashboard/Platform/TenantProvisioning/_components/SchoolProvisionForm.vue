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
import TimezoneSelect from '@/components/shared/TimezoneSelect.vue';
import { SCHOOL_DEFAULT_TIMEZONE } from '@/types/School/Profile/schoolProfile';
import type { ProvisionSchoolPayload } from '@/types/Platform/TenantProvisioning/tenantProvisioning';
import type { MapCoordinate } from '@/types/map';

const MapPicker = defineAsyncComponent(() => import('@/components/shared/MapPicker.vue'));

defineProps<{
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: ProvisionSchoolPayload): void;
}>();

const router = useRouter();
const { t } = useI18n();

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
  address?: string | null;
  latitude: number | null;
  longitude: number | null;
  geofence_radius: number | null;
  timezone: string;
  admin: {
    username: string;
    full_name: string;
    email: string;
    password: string;
    phone_number?: string | null;
  };
}

const toNumber = (value: number | string | null | undefined) => (value === null || value === undefined || value === '' ? null : Number(value));

const { handleSubmit, values } = useZodForm<SchoolProvisionValues>({
  schema,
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
  values.latitude = latitude;
  values.longitude = longitude;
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

  emit('submit', payload);
});
</script>

<template>
  <form class="bg-white rounded-md border shadow-sm p-6 space-y-8" @submit.prevent="onSubmit">
    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('platform.tenantProvisioning.school.sectionSchool') }}</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="space-y-2">
          <Label>{{ t('platform.tenantProvisioning.school.nameLabel') }}</Label>
          <Input v-model="values.name" :placeholder="t('platform.tenantProvisioning.school.namePlaceholder')" class="w-full" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('platform.tenantProvisioning.school.npsnLabel') }}</Label>
          <Input v-model="values.npsn" :placeholder="t('platform.tenantProvisioning.school.npsnPlaceholder')" class="w-full" />
        </div>

        <div class="space-y-2 md:col-span-2">
          <Label>{{ t('platform.tenantProvisioning.common.addressLabel') }}</Label>
          <Textarea v-model="values.address" rows="3" :placeholder="t('platform.tenantProvisioning.school.addressPlaceholder')" />
        </div>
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
        <div class="space-y-2">
          <Label>{{ t('platform.tenantProvisioning.common.latitudeLabel') }}</Label>
          <Input
            :model-value="values.latitude"
            type="number"
            step="any"
            placeholder="-6.2088"
            class="w-full"
            @update:model-value="(val) => (values.latitude = toNumber(val))"
          />
        </div>

        <div class="space-y-2">
          <Label>{{ t('platform.tenantProvisioning.common.longitudeLabel') }}</Label>
          <Input
            :model-value="values.longitude"
            type="number"
            step="any"
            placeholder="106.8456"
            class="w-full"
            @update:model-value="(val) => (values.longitude = toNumber(val))"
          />
        </div>

        <div class="space-y-2">
          <Label>{{ t('platform.tenantProvisioning.common.radiusLabel') }}</Label>
          <Input
            :model-value="values.geofence_radius"
            type="number"
            min="10"
            max="1000"
            step="1"
            placeholder="100"
            class="w-full"
            @update:model-value="(val) => (values.geofence_radius = toNumber(val))"
          />
        </div>

        <div class="space-y-2">
          <Label>{{ t('platform.tenantProvisioning.common.timezoneLabel') }}</Label>
          <TimezoneSelect
            :model-value="values.timezone"
            @update:model-value="(val) => { if (val) values.timezone = val; }"
          />
        </div>
      </div>
    </div>

    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('platform.tenantProvisioning.school.sectionAdmin') }}</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="space-y-2">
          <Label>{{ t('platform.tenantProvisioning.common.fullNameLabel') }}</Label>
          <Input v-model="values.admin.full_name" :placeholder="t('platform.tenantProvisioning.school.adminNamePlaceholder')" class="w-full" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('platform.tenantProvisioning.common.usernameLabel') }}</Label>
          <Input v-model="values.admin.username" :placeholder="t('platform.tenantProvisioning.common.usernamePlaceholder')" class="w-full" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('platform.tenantProvisioning.common.emailLabel') }}</Label>
          <Input v-model="values.admin.email" type="email" :placeholder="t('platform.tenantProvisioning.school.adminEmailPlaceholder')" class="w-full" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('platform.tenantProvisioning.school.phoneLabel') }}</Label>
          <Input v-model="values.admin.phone_number" placeholder="08xxxxxxxxxx" class="w-full" />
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
        {{ t('platform.tenantProvisioning.school.submit') }}
      </Button>
    </div>
  </form>
</template>
