<script setup lang="ts">
import { watch, computed, ref, type Component } from 'vue';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { useAuthStore } from '@/lib/stores/auth';
import PageHeader from '@/components/shared/PageHeader.vue';
import PageTabs from '@/components/shared/PageTabs.vue';
import MapPicker from '@/components/shared/MapPicker.vue';
import SettingsPanel from '@/components/shared/SettingsPanel.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Building2, SlidersHorizontal, Save, Loader2 } from '@lucide/vue';
import { useSchoolProfileQuery } from '@/hooks/School/Profile/schoolProfile.queries';
import { useUpdateSchoolProfileMutation } from '@/hooks/School/Profile/schoolProfile.mutations';
import { useSchoolSettingsQuery } from '@/hooks/School/Settings/schoolSetting.queries';
import { useUpdateSchoolSettingMutation } from '@/hooks/School/Settings/schoolSetting.mutations';
import TimezoneSelect from '@/components/shared/TimezoneSelect.vue';
import { SCHOOL_DEFAULT_TIMEZONE } from '@/types/School/Profile/schoolProfile';
import type { UpdateSchoolProfilePayload } from '@/types/School/Profile/schoolProfile';
import type { SettingKey, UpdateSettingPayload } from '@/types/Common/setting';
import type { MapCoordinate } from '@/types/map';

const { t } = useI18n();
const authStore = useAuthStore();
const canUpdate = computed(() => authStore.hasPermission('school-profile:update'));

type ProfileTabKey = 'profile' | 'settings';
const activeTab = ref<ProfileTabKey>('profile');

const tabs = computed<Array<{ key: ProfileTabKey; label: string; icon: Component }>>(() => [
  { key: 'profile', label: t('schoolAcademic.profile.tabs.profile'), icon: Building2 },
  { key: 'settings', label: t('schoolAcademic.profile.tabs.settings'), icon: SlidersHorizontal },
]);

const { data, isLoading } = useSchoolProfileQuery();
const { mutate: updateProfile, isPending } = useUpdateSchoolProfileMutation();
const { data: settingsData, isLoading: isLoadingSettings } = useSchoolSettingsQuery();
const { mutate: updateSetting } = useUpdateSchoolSettingMutation();
const savingSettingKeys = ref<SettingKey[]>([]);

const handleSaveSetting = ({ key, data: payload }: { key: SettingKey; data: UpdateSettingPayload }) => {
  if (!savingSettingKeys.value.includes(key)) savingSettingKeys.value = [...savingSettingKeys.value, key];
  updateSetting(
    { key, payload },
    { onSettled: () => { savingSettingKeys.value = savingSettingKeys.value.filter((item) => item !== key); } },
  );
};

const optionalNumber = (message: string, schema: z.ZodNumber) => z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
  schema.nullable()
).refine((v) => v === null || !Number.isNaN(v), message);

const schema = computed(() => z.object({
  npsn: z.string({ error: t('schoolAcademic.profile.validation.npsnRequired') }).trim().min(1, t('schoolAcademic.profile.validation.npsnRequired')).max(50, t('schoolAcademic.profile.validation.npsnMax')),
  name: z.string({ error: t('schoolAcademic.profile.validation.nameRequired') }).trim().min(1, t('schoolAcademic.profile.validation.nameRequired')).max(150, t('schoolAcademic.profile.validation.nameMax')),
  address: z.string().nullable().optional().transform((v) => (v && v.trim() !== '' ? v.trim() : null)),
  latitude: optionalNumber(t('schoolAcademic.profile.validation.latitudeNumber'), z.number({ error: t('schoolAcademic.profile.validation.latitudeNumber') }).min(-90, t('schoolAcademic.profile.validation.latitudeMin')).max(90, t('schoolAcademic.profile.validation.latitudeMax'))),
  longitude: optionalNumber(t('schoolAcademic.profile.validation.longitudeNumber'), z.number({ error: t('schoolAcademic.profile.validation.longitudeNumber') }).min(-180, t('schoolAcademic.profile.validation.longitudeMin')).max(180, t('schoolAcademic.profile.validation.longitudeMax'))),
  geofence_radius: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? undefined : Number(v)),
    z.number({
      error: (issue) => (issue.input === undefined
        ? t('schoolAcademic.profile.validation.radiusRequired')
        : t('schoolAcademic.profile.validation.radiusNumber')),
    })
      .int(t('schoolAcademic.profile.validation.radiusInt'))
      .min(10, t('schoolAcademic.profile.validation.radiusMin'))
      .max(1000, t('schoolAcademic.profile.validation.radiusMax'))
  ),
  timezone: z.string({ error: t('schoolAcademic.profile.validation.timezoneRequired') }).min(1, t('schoolAcademic.profile.validation.timezoneRequired')),
}));

const { handleSubmit, resetForm, values } = useZodForm({
  schema,
  initialValues: {
    npsn: '',
    name: '',
    address: '',
    latitude: null,
    longitude: null,
    geofence_radius: 50,
    timezone: SCHOOL_DEFAULT_TIMEZONE
  }
});

watch(() => data.value?.data, (profile) => {
  if (profile) {
    resetForm({
      values: {
        npsn: profile.npsn || '',
        name: profile.name || '',
        address: profile.address || '',
        latitude: profile.latitude,
        longitude: profile.longitude,
        geofence_radius: profile.geofence_radius ?? 50,
        timezone: profile.timezone ?? SCHOOL_DEFAULT_TIMEZONE
      }
    });
  }
}, { immediate: true });

const toMapValue = (value: unknown): number | string | null =>
  typeof value === 'number' || typeof value === 'string' ? value : null;

const onMapSelect = ({ latitude, longitude }: MapCoordinate) => {
  values.latitude = latitude;
  values.longitude = longitude;
};

const onSubmit = handleSubmit((formValues) => {
  const payload: UpdateSchoolProfilePayload = formValues;
  updateProfile(payload);
});
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('schoolAcademic.profile.title')"
      :subtitle="t('schoolAcademic.profile.subtitle')"
      :icon="Building2"
    />

    <PageTabs v-model="activeTab" :tabs="tabs" variant="pill" />

    <!-- Tab 1: Profil & Lokasi Sekolah -->
    <div v-show="activeTab === 'profile'" class="space-y-6">
      <div v-if="isLoading" class="flex justify-center py-12">
        <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-internity"></div>
      </div>

      <form v-else @submit.prevent="onSubmit" class="space-y-6">
        <div class="bg-white border border-slate-200 rounded-lg shadow-sm p-6 space-y-5">
          <h3 class="text-base font-bold text-navy-internity">{{ t('schoolAcademic.profile.schoolInfo') }}</h3>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div class="space-y-2">
              <Label>{{ t('schoolAcademic.profile.form.npsn') }}</Label>
              <Input v-model="values.npsn" :placeholder="t('schoolAcademic.profile.form.npsnPlaceholder')" :disabled="!canUpdate" />
            </div>
            <div class="space-y-2">
              <Label>{{ t('schoolAcademic.profile.form.name') }}</Label>
              <Input v-model="values.name" :placeholder="t('schoolAcademic.profile.form.namePlaceholder')" :disabled="!canUpdate" />
            </div>
          </div>

          <div class="space-y-2">
            <Label>{{ t('schoolAcademic.profile.form.address') }}</Label>
            <Input v-model="values.address" :placeholder="t('schoolAcademic.profile.form.addressPlaceholder')" :disabled="!canUpdate" />
          </div>
        </div>

        <div class="bg-white border border-slate-200 rounded-lg shadow-sm p-6 space-y-5">
          <h3 class="text-base font-bold text-navy-internity">{{ t('schoolAcademic.profile.geoSection') }}</h3>

          <MapPicker
            :latitude="toMapValue(values.latitude)"
            :longitude="toMapValue(values.longitude)"
            :radius="toMapValue(values.geofence_radius)"
            :readonly="!canUpdate"
            @select="onMapSelect"
          />

          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div class="space-y-2">
              <Label>{{ t('schoolAcademic.profile.form.latitude') }}</Label>
              <Input v-model="values.latitude" type="number" step="any" placeholder="-6.xxxxxx" :disabled="!canUpdate" />
            </div>
            <div class="space-y-2">
              <Label>{{ t('schoolAcademic.profile.form.longitude') }}</Label>
              <Input v-model="values.longitude" type="number" step="any" placeholder="106.xxxxxx" :disabled="!canUpdate" />
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div class="space-y-2">
              <Label>{{ t('schoolAcademic.profile.form.radius') }} <span class="text-red-500">*</span></Label>
              <Input v-model="values.geofence_radius" type="number" min="10" max="1000" placeholder="50" :disabled="!canUpdate" />
              <p class="text-xs text-slate-500">{{ t('schoolAcademic.profile.form.radiusHint') }}</p>
            </div>

            <div class="space-y-2">
              <Label>{{ t('schoolAcademic.profile.form.timezone') }} <span class="text-red-500">*</span></Label>
              <TimezoneSelect v-model="values.timezone" :disabled="!canUpdate" />
              <p class="text-xs text-slate-500">{{ t('schoolAcademic.profile.form.timezoneHint') }}</p>
            </div>
          </div>
        </div>

        <div v-if="canUpdate" class="flex justify-end">
          <Button type="submit" variant="navy" :disabled="isPending">
            <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
            <Save v-else class="w-4 h-4" />
            {{ t('schoolAcademic.profile.submit') }}
          </Button>
        </div>
      </form>
    </div>

    <!-- Tab 2: Aturan Operasional PKL -->
    <div v-show="activeTab === 'settings'">
      <SettingsPanel
        scope="school"
        :settings="settingsData?.data ?? []"
        :is-loading="isLoadingSettings"
        :can-update="canUpdate"
        :saving-keys="savingSettingKeys"
        @save="handleSaveSetting"
      />
    </div>
  </div>
</template>
