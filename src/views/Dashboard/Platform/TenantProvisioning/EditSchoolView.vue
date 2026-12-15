<script setup lang="ts">
import { computed, defineAsyncComponent, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import * as z from 'zod';
import { School, Save, Loader2, X } from '@lucide/vue';
import { useZodForm } from '@/composables/Common/useZodForm';
import { nullableNumericInput as optionalNumber } from '@/lib/utils';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import TimezoneSelect from '@/components/shared/TimezoneSelect.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { SCHOOL_DEFAULT_TIMEZONE } from '@/types/School/Profile/schoolProfile';
import { usePlatformSchoolDetailQuery } from '@/hooks/Platform/TenantProvisioning/tenantProvisioning.queries';
import { useUpdatePlatformSchoolMutation } from '@/hooks/Platform/TenantProvisioning/tenantProvisioning.mutations';
import type { UpdatePlatformSchoolPayload } from '@/types/Platform/TenantProvisioning/tenantProvisioning';
import type { MapCoordinate } from '@/types/map';

const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const MapPicker = defineAsyncComponent(() => import('@/components/shared/MapPicker.vue'));
const schoolId = computed(() => Number(route.params.id));

const schema = computed(() => z.object({
  name: z.string().trim().min(1, t('platform.tenantProvisioning.school.validation.nameRequired')).max(150, t('platform.tenantProvisioning.school.validation.nameMax')),
  npsn: z.string().trim().min(1, t('platform.tenantProvisioning.school.validation.npsnRequired')).max(50, t('platform.tenantProvisioning.school.validation.npsnMax')),
  address: z.string().nullable().optional(),
  latitude: optionalNumber(z.number({ message: t('platform.tenantProvisioning.common.validation.latitudeNumber') }).min(-90, t('platform.tenantProvisioning.common.validation.latitudeMin')).max(90, t('platform.tenantProvisioning.common.validation.latitudeMax'))),
  longitude: optionalNumber(z.number({ message: t('platform.tenantProvisioning.common.validation.longitudeNumber') }).min(-180, t('platform.tenantProvisioning.common.validation.longitudeMin')).max(180, t('platform.tenantProvisioning.common.validation.longitudeMax'))),
  geofence_radius: optionalNumber(z.number({ message: t('platform.tenantProvisioning.common.validation.radiusNumber') }).int(t('platform.tenantProvisioning.common.validation.radiusInteger')).min(10, t('platform.tenantProvisioning.common.validation.radiusMin')).max(1000, t('platform.tenantProvisioning.common.validation.radiusMax'))),
  timezone: z.string().min(1),
}));

interface EditSchoolValues {
  name: string;
  npsn: string;
  address?: string | null;
  latitude: number | null;
  longitude: number | null;
  geofence_radius: number | null;
  timezone: string;
}

const toNumber = (value: number | string | null | undefined) => (value === null || value === undefined || value === '' ? null : Number(value));

const { handleSubmit, resetForm, values } = useZodForm<EditSchoolValues>({
  schema,
  initialValues: {
    name: '',
    npsn: '',
    address: null,
    latitude: null,
    longitude: null,
    geofence_radius: null,
    timezone: SCHOOL_DEFAULT_TIMEZONE,
  },
});

const { data: detailData, isLoading } = usePlatformSchoolDetailQuery(schoolId);
const { mutate: updateSchool, isPending } = useUpdatePlatformSchoolMutation();

watch(detailData, (newVal) => {
  if (newVal?.data) {
    const item = newVal.data;
    resetForm({
      values: {
        name: item.name,
        npsn: item.npsn,
        address: item.address ?? null,
        latitude: item.latitude ?? null,
        longitude: item.longitude ?? null,
        geofence_radius: item.geofence_radius ?? null,
        timezone: item.timezone || SCHOOL_DEFAULT_TIMEZONE,
      },
    });
  }
}, { immediate: true });

const onMapSelect = ({ latitude, longitude }: MapCoordinate) => {
  values.latitude = latitude;
  values.longitude = longitude;
};

const onSubmit = handleSubmit((formValues) => {
  const payload: UpdatePlatformSchoolPayload = {
    name: formValues.name.trim(),
    npsn: formValues.npsn.trim(),
    address: formValues.address?.trim() || null,
    latitude: formValues.latitude ?? null,
    longitude: formValues.longitude ?? null,
    geofence_radius: formValues.geofence_radius ?? null,
    timezone: formValues.timezone,
  };

  updateSchool({ id: schoolId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'platform.schools' });
    },
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('platform.tenantProvisioning.editSchool.title')"
      :subtitle="t('platform.tenantProvisioning.editSchool.subtitle')"
      back-url="/dashboard/platform/schools"
      :icon="School"
    />

    <div v-if="isLoading" class="flex justify-center p-12">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <form v-else class="bg-white rounded-md border shadow-sm p-6 space-y-6" @submit.prevent="onSubmit">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="space-y-2">
          <Label>{{ t('platform.tenantProvisioning.school.nameLabel') }} <span class="text-red-500">*</span></Label>
          <Input v-model="values.name" :placeholder="t('platform.tenantProvisioning.school.namePlaceholder')" class="w-full" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('platform.tenantProvisioning.school.npsnLabel') }} <span class="text-red-500">*</span></Label>
          <Input v-model="values.npsn" :placeholder="t('platform.tenantProvisioning.school.npsnPlaceholder')" class="w-full" />
        </div>

        <div class="space-y-2 md:col-span-2">
          <Label>{{ t('platform.tenantProvisioning.common.addressLabel') }}</Label>
          <Textarea
            :model-value="values.address ?? ''"
            rows="3"
            @update:model-value="(val) => (values.address = String(val ?? ''))"
          />
        </div>

        <div class="space-y-2">
          <Label>{{ t('platform.tenantProvisioning.common.timezoneLabel') }}</Label>
          <TimezoneSelect v-model="values.timezone" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('platform.tenantProvisioning.common.radiusLabel') }}</Label>
          <Input
            type="number"
            :model-value="values.geofence_radius ?? ''"
            @update:model-value="(val) => (values.geofence_radius = toNumber(val))"
          />
        </div>

        <div class="space-y-2">
          <Label>{{ t('platform.tenantProvisioning.common.latitudeLabel') }}</Label>
          <Input
            type="number"
            step="any"
            :model-value="values.latitude ?? ''"
            @update:model-value="(val) => (values.latitude = toNumber(val))"
          />
        </div>

        <div class="space-y-2">
          <Label>{{ t('platform.tenantProvisioning.common.longitudeLabel') }}</Label>
          <Input
            type="number"
            step="any"
            :model-value="values.longitude ?? ''"
            @update:model-value="(val) => (values.longitude = toNumber(val))"
          />
        </div>

        <div class="md:col-span-2">
          <MapPicker
            :latitude="values.latitude"
            :longitude="values.longitude"
            :radius="values.geofence_radius ?? 50"
            @update:coordinate="onMapSelect"
          />
        </div>
      </div>

      <div class="flex justify-end gap-3 pt-4 border-t">
        <Button type="button" variant="outline" @click="router.push({ name: 'platform.schools' })">
          <X class="w-4 h-4" />
          {{ t('common.actions.cancel') }}
        </Button>
        <Button type="submit" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <Save v-else class="w-4 h-4" />
          {{ t('platform.tenantProvisioning.editSchool.submit') }}
        </Button>
      </div>
    </form>
  </div>
</template>
