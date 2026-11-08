<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { DateInput } from '@/components/ui/date-input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useBranchesQuery } from '@/hooks/Company/Branches/branch.queries';
import { useAuthStore } from '@/stores/auth';
import { Loader2, Save, X } from '@lucide/vue';
import type { BranchFilters } from '@/types/Company/Branches/branch';
import {
  OVERRIDE_TYPE_OPTIONS,
  type CalendarOverride,
  type CalendarOverridePayload,
  type OverrideType,
} from '@/types/Company/CalendarOverrides/calendarOverride';

const props = defineProps<{
  override?: CalendarOverride | null;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: CalendarOverridePayload): void;
}>();

const router = useRouter();
const { t, te } = useI18n();

const typeText = (value: string, field: 'label' | 'description') => {
  const key = `companyOps.calendarOverrides.types.${value}.${field}`;
  return te(key) ? t(key) : '';
};

const branchSearch = ref('');
const branchFilters = computed<BranchFilters>(() => ({ per_page: 20, search: branchSearch.value || undefined }));
const authStore = useAuthStore();
const { data: branchesData, isFetching: isFetchingBranches } = authStore.hasPermission('company-branches:read') ? useBranchesQuery(branchFilters) : { data: ref(undefined), isFetching: ref(false) };
const branchOptions = computed(() => (branchesData.value?.data?.data ?? []).map((b) => {
  const companyName = authStore.isCompanyUser ? null : b.company?.name ?? null;
  return { value: b.id, label: companyName ? `${b.name} - ${companyName}` : b.name };
}));

const schema = computed(() => z.object({
  company_branch_id: z.number({ message: t('companyOps.calendarOverrides.form.validation.branchRequired') }).int().min(1, t('companyOps.calendarOverrides.form.validation.branchRequired')),
  start_date: z.string().min(1, t('companyOps.calendarOverrides.form.validation.startRequired')),
  end_date: z.string().min(1, t('companyOps.calendarOverrides.form.validation.endRequired')),
  override_type: z.enum(['Holiday', 'Workday'], { message: t('companyOps.calendarOverrides.form.validation.typeRequired') }),
  notes: z.string().max(500, t('companyOps.calendarOverrides.form.validation.notesMax')).nullable().optional(),
}).superRefine((data, ctx) => {
  if (data.start_date && data.end_date && data.end_date < data.start_date) {
    ctx.addIssue({ code: 'custom', path: ['end_date'], message: t('companyOps.calendarOverrides.form.validation.endBeforeStart') });
  }
}));

interface CalendarOverrideFormValues {
  company_branch_id: number | null;
  start_date: string;
  end_date: string;
  override_type: OverrideType;
  notes: string | null;
}

const o = props.override;

const { handleSubmit, setFieldValue, values } = useForm<CalendarOverrideFormValues>({
  validationSchema: schema,
  initialValues: {
    company_branch_id: o?.company_branch_id ?? null,
    start_date: o?.start_date ?? '',
    end_date: o?.end_date ?? '',
    override_type: o?.override_type ?? 'Holiday',
    notes: o?.notes ?? null,
  },
});

const onSubmit = handleSubmit((formValues) => {
  if (!formValues.company_branch_id) return;

  emit('submit', {
    company_branch_id: formValues.company_branch_id,
    start_date: formValues.start_date,
    end_date: formValues.end_date,
    override_type: formValues.override_type,
    notes: formValues.notes?.trim() || null,
  });
});
</script>

<template>
  <form class="bg-white rounded-md border shadow-sm p-6 space-y-8" @submit.prevent="onSubmit">
    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('companyOps.calendarOverrides.form.info') }}</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField name="company_branch_id">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('companyOps.shared.branch') }}</FormLabel>
            <FormControl>
              <AsyncSelect
                v-model:search="branchSearch"
                :model-value="values.company_branch_id ?? null"
                :options="branchOptions"
                :selected-label="props.override?.branch_name"
                :loading="isFetchingBranches"
                :placeholder="t('companyOps.shared.selectBranch')"
                @update:model-value="(val) => setFieldValue('company_branch_id', val === null ? null : Number(val))"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="start_date">
          <FormItem>
            <FormLabel>{{ t('companyOps.calendarOverrides.form.startDate') }}</FormLabel>
            <FormControl>
              <DateInput class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="end_date">
          <FormItem>
            <FormLabel>{{ t('companyOps.calendarOverrides.form.endDate') }}</FormLabel>
            <FormControl>
              <DateInput class="w-full" :min="values.start_date || undefined" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="override_type">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('companyOps.calendarOverrides.form.type') }}</FormLabel>
            <Select
              :model-value="values.override_type"
              @update:model-value="(val) => setFieldValue('override_type', String(val) as OverrideType)"
            >
              <FormControl>
                <SelectTrigger class="w-full"><SelectValue :placeholder="t('companyOps.calendarOverrides.form.typePlaceholder')" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="opt in OVERRIDE_TYPE_OPTIONS" :key="opt.value" :value="opt.value">
                  {{ typeText(opt.value, 'label') || opt.value }}
                </SelectItem>
              </SelectContent>
            </Select>
            <p class="text-xs text-slate-500">{{ typeText(values.override_type, 'description') }}</p>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="notes">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('companyOps.calendarOverrides.form.notes') }}</FormLabel>
            <FormControl>
              <Textarea rows="3" :placeholder="t('companyOps.calendarOverrides.form.notesPlaceholder')" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <div class="pt-6 flex justify-end gap-3 border-t border-slate-100">
      <Button type="button" variant="outline" @click="router.push({ name: 'company.calendar-overrides' })">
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
