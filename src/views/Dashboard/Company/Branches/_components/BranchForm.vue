<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { useAuthStore } from '@/stores/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import MapPicker from '@/components/ui/MapPicker.vue';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useCompanyOptionsQuery } from '@/hooks/Company/Branches/branch.queries';
import { Loader2, Save, X } from 'lucide-vue-next';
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

const canListCompanies = computed(() => needsCompanyField.value && authStore.hasPermission('companies:read'));
const companySearch = ref('');
const companyFilters = computed<CompanyFilters>(() => ({ per_page: 20, search: companySearch.value || undefined }));
const { data: companiesData, isFetching: isFetchingCompanies } = useCompanyOptionsQuery(companyFilters, canListCompanies);
const companyOptions = computed(() => (companiesData.value?.data?.data ?? []).map((c) => ({ value: c.id, label: c.name })));

const optionalNumber = (schema: z.ZodNumber) =>
  z.preprocess(
    (value) => (value === '' || value === null || value === undefined || (typeof value === 'number' && Number.isNaN(value)) ? null : Number(value)),
    schema.nullable()
  );

const schema = computed(() => toTypedSchema(z.object({
  company_id: z.number().nullable().optional(),
  name: z.string().trim().min(1, t('companyOps.branches.form.validation.nameRequired')).max(150, t('companyOps.branches.form.validation.nameMax')),
  address: z.string().nullable().optional(),
  latitude: optionalNumber(z.number({ message: t('companyOps.branches.form.validation.latitudeNumber') }).min(-90, t('companyOps.branches.form.validation.latitudeMin')).max(90, t('companyOps.branches.form.validation.latitudeMax'))),
  longitude: optionalNumber(z.number({ message: t('companyOps.branches.form.validation.longitudeNumber') }).min(-180, t('companyOps.branches.form.validation.longitudeMin')).max(180, t('companyOps.branches.form.validation.longitudeMax'))),
  geofence_radius: optionalNumber(z.number({ message: t('companyOps.branches.form.validation.radiusNumber') }).int(t('companyOps.branches.form.validation.radiusInt')).min(1, t('companyOps.branches.form.validation.radiusMin'))),
  holiday_policy: z.enum(['AllHolidays', 'NationalHolidaysOnly', 'NoHolidays']).nullable().optional(),
}).superRefine((data, ctx) => {
  if (needsCompanyField.value && !data.company_id) {
    ctx.addIssue({ code: 'custom', path: ['company_id'], message: t('companyOps.branches.form.validation.companyRequired') });
  }
})));

interface BranchFormValues {
  company_id: number | null;
  name: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  geofence_radius: number | null;
  holiday_policy: HolidayPolicy | null;
}

const b = props.branch;
const toNumber = (value: number | string | null | undefined) => (value === null || value === undefined || value === '' ? null : Number(value));

const { handleSubmit, setFieldValue, values } = useForm<BranchFormValues>({
  validationSchema: schema,
  initialValues: {
    company_id: b?.company_id ?? null,
    name: b?.name ?? '',
    address: b?.address ?? null,
    latitude: toNumber(b?.latitude),
    longitude: toNumber(b?.longitude),
    geofence_radius: b?.geofence_radius ?? null,
    holiday_policy: b?.holiday_policy ?? null,
  },
});

const onMapSelect = ({ latitude, longitude }: MapCoordinate) => {
  setFieldValue('latitude', latitude);
  setFieldValue('longitude', longitude);
};

const onSubmit = handleSubmit((formValues) => {
  const payload: BranchFormPayload = {
    name: formValues.name.trim(),
    address: formValues.address?.trim() || null,
    latitude: formValues.latitude ?? null,
    longitude: formValues.longitude ?? null,
    geofence_radius: formValues.geofence_radius ?? null,
    holiday_policy: formValues.holiday_policy ?? null,
  };

  if (!isEdit.value) {
    const companyId = authStore.isCompanyUser ? authStore.companyId : formValues.company_id;
    if (companyId) payload.company_id = companyId;
  }

  emit('submit', payload);
});
</script>

<template>
  <form class="bg-white rounded-md border shadow-sm p-6 space-y-8" @submit.prevent="onSubmit">
    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('companyOps.branches.form.info') }}</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-if="needsCompanyField" name="company_id">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('companyOps.shared.company') }}</FormLabel>
            <FormControl v-if="canListCompanies">
              <AsyncSelect
                v-model:search="companySearch"
                :model-value="values.company_id ?? null"
                :options="companyOptions"
                :loading="isFetchingCompanies"
                :placeholder="t('companyOps.branches.form.companyPlaceholder')"
                clearable
                @update:model-value="(val) => setFieldValue('company_id', val === null ? null : Number(val))"
              />
            </FormControl>
            <FormControl v-else>
              <Input
                type="number"
                min="1"
                :placeholder="t('companyOps.branches.form.companyIdPlaceholder')"
                class="w-full"
                :model-value="values.company_id ?? ''"
                @update:model-value="(val) => setFieldValue('company_id', val === '' ? null : Number(val))"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="name">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('companyOps.branches.form.name') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t('companyOps.branches.form.namePlaceholder')" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="address">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('companyOps.branches.form.address') }}</FormLabel>
            <FormControl>
              <Textarea rows="3" :placeholder="t('companyOps.branches.form.addressPlaceholder')" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="holiday_policy">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('companyOps.branches.form.holidayPolicy') }}</FormLabel>
            <Select
              :model-value="values.holiday_policy ?? 'none'"
              @update:model-value="(val) => setFieldValue('holiday_policy', val === 'none' ? null : (String(val) as HolidayPolicy))"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue :placeholder="t('companyOps.branches.form.holidayPolicyPlaceholder')" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="none">{{ t('companyOps.branches.form.holidayPolicyNone') }}</SelectItem>
                <SelectItem v-for="opt in HOLIDAY_POLICY_OPTIONS" :key="opt.value" :value="opt.value">
                  {{ policyText(opt.value, 'label') || opt.value }}
                </SelectItem>
              </SelectContent>
            </Select>
            <p class="text-xs text-slate-500">{{ values.holiday_policy ? policyText(values.holiday_policy, 'description') : '' }}</p>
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
        :radius="values.geofence_radius"
        @select="onMapSelect"
      />

      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <FormField v-slot="{ componentField }" name="latitude">
          <FormItem>
            <FormLabel>{{ t('companyOps.branches.form.latitude') }}</FormLabel>
            <FormControl>
              <Input type="number" step="any" placeholder="-6.2088" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="longitude">
          <FormItem>
            <FormLabel>{{ t('companyOps.branches.form.longitude') }}</FormLabel>
            <FormControl>
              <Input type="number" step="any" placeholder="106.8456" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="geofence_radius">
          <FormItem>
            <FormLabel>{{ t('companyOps.branches.form.radius') }}</FormLabel>
            <FormControl>
              <Input type="number" min="1" step="1" placeholder="100" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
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
