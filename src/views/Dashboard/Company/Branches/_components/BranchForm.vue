<script setup lang="ts">
import InfoNote from '@/components/shared/InfoNote.vue';
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { useAuthStore } from '@/lib/stores/auth';
import { numericInput } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import MapPicker from '@/components/shared/MapPicker.vue';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { useCompanyOptionsQuery } from '@/hooks/Company/Branches/branch.queries';
import { Loader2, Save, X } from '@lucide/vue';
import { HOLIDAY_POLICY_OPTIONS, type Branch, type BranchFormPayload, type HolidayPolicy } from '@/types/Company/Branches/branch';
import type { MapCoordinate } from '@/types/map';
import type { CompanyFilters } from '@/types/School/Companies/company';

const props = defineProps<{
  branch?: Branch | null;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: BranchFormPayload): void;
}>();

const router = useRouter();
const { t, te } = useI18n();
const authStore = useAuthStore();

const policyText = (value: string, field: 'label' | 'description') => {
  const key = `companyOps.branches.holidayPolicy.${value}.${field}`;
  return te(key) ? t(key) : '';
};

const isEdit = computed(() => !!props.branch);
const needsCompanyField = computed(() => !isEdit.value && !authStore.isCompanyUser);
const canLoadCompanies = computed(() => needsCompanyField.value && authStore.hasPermission('companies:read'));

const companySearch = ref('');
const companyFilters = computed<CompanyFilters>(() => ({
  per_page: 20,
  partnership_status: 'Active',
  search: companySearch.value || undefined,
}));
const { data: companiesData, isFetching: isFetchingCompanies } = useCompanyOptionsQuery(companyFilters, canLoadCompanies);
const companyOptions = computed(() => (companiesData.value?.data?.data ?? [])
  .map((c) => ({ value: c.id, label: c.name })));

const schema = computed(() => z.object({
  company_id: z.number().nullable().optional(),
  name: z.string().trim().min(1, t('companyOps.branches.form.validation.nameRequired')).max(150, t('companyOps.branches.form.validation.nameMax')),
  address: z.string().nullable().optional(),
  latitude: numericInput(
    z.number({
      error: (issue) => (issue.input === undefined ? t('companyOps.branches.form.validation.latitudeRequired') : t('companyOps.branches.form.validation.latitudeNumber')),
    })
      .min(-90, t('companyOps.branches.form.validation.latitudeMin'))
      .max(90, t('companyOps.branches.form.validation.latitudeMax'))
  ),
  longitude: numericInput(
    z.number({
      error: (issue) => (issue.input === undefined ? t('companyOps.branches.form.validation.longitudeRequired') : t('companyOps.branches.form.validation.longitudeNumber')),
    })
      .min(-180, t('companyOps.branches.form.validation.longitudeMin'))
      .max(180, t('companyOps.branches.form.validation.longitudeMax'))
  ),
  geofence_radius: numericInput(
    z.number({
      error: (issue) => (issue.input === undefined ? t('companyOps.branches.form.validation.radiusRequired') : t('companyOps.branches.form.validation.radiusNumber')),
    })
      .int(t('companyOps.branches.form.validation.radiusInt'))
      .min(1, t('companyOps.branches.form.validation.radiusMin'))
  ),
  holiday_policy: z.enum(['AllHolidays', 'NationalHolidaysOnly', 'NoHolidays']),
}).superRefine((data, ctx) => {
  if (needsCompanyField.value && !data.company_id) {
    ctx.addIssue({ code: 'custom', path: ['company_id'], message: t('companyOps.branches.form.validation.companyRequired') });
  }
}));

interface BranchFormValues {
  company_id?: number | null;
  name: string;
  address?: string | null;
  latitude: number | null;
  longitude: number | null;
  geofence_radius: number | null;
  holiday_policy: HolidayPolicy;
}

const b = props.branch;
const toNumber = (value: number | string | null | undefined) => (value === null || value === undefined || value === '' ? null : Number(value));

const { handleSubmit, values } = useZodForm<BranchFormValues>({
  schema,
  initialValues: {
    company_id: b?.company_id ?? null,
    name: b?.name ?? '',
    address: b?.address ?? null,
    latitude: toNumber(b?.latitude),
    longitude: toNumber(b?.longitude),
    geofence_radius: b?.geofence_radius ?? null,
    holiday_policy: b?.holiday_policy ?? 'AllHolidays',
  },
});

const onMapSelect = ({ latitude, longitude }: MapCoordinate) => {
  values.latitude = latitude;
  values.longitude = longitude;
};

const onSubmit = handleSubmit((formValues) => {
  const payload: BranchFormPayload = {
    name: formValues.name.trim(),
    address: formValues.address?.trim() || null,
    latitude: formValues.latitude ?? null,
    longitude: formValues.longitude ?? null,
    geofence_radius: formValues.geofence_radius ?? null,
    holiday_policy: formValues.holiday_policy,
  };

  if (!isEdit.value && !authStore.isCompanyUser && formValues.company_id) {
    payload.company_id = formValues.company_id;
  }

  emit('submit', payload);
});
</script>

<template>
  <form class="bg-white rounded-md border shadow-sm p-6 space-y-8" @submit.prevent="onSubmit">
    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('companyOps.branches.form.info') }}</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div v-if="needsCompanyField" class="space-y-2 md:col-span-2">
          <Label>{{ t('companyOps.shared.company') }} <span class="text-red-500">*</span></Label>
          <AsyncSelect
            v-model:search="companySearch"
            :model-value="values.company_id ?? null"
            :options="companyOptions"
            :loading="isFetchingCompanies"
            :placeholder="t('companyOps.branches.form.companyPlaceholder')"
            clearable
            @update:model-value="(val) => (values.company_id = val === null ? null : Number(val))"
          />
        </div>

        <div class="space-y-2 md:col-span-2">
          <Label>{{ t('companyOps.branches.form.name') }} <span class="text-red-500">*</span></Label>
          <Input v-model="values.name" :placeholder="t('companyOps.branches.form.namePlaceholder')" class="w-full" />
        </div>

        <div class="space-y-2 md:col-span-2">
          <Label>{{ t('companyOps.branches.form.address') }}</Label>
          <Textarea v-model="values.address" rows="3" :placeholder="t('companyOps.branches.form.addressPlaceholder')" />
        </div>

        <div class="space-y-2 md:col-span-2">
          <Label>{{ t('companyOps.branches.form.holidayPolicy') }} <span class="text-red-500">*</span></Label>
          <Select
            :model-value="values.holiday_policy"
            @update:model-value="(val) => (values.holiday_policy = String(val) as HolidayPolicy)"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('companyOps.branches.form.holidayPolicyPlaceholder')" /></SelectTrigger>
            <SelectContent>
              <SelectItem v-for="opt in HOLIDAY_POLICY_OPTIONS" :key="opt.value" :value="opt.value">
                {{ policyText(opt.value, 'label') || opt.value }}
              </SelectItem>
            </SelectContent>
          </Select>
          <InfoNote :title="policyText(values.holiday_policy, 'description')">{{ t('companyOps.branches.form.holidayPolicyNote') }}</InfoNote>
        </div>
      </div>
    </div>

    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('companyOps.shared.locationRadius') }}</h3>

      <MapPicker
        :latitude="values.latitude"
        :longitude="values.longitude"
        :radius="values.geofence_radius"
        @select="onMapSelect"
      />

      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div class="space-y-2">
          <Label>{{ t('companyOps.branches.form.latitude') }} <span class="text-red-500">*</span></Label>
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
          <Label>{{ t('companyOps.branches.form.longitude') }} <span class="text-red-500">*</span></Label>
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
          <Label>{{ t('companyOps.branches.form.radius') }} <span class="text-red-500">*</span></Label>
          <Input
            :model-value="values.geofence_radius"
            type="number"
            min="1"
            step="1"
            placeholder="100"
            class="w-full"
            @update:model-value="(val) => (values.geofence_radius = toNumber(val))"
          />
        </div>
      </div>
    </div>

    <div class="pt-6 flex justify-end gap-3 border-t border-slate-100">
      <Button type="button" variant="outline" @click="router.push({ name: 'company.branches' })">
        <X class="w-4 h-4 " />
        {{ t('common.actions.cancel') }}
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
        <Save v-else class="w-4 h-4 " />
        {{ t('companyOps.shared.saveData') }}
      </Button>
    </div>
  </form>
</template>
