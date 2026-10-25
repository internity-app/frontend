<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useBranchesQuery, useCompanyOptionsQuery } from '@/hooks/Company/Branches/branch.queries';
import { Loader2, Save, X, Check } from 'lucide-vue-next';
import type { BranchFilters } from '@/types/Company/Branches/branch';
import type { CompanyFilters } from '@/types/School/Companies/company';
import type { Supervisor, SupervisorFormPayload } from '@/types/Company/Supervisors/supervisor';

const props = defineProps<{
  supervisor?: Supervisor | null;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: SupervisorFormPayload): void;
}>();

const router = useRouter();
const authStore = useAuthStore();
const { t } = useI18n();

const isEdit = computed(() => !!props.supervisor);
const needsCompanyField = computed(() => !isEdit.value && !authStore.isCompanyUser);
const canListCompanies = computed(() => needsCompanyField.value && authStore.hasPermission('companies:read'));
const companySearch = ref('');
const companyFilters = computed<CompanyFilters>(() => ({ per_page: 20, search: companySearch.value || undefined }));
const { data: companiesData, isFetching: isFetchingCompanies } = useCompanyOptionsQuery(companyFilters, canListCompanies);
const companyOptions = computed(() => (companiesData.value?.data?.data ?? []).map((c) => ({ value: c.id, label: c.name })));

const schema = computed(() => toTypedSchema(z.object({
  company_id: z.number().nullable().optional(),
  full_name: z.string({ required_error: t('companyAdmin.supervisors.form.validation.fullNameRequired') }).trim().min(1, t('companyAdmin.supervisors.form.validation.fullNameRequired')).max(100, t('companyAdmin.supervisors.form.validation.fullNameMax')),
  username: z.string({ required_error: t('companyAdmin.supervisors.form.validation.usernameRequired') }).trim().min(1, t('companyAdmin.supervisors.form.validation.usernameRequired')).max(50, t('companyAdmin.supervisors.form.validation.usernameMax')),
  email: z.string({ required_error: t('companyAdmin.supervisors.form.validation.emailRequired') }).trim().min(1, t('companyAdmin.supervisors.form.validation.emailRequired')).email(t('companyAdmin.supervisors.form.validation.emailInvalid')).max(100, t('companyAdmin.supervisors.form.validation.emailMax')),
  password: z.string().max(255, t('companyAdmin.supervisors.form.validation.passwordTooLong')).optional(),
  position: z.string().max(100, t('companyAdmin.supervisors.form.validation.positionMax')).nullable().optional(),
  phone: z.string().max(30, t('companyAdmin.supervisors.form.validation.phoneMax')).nullable().optional(),
  company_branch_ids: z.array(z.number()).min(1, t('companyAdmin.supervisors.form.validation.branchMin')),
}).superRefine((data, ctx) => {
  if (needsCompanyField.value && !data.company_id) {
    ctx.addIssue({ code: 'custom', path: ['company_id'], message: t('companyAdmin.supervisors.form.validation.companyRequired') });
  }
  const password = data.password ?? '';
  if (!isEdit.value && password === '') {
    ctx.addIssue({ code: 'custom', path: ['password'], message: t('companyAdmin.supervisors.form.validation.passwordRequired') });
  } else if (password !== '' && password.length < 8) {
    ctx.addIssue({ code: 'custom', path: ['password'], message: t('companyAdmin.supervisors.form.validation.passwordMin') });
  }
})));

interface SupervisorFormValues {
  company_id: number | null;
  full_name: string;
  username: string;
  email: string;
  password: string;
  position: string | null;
  phone: string | null;
  company_branch_ids: number[];
}

const s = props.supervisor;

const { handleSubmit, setFieldValue, values } = useForm<SupervisorFormValues>({
  validationSchema: schema,
  initialValues: {
    company_id: s?.company_id ?? null,
    full_name: s?.full_name ?? '',
    username: s?.username ?? '',
    email: s?.email ?? '',
    password: '',
    position: s?.position ?? null,
    phone: s?.phone_number ?? null,
    company_branch_ids: s?.company_branches.map((b) => b.id) ?? [],
  },
});

const branchCompanyId = computed(() => (authStore.isCompanyUser ? authStore.companyId : (s?.company_id ?? values.company_id)) ?? undefined);
const branchFilters = computed<BranchFilters>(() => {
  const f: BranchFilters = { per_page: 100 };
  if (!authStore.isCompanyUser && branchCompanyId.value) f.company_id = branchCompanyId.value;
  return f;
});
const canReadBranches = computed(() => authStore.hasPermission('company-branches:read'));
const canLoadBranches = computed(() => canReadBranches.value && (authStore.isCompanyUser || !!branchCompanyId.value));
const { data: branchesData, isLoading: isLoadingBranches } = useBranchesQuery(branchFilters, canLoadBranches);
const branchOptions = computed(() => branchesData.value?.data?.data ?? []);

const toggleBranch = (id: number) => {
  const current = values.company_branch_ids ?? [];
  setFieldValue('company_branch_ids', current.includes(id) ? current.filter((b) => b !== id) : [...current, id]);
};

const onSubmit = handleSubmit((formValues) => {
  const payload: SupervisorFormPayload = {
    full_name: formValues.full_name.trim(),
    username: formValues.username.trim(),
    email: formValues.email.trim(),
    position: formValues.position?.trim() || null,
    company_branch_ids: formValues.company_branch_ids,
  };

  if (formValues.password) payload.password = formValues.password;
  if (needsCompanyField.value && formValues.company_id) payload.company_id = formValues.company_id;

  emit('submit', payload);
});
</script>

<template>
  <form class="bg-white rounded-md border shadow-sm p-6 space-y-8" @submit.prevent="onSubmit">
    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('companyAdmin.supervisors.form.accountInfo') }}</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-if="needsCompanyField" name="company_id">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('companyAdmin.supervisors.form.company') }}</FormLabel>
            <FormControl v-if="canListCompanies">
              <AsyncSelect
                v-model:search="companySearch"
                :model-value="values.company_id ?? null"
                :options="companyOptions"
                :loading="isFetchingCompanies"
                :placeholder="t('companyAdmin.supervisors.form.companyPlaceholder')"
                clearable
                @update:model-value="(val) => { setFieldValue('company_id', val === null ? null : Number(val)); setFieldValue('company_branch_ids', []); }"
              />
            </FormControl>
            <FormControl v-else>
              <Input
                type="number"
                min="1"
                :placeholder="t('companyAdmin.supervisors.form.companyIdPlaceholder')"
                class="w-full"
                :model-value="values.company_id ?? ''"
                @update:model-value="(val) => setFieldValue('company_id', val === '' ? null : Number(val))"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="full_name">
          <FormItem>
            <FormLabel>{{ t('companyAdmin.supervisors.form.fullName') }}</FormLabel>
            <FormControl>
              <Input v-bind="componentField" class="w-full" :placeholder="t('companyAdmin.supervisors.form.fullNamePlaceholder')" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="username">
          <FormItem>
            <FormLabel>{{ t('companyAdmin.supervisors.form.username') }}</FormLabel>
            <FormControl>
              <Input v-bind="componentField" class="w-full" autocomplete="off" :placeholder="t('companyAdmin.supervisors.form.usernamePlaceholder')" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="email">
          <FormItem>
            <FormLabel>{{ t('companyAdmin.supervisors.form.email') }}</FormLabel>
            <FormControl>
              <Input v-bind="componentField" type="email" class="w-full" autocomplete="off" :placeholder="t('companyAdmin.supervisors.form.emailPlaceholder')" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="password">
          <FormItem>
            <FormLabel>{{ t('companyAdmin.supervisors.form.password') }}</FormLabel>
            <FormControl>
              <PasswordInput v-bind="componentField" class="w-full" autocomplete="new-password" :placeholder="t('companyAdmin.supervisors.form.passwordPlaceholder')" />
            </FormControl>
            <FormDescription v-if="isEdit">{{ t('companyAdmin.supervisors.form.passwordEditHint') }}</FormDescription>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="position">
          <FormItem>
            <FormLabel>{{ t('companyAdmin.supervisors.form.position') }}</FormLabel>
            <FormControl>
              <Input v-bind="componentField" class="w-full" :placeholder="t('companyAdmin.supervisors.form.positionPlaceholder')" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>
    </div>

    <div class="space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('companyAdmin.supervisors.form.branchesTitle') }}</h3>
      <FormField name="company_branch_ids">
        <FormItem>
          <p v-if="!canReadBranches" class="text-sm text-amber-600">{{ t('companyAdmin.supervisors.form.noBranchAccess') }}</p>
          <p v-else-if="!canLoadBranches" class="text-sm text-slate-500">{{ t('companyAdmin.supervisors.form.selectCompanyFirst') }}</p>
          <p v-else-if="isLoadingBranches" class="text-sm text-slate-500">{{ t('companyAdmin.supervisors.form.loadingBranches') }}</p>
          <p v-else-if="branchOptions.length === 0" class="text-sm text-slate-500">{{ t('companyAdmin.supervisors.form.noBranches') }}</p>
          <div v-else class="flex flex-wrap gap-2">
            <Button
              v-for="branch in branchOptions"
              :key="branch.id"
              type="button"
              size="sm"
              :variant="values.company_branch_ids?.includes(branch.id) ? 'navy' : 'outline'"
              @click="toggleBranch(branch.id)"
            >
              <Check v-if="values.company_branch_ids?.includes(branch.id)" class="w-4 h-4" />
              {{ branch.name }}
            </Button>
          </div>
          <FormDescription>{{ t('companyAdmin.supervisors.form.branchesHint') }}</FormDescription>
          <FormMessage />
        </FormItem>
      </FormField>
    </div>

    <div class="pt-2 flex justify-end gap-3">
      <Button type="button" variant="outline" @click="router.push({ name: 'company.supervisors' })">
        <X class="w-4 h-4" />
        {{ t('common.actions.cancel') }}
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
        <Save v-else class="w-4 h-4" />
        {{ isEdit ? t('companyAdmin.supervisors.form.submitEdit') : t('companyAdmin.supervisors.form.submitCreate') }}
      </Button>
    </div>
  </form>
</template>
