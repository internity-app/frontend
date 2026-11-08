<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import * as z from 'zod';
import { numericInput } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import MapPicker from '@/components/ui/MapPicker.vue';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useBranchesQuery } from '@/hooks/Company/Branches/branch.queries';
import { useAuthStore } from '@/stores/auth';
import { Loader2, Save, X } from '@lucide/vue';
import type { Geofence, GeofenceFormPayload } from '@/types/Company/Geofences/geofence';
import type { BranchFilters } from '@/types/Company/Branches/branch';
import type { MapCoordinate } from '@/types/map';

const props = defineProps<{
  geofence?: Geofence | null;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: GeofenceFormPayload): void;
}>();

const router = useRouter();
const route = useRoute();
const { t } = useI18n();

const isEdit = computed(() => !!props.geofence);

const branchSearch = ref('');
const branchFilters = computed<BranchFilters>(() => ({ page: 1, per_page: 20, search: branchSearch.value || undefined }));
const authStore = useAuthStore();
const { data: branchesData, isFetching: isFetchingBranches } = authStore.hasPermission('company-branches:read') ? useBranchesQuery(branchFilters) : { data: ref(undefined), isFetching: ref(false) };
const branchOptions = computed(() => (branchesData.value?.data?.data ?? []).map((b) => {
  const companyName = authStore.isCompanyUser ? null : b.company?.name ?? null;
  return { value: b.id, label: companyName ? `${b.name} - ${companyName}` : b.name };
}));

const schema = computed(() => z.object({
  company_branch_id: z.number({ message: t('companyOps.geofences.form.validation.branchRequired') }).min(1, t('companyOps.geofences.form.validation.branchRequired')),
  name: z.string().trim().max(100, t('companyOps.geofences.form.validation.nameMax')).nullable().optional(),
  latitude: numericInput(z.number({ message: t('companyOps.geofences.form.validation.latitudeRequired') }).min(-90, t('companyOps.geofences.form.validation.latitudeMin')).max(90, t('companyOps.geofences.form.validation.latitudeMax'))),
  longitude: numericInput(z.number({ message: t('companyOps.geofences.form.validation.longitudeRequired') }).min(-180, t('companyOps.geofences.form.validation.longitudeMin')).max(180, t('companyOps.geofences.form.validation.longitudeMax'))),
  radius_meter: numericInput(z.number({ message: t('companyOps.geofences.form.validation.radiusRequired') }).int(t('companyOps.geofences.form.validation.radiusInt')).min(1, t('companyOps.geofences.form.validation.radiusMin'))),
  is_active: z.boolean().optional(),
}));

interface GeofenceFormValues {
  company_branch_id: number;
  name: string | null;
  latitude: number;
  longitude: number;
  radius_meter: number;
  is_active: boolean;
}

const presetBranch = Number(route.query.branch);
const g = props.geofence;

const { handleSubmit, setFieldValue, values } = useForm<GeofenceFormValues>({
  validationSchema: schema,
  initialValues: {
    company_branch_id: g?.company_branch_id ?? (Number.isFinite(presetBranch) && presetBranch > 0 ? presetBranch : 0),
    name: g?.name ?? null,
    latitude: g ? Number(g.latitude) : undefined,
    longitude: g ? Number(g.longitude) : undefined,
    radius_meter: g?.radius_meter ?? 100,
    is_active: g?.is_active ?? true,
  },
});

const onMapSelect = ({ latitude, longitude }: MapCoordinate) => {
  setFieldValue('latitude', latitude);
  setFieldValue('longitude', longitude);
};

const onSubmit = handleSubmit((formValues) => {
  emit('submit', {
    company_branch_id: formValues.company_branch_id,
    name: formValues.name?.trim() || null,
    latitude: formValues.latitude,
    longitude: formValues.longitude,
    radius_meter: formValues.radius_meter,
    is_active: formValues.is_active,
  });
});
</script>

<template>
  <form class="bg-white rounded-md border shadow-sm p-6 space-y-8" @submit.prevent="onSubmit">
    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('companyOps.geofences.form.info') }}</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField name="company_branch_id">
          <FormItem>
            <FormLabel>{{ t('companyOps.shared.branch') }}</FormLabel>
            <FormControl>
              <AsyncSelect
                v-model:search="branchSearch"
                :model-value="values.company_branch_id || null"
                :options="branchOptions"
                :selected-label="props.geofence?.company_branch?.name"
                :loading="isFetchingBranches"
                :placeholder="t('companyOps.shared.selectBranch')"
                @update:model-value="(val) => setFieldValue('company_branch_id', val === null ? 0 : Number(val))"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="name">
          <FormItem>
            <FormLabel>{{ t('companyOps.geofences.form.areaName') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t('companyOps.geofences.form.areaNamePlaceholder')" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('companyOps.shared.locationRadius') }}</h3>

      <MapPicker
        :latitude="values.latitude"
        :longitude="values.longitude"
        :radius="values.radius_meter"
        @select="onMapSelect"
      />

      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <FormField v-slot="{ componentField }" name="latitude">
          <FormItem>
            <FormLabel>{{ t('companyOps.geofences.form.latitude') }}</FormLabel>
            <FormControl>
              <Input type="number" step="any" placeholder="-6.2088" class="w-full" v-bind="componentField" @update:model-value="(v) => componentField.onInput(v === '' ? undefined : Number(v))" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="longitude">
          <FormItem>
            <FormLabel>{{ t('companyOps.geofences.form.longitude') }}</FormLabel>
            <FormControl>
              <Input type="number" step="any" placeholder="106.8456" class="w-full" v-bind="componentField" @update:model-value="(v) => componentField.onInput(v === '' ? undefined : Number(v))" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="radius_meter">
          <FormItem>
            <FormLabel>{{ t('companyOps.geofences.form.radius') }}</FormLabel>
            <FormControl>
              <Input type="number" min="1" step="1" placeholder="100" class="w-full" v-bind="componentField" @update:model-value="(v) => componentField.onInput(v === '' ? undefined : Number(v))" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <div class="flex items-center gap-2">
        <input
          id="geofence-active"
          type="checkbox"
          :checked="values.is_active"
          class="h-4 w-4 rounded border-slate-300 text-teal-internity focus:ring-teal-internity"
          @change="(e) => setFieldValue('is_active', (e.target as HTMLInputElement).checked)"
        />
        <label for="geofence-active" class="text-sm font-medium cursor-pointer">{{ t('companyOps.geofences.form.activeLabel') }}</label>
      </div>
    </div>

    <div class="pt-6 flex justify-end gap-3 border-t border-slate-100">
      <Button type="button" variant="outline" @click="router.push({ name: 'company.geofences' })">
        <X class="w-4 h-4 " />
        {{ t('common.actions.cancel') }}
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
        <Save v-else class="w-4 h-4 " />
        {{ isEdit ? t('companyOps.geofences.form.saveChanges') : t('companyOps.shared.saveData') }}
      </Button>
    </div>
  </form>
</template>
