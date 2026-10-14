<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import {
  FormControl, FormField, FormItem, FormLabel, FormMessage
} from '@/components/ui/form';
import { useUserFormOptionsQuery } from '@/hooks/System/Users/user.queries';
import { useCreateUserMutation } from '@/hooks/System/Users/user.mutations';
import { useBranchesQuery } from '@/hooks/Company/Branches/branch.queries';
import { useAuthStore } from '@/stores/auth';
import { Users, Loader2, Save, X, Check } from 'lucide-vue-next';
import type { StoreUserPayload } from '@/types/System/Users/user';
import type { BranchFilters } from '@/types/Company/Branches/branch';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';

const router = useRouter();
const { t } = useI18n();

const { data: formOptions, isLoading: isOptionsLoading } = useUserFormOptionsQuery();
const { mutate: createUser, isPending } = useCreateUserMutation();

const roleTypeOf = (roleId: number | undefined | null) =>
  formOptions.value?.data?.roles?.find(r => r.id === roleId)?.role_type ?? null;

const roleNameOf = (roleId: number | undefined | null) =>
  formOptions.value?.data?.roles?.find(r => r.id === roleId)?.name.toLowerCase() ?? '';

const isHomeroomRole = (roleId: number | undefined | null) =>
  roleTypeOf(roleId) === 'school' && roleNameOf(roleId).includes('wali kelas');
const isHeadOfMajorRole = (roleId: number | undefined | null) => {
  const name = roleNameOf(roleId);
  return roleTypeOf(roleId) === 'school' && (name.includes('kaprog') || name.includes('kaprodi') || name.includes('ketua jurusan'));
};
const isCompanyAdminRole = (roleId: number | undefined | null) =>
  roleTypeOf(roleId) === 'company' && roleNameOf(roleId).includes('admin');

const formSchema = computed(() => toTypedSchema(z.object({
  username: z.string().trim().min(1, t('system.users.validation.usernameRequired')).max(50, t('system.users.validation.usernameMax')),
  full_name: z.string().trim().min(1, t('system.users.validation.fullNameRequired')).max(100, t('system.users.validation.fullNameMax')),
  email: z.string().trim().min(1, t('system.users.validation.emailRequired')).email(t('system.users.validation.emailInvalid')).max(100, t('system.users.validation.emailMax')),
  phone_number: z.string().max(20, t('system.users.validation.phoneMax')).optional().nullable(),
  password: z.string().min(1, t('system.users.validation.passwordRequired')).min(8, t('system.users.validation.passwordMin')),
  role_id: z.number({ required_error: t('system.users.validation.roleRequired'), invalid_type_error: t('system.users.validation.roleRequired') }),

  nis: z.string().max(50, t('system.users.validation.nisMax')).optional().nullable(),
  nip: z.string().max(50, t('system.users.validation.nipMax')).optional().nullable(),
  class_id: z.number().optional().nullable(),
  major_id: z.number().optional().nullable(),
  company_id: z.number().optional().nullable(),
  company_branch_ids: z.array(z.number()).optional(),
  position: z.string().max(100, t('system.users.validation.positionMax')).optional().nullable(),
}).superRefine((data, ctx) => {
  const type = roleTypeOf(data.role_id);
  if (type === 'student') {
    if (!data.nis?.trim()) ctx.addIssue({ code: 'custom', path: ['nis'], message: t('system.users.validation.nisRequiredStudent') });
    if (!data.class_id) ctx.addIssue({ code: 'custom', path: ['class_id'], message: t('system.users.validation.classRequiredStudent') });
  } else if (type === 'school') {
    if (!data.nip?.trim()) ctx.addIssue({ code: 'custom', path: ['nip'], message: t('system.users.validation.nipRequiredSchool') });
    if (isHomeroomRole(data.role_id) && !data.class_id) ctx.addIssue({ code: 'custom', path: ['class_id'], message: t('system.users.validation.classRequiredHomeroom') });
    if (isHeadOfMajorRole(data.role_id) && !data.major_id) ctx.addIssue({ code: 'custom', path: ['major_id'], message: t('system.users.validation.majorRequiredHead') });
  } else if (type === 'company') {
    if (!data.company_id) ctx.addIssue({ code: 'custom', path: ['company_id'], message: t('system.users.validation.companyRequired') });
  }
})));

const form = useForm({
  validationSchema: formSchema,
  initialValues: {
    username: '',
    full_name: '',
    email: '',
    phone_number: '',
    password: '',
  },
});

const selectedRoleType = computed(() => roleTypeOf(form.values.role_id));
const isStudent = computed(() => selectedRoleType.value === 'student');
const isSchool = computed(() => selectedRoleType.value === 'school');
const isCompany = computed(() => selectedRoleType.value === 'company');
const isHomeroom = computed(() => isHomeroomRole(form.values.role_id));
const isHeadOfMajor = computed(() => isHeadOfMajorRole(form.values.role_id));
const isCompanyAdmin = computed(() => isCompanyAdminRole(form.values.role_id));

const classMajorName = computed(() => {
  const cls = formOptions.value?.data?.classes?.find(c => c.id === form.values.class_id);
  return formOptions.value?.data?.majors?.find(m => m.id === cls?.major_id)?.name ?? '-';
});

const branchFilters = computed<BranchFilters>(() => ({ per_page: 100, company_id: form.values.company_id ?? undefined }));
const authStore = useAuthStore();
const canReadBranches = computed(() => authStore.hasPermission('company-branches:read'));
const canLoadBranches = computed(() => canReadBranches.value && isCompany.value && !isCompanyAdmin.value && !!form.values.company_id);
const { data: branchesData, isLoading: isLoadingBranches } = useBranchesQuery(branchFilters, canLoadBranches);
const branchOptions = computed(() => branchesData.value?.data?.data ?? []);

const toggleBranch = (id: number) => {
  const current = form.values.company_branch_ids ?? [];
  form.setFieldValue('company_branch_ids', current.includes(id) ? current.filter((b) => b !== id) : [...current, id]);
};

watch(() => form.values.role_id, () => {
  form.setFieldValue('nis', null);
  form.setFieldValue('nip', null);
  form.setFieldValue('class_id', null);
  form.setFieldValue('major_id', null);
  form.setFieldValue('company_id', null);
  form.setFieldValue('company_branch_ids', []);
  form.setFieldValue('position', null);
});

const onSubmit = form.handleSubmit((values) => {
  const payload: StoreUserPayload = {
    username: values.username,
    full_name: values.full_name,
    email: values.email,
    password: values.password,
    phone_number: values.phone_number || undefined,
    role_ids: [values.role_id],
  };

  if (isStudent.value) {
    payload.nis = values.nis?.trim() || undefined;
    payload.class_id = values.class_id || undefined;
  } else if (isSchool.value) {
    payload.nip = values.nip?.trim() || undefined;
    if (isHomeroom.value) payload.class_id = values.class_id || undefined;
    if (isHeadOfMajor.value) payload.major_id = values.major_id || undefined;
  } else if (isCompany.value) {
    payload.company_id = values.company_id || undefined;
    payload.position = values.position?.trim() || undefined;
    if (!isCompanyAdmin.value && canReadBranches.value) payload.company_branch_ids = values.company_branch_ids ?? [];
  }

  createUser(payload, {
    onSuccess: () => {
      router.push({ name: 'system.users.index' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full pb-10">
    <SubpageHeader
      :title="t('system.users.create.title')"
      :subtitle="t('system.users.create.subtitle')"
      backUrl="/dashboard/system/users"
      :icon="Users"
    />

    <div v-if="isOptionsLoading" class="flex justify-center p-12">
      <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-internity"></div>
    </div>

    <div v-else class="w-full space-y-6">
      <div class="bg-blue-50/50 rounded-md border border-blue-100 p-4 text-sm text-blue-800 w-full">
        <h4 class="font-bold mb-1 text-blue-900">{{ t('system.users.create.guideTitle') }}</h4>
        <p>{{ t('system.users.create.guideBefore') }}<strong>{{ t('system.users.create.guideBold') }}</strong>{{ t('system.users.create.guideAfter') }}</p>
      </div>

      <div class="bg-white rounded-md border shadow-sm p-6 w-full">
        <form @submit="onSubmit" class="space-y-6">
          <div class="space-y-4">
            <h3 class="text-sm font-bold text-navy-internity uppercase tracking-wider border-b pb-2">{{ t('system.users.form.basicInfo') }}</h3>
            
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField v-slot="{ field }" name="username">
                <FormItem class="space-y-2">
                  <FormLabel>{{ t('system.users.form.username') }} <span class="text-red-500">*</span></FormLabel>
                  <FormControl>
                    <Input v-bind="field" :placeholder="t('system.users.form.usernamePlaceholder')" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              </FormField>

              <FormField v-slot="{ field }" name="full_name">
                <FormItem class="space-y-2">
                  <FormLabel>{{ t('system.users.form.fullName') }} <span class="text-red-500">*</span></FormLabel>
                  <FormControl>
                    <Input v-bind="field" :placeholder="t('system.users.form.fullNamePlaceholder')" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              </FormField>

              <FormField v-slot="{ field }" name="email">
                <FormItem class="space-y-2">
                  <FormLabel>{{ t('system.users.form.email') }} <span class="text-red-500">*</span></FormLabel>
                  <FormControl>
                    <Input v-bind="field" type="email" :placeholder="t('system.users.form.emailPlaceholder')" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              </FormField>

              <FormField v-slot="{ field }" name="phone_number">
                <FormItem class="space-y-2">
                  <FormLabel>{{ t('system.users.form.phone') }}</FormLabel>
                  <FormControl>
                    <Input v-bind="field" :placeholder="t('system.users.form.phonePlaceholder')" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              </FormField>

              <FormField v-slot="{ field }" name="password">
                <FormItem class="space-y-2 md:col-span-2">
                  <FormLabel>{{ t('system.users.form.password') }} <span class="text-red-500">*</span></FormLabel>
                  <FormControl>
                    <PasswordInput v-bind="field" :placeholder="t('system.users.form.passwordPlaceholder')" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              </FormField>
            </div>
          </div>

          <div class="space-y-4 pt-4">
            <h3 class="text-sm font-bold text-navy-internity uppercase tracking-wider border-b pb-2">{{ t('system.users.form.roleAssignment') }}</h3>
            
            <FormField name="role_id">
              <FormItem class="space-y-2">
                <FormLabel>{{ t('system.users.form.mainRole') }} <span class="text-red-500">*</span></FormLabel>
                <Select :model-value="form.values.role_id?.toString()" @update:model-value="form.setFieldValue('role_id', parseInt($event as string))">
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue :placeholder="t('system.users.form.mainRolePlaceholder')" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem 
                      v-for="role in formOptions?.data?.roles || []" 
                      :key="role.id" 
                      :value="role.id.toString()"
                    >
                      {{ role.name }} ({{ role.role_type }})
                    </SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            </FormField>

            <div v-if="isStudent" class="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-md border mt-4">
              <FormField v-slot="{ field }" name="nis">
                <FormItem class="space-y-2">
                  <FormLabel>{{ t('system.users.form.nis') }} <span class="text-red-500">*</span></FormLabel>
                  <FormControl><Input v-bind="field" /></FormControl>
                  <FormMessage />
                </FormItem>
              </FormField>

              <FormField name="class_id">
                <FormItem class="space-y-2">
                  <FormLabel>{{ t('system.users.form.class') }} <span class="text-red-500">*</span></FormLabel>
                  <Select :model-value="form.values.class_id?.toString()" @update:model-value="form.setFieldValue('class_id', parseInt($event as string))">
                    <FormControl><SelectTrigger><SelectValue :placeholder="t('system.users.form.classPlaceholder')" /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem v-for="c in formOptions?.data?.classes || []" :key="c.id" :value="c.id.toString()">
                        {{ c.level }} - {{ c.name }}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <p class="text-xs text-slate-500">{{ t('system.users.form.majorFollowsClass', { major: classMajorName }) }}</p>
                  <FormMessage />
                </FormItem>
              </FormField>
            </div>

            <div v-if="isSchool" class="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-md border mt-4">
              <FormField v-slot="{ field }" name="nip">
                <FormItem class="space-y-2 md:col-span-2">
                  <FormLabel>{{ t('system.users.form.nip') }} <span class="text-red-500">*</span></FormLabel>
                  <FormControl><Input v-bind="field" /></FormControl>
                  <FormMessage />
                </FormItem>
              </FormField>

              <FormField v-if="isHomeroom" name="class_id">
                <FormItem class="space-y-2">
                  <FormLabel>{{ t('system.users.form.homeroomClass') }} <span class="text-red-500">*</span></FormLabel>
                  <Select :model-value="form.values.class_id?.toString()" @update:model-value="form.setFieldValue('class_id', parseInt($event as string))">
                    <FormControl><SelectTrigger><SelectValue :placeholder="t('system.users.form.classPlaceholder')" /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem v-for="c in formOptions?.data?.classes || []" :key="c.id" :value="c.id.toString()">
                        {{ c.level }} - {{ c.name }}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <p class="text-xs text-slate-500">{{ t('system.users.form.majorFollowsClass', { major: classMajorName }) }}</p>
                  <FormMessage />
                </FormItem>
              </FormField>

              <FormField v-if="isHeadOfMajor" name="major_id">
                <FormItem class="space-y-2">
                  <FormLabel>{{ t('system.users.form.headMajor') }} <span class="text-red-500">*</span></FormLabel>
                  <Select :model-value="form.values.major_id?.toString()" @update:model-value="form.setFieldValue('major_id', parseInt($event as string))">
                    <FormControl><SelectTrigger><SelectValue :placeholder="t('system.users.form.majorPlaceholder')" /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem v-for="m in formOptions?.data?.majors || []" :key="m.id" :value="m.id.toString()">
                        {{ m.name }}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              </FormField>
            </div>

            <div v-if="isCompany" class="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-md border mt-4">
              <FormField name="company_id">
                <FormItem class="space-y-2">
                  <FormLabel>{{ t('system.users.form.company') }} <span class="text-red-500">*</span></FormLabel>
                  <Select :model-value="form.values.company_id?.toString()" @update:model-value="(val) => { form.setFieldValue('company_id', parseInt(val as string)); form.setFieldValue('company_branch_ids', []); }">
                    <FormControl><SelectTrigger><SelectValue :placeholder="t('system.users.form.companyPlaceholder')" /></SelectTrigger></FormControl>
                    <SelectContent>
                      <SelectItem v-for="c in formOptions?.data?.companies || []" :key="c.id" :value="c.id.toString()">
                        {{ c.name }}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              </FormField>

              <FormField v-slot="{ field }" name="position">
                <FormItem class="space-y-2">
                  <FormLabel>{{ t('system.users.form.position') }}</FormLabel>
                  <FormControl><Input v-bind="field" :placeholder="t('system.users.form.positionPlaceholder')" /></FormControl>
                  <FormMessage />
                </FormItem>
              </FormField>

              <FormField v-if="!isCompanyAdmin && canReadBranches" name="company_branch_ids">
                <FormItem class="space-y-2 md:col-span-2">
                  <FormLabel>{{ t('system.users.form.branches') }}</FormLabel>
                  <p v-if="!canLoadBranches" class="text-sm text-slate-500">{{ t('system.users.form.selectCompanyFirst') }}</p>
                  <p v-else-if="isLoadingBranches" class="text-sm text-slate-500">{{ t('system.users.form.loadingBranches') }}</p>
                  <p v-else-if="branchOptions.length === 0" class="text-sm text-slate-500">{{ t('system.users.form.noBranches') }}</p>
                  <div v-else class="flex flex-wrap gap-2">
                    <Button
                      v-for="branch in branchOptions"
                      :key="branch.id"
                      type="button"
                      size="sm"
                      :variant="form.values.company_branch_ids?.includes(branch.id) ? 'navy' : 'outline'"
                      @click="toggleBranch(branch.id)"
                    >
                      <Check v-if="form.values.company_branch_ids?.includes(branch.id)" class="w-4 h-4" />
                      {{ branch.name }}
                    </Button>
                  </div>
                  <FormMessage />
                </FormItem>
              </FormField>
            </div>
          </div>

          <div class="pt-6 flex justify-end gap-3 border-t">
            <Button type="button" variant="outline" @click="router.push('/dashboard/system/users')">
              <X class="w-4 h-4" /> {{ t('common.actions.cancel') }}
            </Button>
            <Button variant="navy" type="submit" :disabled="isPending">
              <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
              <Save v-else class="w-4 h-4" /> {{ t('system.users.create.submit') }}
            </Button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
