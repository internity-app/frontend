<script setup lang="ts">
import { computed, watch, nextTick } from 'vue';
import { useRouter, useRoute } from 'vue-router';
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
import { useUserFormOptionsQuery, useUserDetailQuery } from '@/hooks/System/Users/user.queries';
import { useUpdateUserMutation } from '@/hooks/System/Users/user.mutations';
import { useBranchesQuery } from '@/hooks/Company/Branches/branch.queries';
import { useAuthStore } from '@/stores/auth';
import { Users, Loader2, Save, X, AlertTriangle, Check } from 'lucide-vue-next';
import type { UpdateUserPayload } from '@/types/System/Users/user';
import type { BranchFilters } from '@/types/Company/Branches/branch';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';

const router = useRouter();
const route = useRoute();
const { t } = useI18n();
const userId = route.params.id as string;

const { data: userDetail, isLoading: isDetailLoading } = useUserDetailQuery(userId);
const { data: formOptions, isLoading: isOptionsLoading } = useUserFormOptionsQuery();
const { mutate: updateUser, isPending } = useUpdateUserMutation();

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
  password: z.string().min(8, t('system.users.validation.passwordMin')).optional().or(z.literal('')),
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
});

const selectedRoleType = computed(() => roleTypeOf(form.values.role_id));
const isStudent = computed(() => selectedRoleType.value === 'student');
const isSchool = computed(() => selectedRoleType.value === 'school');
const isCompany = computed(() => selectedRoleType.value === 'company');
const isHomeroom = computed(() => isHomeroomRole(form.values.role_id));
const isHeadOfMajor = computed(() => isHeadOfMajorRole(form.values.role_id));
const isCompanyAdmin = computed(() => isCompanyAdminRole(form.values.role_id));

const initial = computed(() => {
  const user = userDetail.value?.data;
  const roleId = user?.role_ids?.[0] ?? null;
  return {
    roleId,
    roleType: roleTypeOf(roleId),
    class_id: user?.profile?.class_id ?? null,
    major_id: user?.profile?.head_of_major_id ?? null,
    company_id: user?.profile?.company_id ?? null,
    position: user?.profile?.position ?? null,
    company_branch_ids: user?.profile?.company_branch_ids ?? [],
  };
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

const isRoleEditable = computed(() => {
  const roleId = initial.value.roleId;
  return roleId === null || roleTypeOf(roleId) !== null;
});

const isRoleTypeChanged = computed(() =>
  initial.value.roleType !== null && selectedRoleType.value !== null && initial.value.roleType !== selectedRoleType.value
);

const studentMajorName = computed(() => {
  const cls = formOptions.value?.data?.classes?.find(c => c.id === form.values.class_id);
  return formOptions.value?.data?.majors?.find(m => m.id === cls?.major_id)?.name ?? '-';
});

let isInitializing = true;
let ignoreNextRoleChange = false;

watch([userDetail, formOptions], ([newDetail, newOptions]) => {
  if (newDetail?.data && newOptions?.data && isInitializing) {
    const user = newDetail.data;
    const rolesData = newOptions.data.roles;
    
    let roleId: number | undefined = user.role_ids?.[0];
    if (roleId === undefined && user.roles && user.roles.length > 0) {
      const roleName = user.roles[0];
      const matchedRole = rolesData.find(r => r.name === roleName);
      if (matchedRole) {
        roleId = matchedRole.id;
      }
    }

    ignoreNextRoleChange = true;
    form.setValues({
      username: user.username,
      full_name: user.full_name,
      email: user.email,
      phone_number: user.phone_number || '',
      password: '',
      role_id: roleId,
      nis: user.profile?.nis || null,
      class_id: user.profile?.class_id || null,
      nip: user.profile?.nip || null,
      major_id: user.profile?.head_of_major_id || null,
      company_id: user.profile?.company_id || null,
      company_branch_ids: user.profile?.company_branch_ids ?? [],
      position: user.profile?.position || null,
    });
    
    nextTick(() => {
      isInitializing = false;
    });
  }
}, { immediate: true });

watch(() => form.values.role_id, (newVal, oldVal) => {
  if (ignoreNextRoleChange) {
    ignoreNextRoleChange = false;
    return;
  }
  if (!isInitializing && oldVal !== undefined && newVal !== oldVal) {
    form.setFieldValue('nis', null);
    form.setFieldValue('nip', null);
    form.setFieldValue('class_id', null);
    form.setFieldValue('major_id', null);
    form.setFieldValue('company_id', null);
    form.setFieldValue('company_branch_ids', []);
    form.setFieldValue('position', null);
  }
});

const onSubmit = form.handleSubmit((values) => {
  const roleChanged = values.role_id !== initial.value.roleId;
  const currentRoleIds = userDetail.value?.data?.role_ids;

  const payload: UpdateUserPayload = {
    username: values.username,
    full_name: values.full_name,
    email: values.email,
    phone_number: values.phone_number || null,
    /**
     * Peran yang tidak diubah dikirim apa adanya karena backend melakukan sync,
     * sehingga peran lain milik pengguna tidak ikut terhapus.
     */
    role_ids: roleChanged || !currentRoleIds?.length ? [values.role_id] : currentRoleIds,
  };

  if (values.password) {
    payload.password = values.password;
  }

  if (isStudent.value) {
    payload.nis = values.nis?.trim() || null;
    payload.class_id = values.class_id || null;
  } else if (isSchool.value) {
    payload.nip = values.nip?.trim() || null;
    /**
     * Di backend class_id berarti menjadi wali kelas dan major_id berarti menjadi kepala program
     * (bukan jurusan wali kelas), jadi masing-masing hanya dikirim untuk perannya dan hanya jika berubah.
     */
    if (isHomeroom.value && (roleChanged || (values.class_id ?? null) !== initial.value.class_id)) {
      payload.class_id = values.class_id || null;
    }
    if (isHeadOfMajor.value && (roleChanged || (values.major_id ?? null) !== initial.value.major_id)) {
      payload.major_id = values.major_id || null;
    }
  } else if (isCompany.value) {
    const companyId = values.company_id ?? null;
    const position = values.position?.trim() || null;
    const branchIds = [...(values.company_branch_ids ?? [])].sort((a, b) => a - b);
    const initialBranchIds = [...initial.value.company_branch_ids].sort((a, b) => a - b);
    const companyChanged = roleChanged || companyId !== initial.value.company_id;
    const branchesChanged = branchIds.join(',') !== initialBranchIds.join(',');

    if (companyChanged || position !== initial.value.position || (!isCompanyAdmin.value && branchesChanged)) {
      payload.company_id = companyId;
      payload.position = position;
      if (isCompanyAdmin.value) {
        if (companyChanged) payload.company_branch_ids = [];
      } else if (canReadBranches.value || companyChanged) {
        payload.company_branch_ids = branchIds;
      }
    }
  }

  updateUser({ id: userId, payload }, {
    onSuccess: () => {
      router.push({ name: 'system.users.index' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full pb-10">
    <SubpageHeader
      :title="t('system.users.edit.title')"
      :subtitle="t('system.users.edit.subtitle')"
      backUrl="/dashboard/system/users"
      :icon="Users"
    />

    <div v-if="isOptionsLoading || isDetailLoading" class="flex justify-center p-12">
      <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-internity"></div>
    </div>

    <div v-else class="w-full">
      <div class="bg-white rounded-md border shadow-sm p-6 w-full">
        <form @submit="onSubmit" class="space-y-6">
          <div class="space-y-4">
            <h3 class="text-sm font-bold text-navy-internity uppercase tracking-wider border-b pb-2">{{ t('system.users.form.basicInfo') }}</h3>
            
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField v-slot="{ componentField }" name="username">
                <FormItem class="space-y-2">
                  <FormLabel>{{ t('system.users.form.username') }} <span class="text-red-500">*</span></FormLabel>
                  <FormControl>
                    <Input v-bind="componentField" :placeholder="t('system.users.form.usernamePlaceholder')" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              </FormField>

              <FormField v-slot="{ componentField }" name="full_name">
                <FormItem class="space-y-2">
                  <FormLabel>{{ t('system.users.form.fullName') }} <span class="text-red-500">*</span></FormLabel>
                  <FormControl>
                    <Input v-bind="componentField" :placeholder="t('system.users.form.fullNamePlaceholder')" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              </FormField>

              <FormField v-slot="{ componentField }" name="email">
                <FormItem class="space-y-2">
                  <FormLabel>{{ t('system.users.form.email') }} <span class="text-red-500">*</span></FormLabel>
                  <FormControl>
                    <Input v-bind="componentField" type="email" :placeholder="t('system.users.form.emailPlaceholder')" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              </FormField>

              <FormField v-slot="{ componentField }" name="phone_number">
                <FormItem class="space-y-2">
                  <FormLabel>{{ t('system.users.form.phone') }}</FormLabel>
                  <FormControl>
                    <Input v-bind="componentField" :placeholder="t('system.users.form.phonePlaceholder')" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              </FormField>

              <FormField v-slot="{ componentField }" name="password">
                <FormItem class="space-y-2 md:col-span-2">
                  <FormLabel>{{ t('system.users.form.passwordOptional') }}</FormLabel>
                  <FormControl>
                    <PasswordInput v-bind="componentField" :placeholder="t('system.users.form.passwordOptionalPlaceholder')" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              </FormField>
            </div>
          </div>

          <div class="space-y-4 pt-4">
            <h3 class="text-sm font-bold text-navy-internity uppercase tracking-wider border-b pb-2">{{ t('system.users.form.roleAssignment') }}</h3>

            <div v-if="!isRoleEditable" class="flex items-start gap-3 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              <AlertTriangle class="w-5 h-5 shrink-0 text-amber-500" />
              <p>{{ t('system.users.edit.adminRoleLocked') }}</p>
            </div>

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

            <div v-if="isRoleTypeChanged" class="flex items-start gap-3 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              <AlertTriangle class="w-5 h-5 shrink-0 text-amber-500" />
              <p>{{ t('system.users.edit.roleTypeChanged') }}</p>
            </div>

            <div v-if="isStudent" class="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-md border mt-4">
              <FormField v-slot="{ componentField }" name="nis">
                <FormItem class="space-y-2">
                  <FormLabel>{{ t('system.users.form.nis') }} <span class="text-red-500">*</span></FormLabel>
                  <FormControl><Input v-bind="componentField" /></FormControl>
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
                  <p class="text-xs text-slate-500">{{ t('system.users.form.majorFollowsClass', { major: studentMajorName }) }}</p>
                  <FormMessage />
                </FormItem>
              </FormField>
            </div>

            <div v-if="isSchool" class="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-md border mt-4">
              <FormField v-slot="{ componentField }" name="nip">
                <FormItem class="space-y-2 md:col-span-2">
                  <FormLabel>{{ t('system.users.form.nip') }} <span class="text-red-500">*</span></FormLabel>
                  <FormControl><Input v-bind="componentField" /></FormControl>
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
                  <p class="text-xs text-slate-500">{{ t('system.users.form.majorFollowsClass', { major: studentMajorName }) }}</p>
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

              <FormField v-slot="{ componentField }" name="position">
                <FormItem class="space-y-2">
                  <FormLabel>{{ t('system.users.form.position') }}</FormLabel>
                  <FormControl><Input v-bind="componentField" /></FormControl>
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
            <Button variant="navy" type="submit" :disabled="isPending || !isRoleEditable">
              <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
              <Save v-else class="w-4 h-4" /> {{ t('system.users.edit.submit') }}
            </Button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
