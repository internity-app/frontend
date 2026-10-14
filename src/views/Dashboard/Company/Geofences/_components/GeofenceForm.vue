<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import MapPicker from '@/components/ui/MapPicker.vue';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useAuthStore } from '@/stores/auth';
import { useBranchesQuery } from '@/hooks/Company/Branches/branch.queries';
import { Loader2, Save, X } from 'lucide-vue-next';
import type { Geofence, GeofenceFormPayload } from '@/types/Company/Geofences/geofence';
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

const branchFilters = computed(() => ({ page: 1, per_page: 100 }));
const authStore = useAuthStore();
const canReadBranches = computed(() => authStore.hasPermission('company-branches:read'));
const { data: branchesData, isLoading: isLoadingBranches } = useBranchesQuery(branchFilters, canReadBranches);
const branchOptions = computed(() => branchesData.value?.data?.data ?? []);

const schema = computed(() => toTypedSchema(z.object({
  company_branch_id: z.number({ message: t('companyOps.geofences.form.validation.branchRequired') }).min(1, t('companyOps.geofences.form.validation.branchRequired')),
  name: z.string().trim().max(100, t('companyOps.geofences.form.validation.nameMax')).nullable().optional(),
  latitude: z.number({ message: t('companyOps.geofences.form.validation.latitudeRequired') }).min(-90, t('companyOps.geofences.form.validation.latitudeMin')).max(90, t('companyOps.geofences.form.validation.latitudeMax')),
  longitude: z.number({ message: t('companyOps.geofences.form.validation.longitudeRequired') }).min(-180, t('companyOps.geofences.form.validation.longitudeMin')).max(180, t('companyOps.geofences.form.validation.longitudeMax')),
  radius_meter: z.number({ message: t('companyOps.geofences.form.validation.radiusRequired') }).int(t('companyOps.geofences.form.validation.radiusInt')).min(1, t('companyOps.geofences.form.validation.radiusMin')),
  is_active: z.boolean().optional(),
})));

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
    latitude: g ? Number(g.latitude) : (undefined as unknown as number),
    longitude: g ? Number(g.longitude) : (undefined as unknown as number),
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

const toStr = (value: number | null | undefined) => (value ? String(value) : undefined);
</script>

<template>
  <form class="bg-white rounded-md border shadow-sm p-6 space-y-8" @submit.prevent="onSubmit">
    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('companyOps.geofences.form.info') }}</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField name="company_branch_id">
          <FormItem>
            <FormLabel>{{ t('companyOps.shared.branch') }}</FormLabel>
            <Select
              :model-value="toStr(values.company_branch_id)"
              :disabled="isLoadingBranches"
              @update:model-value="(val) => setFieldValue('company_branch_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue :placeholder="isLoadingBranches ? t('companyOps.geofences.form.loadingBranches') : t('companyOps.shared.selectBranch')" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="branch in branchOptions" :key="branch.id" :value="String(branch.id)">
                  {{ branch.name }}
                </SelectItem>
              </SelectContent>
            </Select>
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
