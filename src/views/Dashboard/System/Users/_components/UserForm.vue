<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useBranchesQuery } from '@/hooks/Company/Branches/branch.queries';
import { useAuthStore } from '@/stores/auth';
import { Loader2, Save, X, AlertTriangle, Check } from '@lucide/vue';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import type { BranchFilters } from '@/types/Company/Branches/branch';
import type { StoreUserPayload, UpdateUserPayload, User, UserFormOptions, UserRoleOption } from '@/types/System/Users/user';

const props = defineProps<{
  user?: User;
  formOptions?: UserFormOptions;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'create', payload: StoreUserPayload): void;
  (e: 'update', payload: UpdateUserPayload): void;
}>();

const router = useRouter();
const { t } = useI18n();
const auth = useAuthStore();

const isEdit = computed(() => !!props.user);
const isSelf = computed(() => props.user?.id === auth.user?.id);
const profile = props.user?.profile;
const initialRoleId = props.user?.role_ids[0];
const initialMajorId = profile?.head_of_major_ids?.[0] ?? null;
const initialBranchIds = [...(profile?.company_branch_ids ?? [])].sort((a, b) => a - b);

/**
 * Peran orang tua tidak bisa dipilih saat membuat pengguna, tetapi peran pengguna yang sedang diedit
 * harus tetap muncul agar pilihan tidak kosong, termasuk bila backend tidak mengirimnya di daftar opsi.
 */
const roleOptions = computed<UserRoleOption[]>(() => {
  const options: UserRoleOption[] = (props.formOptions?.roles ?? []).filter((r) => r.role_type !== 'guardian' || r.id === initialRoleId);
  if (initialRoleId && props.user && !options.some((r) => r.id === initialRoleId)) {
    options.push({ id: initialRoleId, name: props.user.roles[0] ?? '', role_type: props.user.role_type ?? '' });
  }
  return options;
});

const roleOf = (roleId: number | undefined | null) => roleOptions.value.find((r) => r.id === roleId);

const formSchema = computed(() => z.object({
  username: z.string().trim().min(1, t('system.users.validation.usernameRequired')).max(50, t('system.users.validation.usernameMax')),
  full_name: z.string().trim().min(1, t('system.users.validation.fullNameRequired')).max(100, t('system.users.validation.fullNameMax')),
  email: z.string().trim().min(1, t('system.users.validation.emailRequired')).email(t('system.users.validation.emailInvalid')).max(100, t('system.users.validation.emailMax')),
  phone_number: z.string().max(20, t('system.users.validation.phoneMax')).optional().nullable(),
  password: isEdit.value
    ? z.string().min(8, t('system.users.validation.passwordMin')).optional().or(z.literal(''))
    : z.string().min(1, t('system.users.validation.passwordRequired')).min(8, t('system.users.validation.passwordMin')),
  role_id: z.number({ required_error: t('system.users.validation.roleRequired'), invalid_type_error: t('system.users.validation.roleRequired') }),
  nis: z.string().max(50, t('system.users.validation.nisMax')).optional().nullable(),
  nip: z.string().max(50, t('system.users.validation.nipMax')).optional().nullable(),
  class_id: z.number().optional().nullable(),
  major_id: z.number().optional().nullable(),
  company_id: z.number().optional().nullable(),
  company_branch_ids: z.array(z.number()).optional(),
  position: z.string().max(100, t('system.users.validation.positionMax')).optional().nullable(),
}));

const form = useForm({
  validationSchema: formSchema,
  initialValues: {
    username: props.user?.username ?? '',
    full_name: props.user?.full_name ?? '',
    email: props.user?.email ?? '',
    phone_number: props.user?.phone_number ?? '',
    password: '',
    role_id: initialRoleId,
    nis: profile?.nis ?? null,
    nip: profile?.nip ?? null,
    class_id: profile?.class_id ?? null,
    major_id: initialMajorId,
    company_id: profile?.company_id ?? null,
    company_branch_ids: initialBranchIds,
    position: profile?.position ?? null,
  },
});

const selectedRoleType = computed(() => roleOf(form.values.role_id)?.role_type ?? null);
const isStudent = computed(() => selectedRoleType.value === 'student');
const isSchool = computed(() => selectedRoleType.value === 'school');
const isCompany = computed(() => selectedRoleType.value === 'company');
const isRoleTypeChanged = computed(() => isEdit.value && !!props.user?.role_type && !!selectedRoleType.value && selectedRoleType.value !== props.user.role_type);

const classOptions = computed(() => props.formOptions?.classes ?? []);
const majorOptions = computed(() => props.formOptions?.majors ?? []);
const companyOptions = computed(() => props.formOptions?.companies ?? []);

const classMajorName = computed(() => {
  const cls = classOptions.value.find((c) => c.id === form.values.class_id);
  return majorOptions.value.find((m) => m.id === cls?.major_id)?.name ?? '-';
});

const canReadBranches = auth.hasPermission('company-branches:read');
const branchFilters = computed<BranchFilters>(() => ({ per_page: 100, company_id: form.values.company_id ?? undefined }));
const canLoadBranches = computed(() => isCompany.value && !!form.values.company_id);
const { data: branchesData, isLoading: isLoadingBranches } = canReadBranches ? useBranchesQuery(branchFilters, canLoadBranches) : { data: ref(undefined), isLoading: ref(false) };
const branchOptions = computed(() => branchesData.value?.data?.data ?? []);

const toggleBranch = (id: number) => {
  const current = form.values.company_branch_ids ?? [];
  form.setFieldValue('company_branch_ids', current.includes(id) ? current.filter((b) => b !== id) : [...current, id]);
};

const BACKEND_FIELDS = {
  username: 'username',
  full_name: 'full_name',
  email: 'email',
  phone_number: 'phone_number',
  password: 'password',
  role_ids: 'role_id',
  nis: 'nis',
  nip: 'nip',
  class_id: 'class_id',
  major_id: 'major_id',
  company_id: 'company_id',
  company_branch_ids: 'company_branch_ids',
  position: 'position',
} as const;

const applyBackendErrors = (error: AxiosError<ApiErrorResponse>) => {
  const backendErrors = error.response?.data?.errors;
  if (error.response?.status !== 422 || !backendErrors) return;
  for (const [field, target] of Object.entries(BACKEND_FIELDS)) {
    const message = backendErrors[field]?.[0];
    if (message) form.setFieldError(target, message);
  }
};

defineExpose({ applyBackendErrors });

watch(() => form.values.role_id, () => {
  form.setFieldValue('nis', profile?.nis ?? null);
  form.setFieldValue('nip', profile?.nip ?? null);
  form.setFieldValue('class_id', null);
  form.setFieldValue('major_id', null);
  form.setFieldValue('company_id', null);
  form.setFieldValue('company_branch_ids', []);
  form.setFieldValue('position', null);
});

const onSubmit = form.handleSubmit((values) => {
  const nis = values.nis?.trim() || null;
  const nip = values.nip?.trim() || null;
  const position = values.position?.trim() || null;
  const classId = values.class_id || null;
  const majorId = values.major_id || null;
  const companyId = values.company_id || null;
  const branchIds = [...(values.company_branch_ids ?? [])].sort((a, b) => a - b);

  if (!props.user) {
    const payload: StoreUserPayload = {
      username: values.username,
      full_name: values.full_name,
      email: values.email,
      password: values.password ?? '',
      phone_number: values.phone_number || undefined,
      role_ids: [values.role_id],
    };
    if (isStudent.value) {
      payload.nis = nis ?? undefined;
      payload.class_id = classId ?? undefined;
    } else if (isSchool.value) {
      payload.nip = nip ?? undefined;
      payload.class_id = classId ?? undefined;
      payload.major_id = majorId ?? undefined;
    } else if (isCompany.value) {
      payload.company_id = companyId ?? undefined;
      payload.position = position ?? undefined;
      payload.company_branch_ids = branchIds;
    }
    emit('create', payload);
    return;
  }

  const roleChanged = values.role_id !== initialRoleId;
  const payload: UpdateUserPayload = {
    username: values.username,
    full_name: values.full_name,
    email: values.email,
    phone_number: values.phone_number || null,
  };
  if (roleChanged) payload.role_ids = [values.role_id];
  if (values.password) payload.password = values.password;

  if (isStudent.value) {
    payload.nis = nis;
    payload.class_id = classId;
  } else if (isSchool.value) {
    payload.nip = nip;
    /**
     * Di backend class_id berarti menjadi wali kelas dan major_id berarti menjadi kepala program,
     * jadi keduanya hanya dikirim bila berubah.
     */
    if (roleChanged || classId !== (profile?.class_id ?? null)) payload.class_id = classId;
    if (roleChanged || majorId !== initialMajorId) payload.major_id = majorId;
  } else if (isCompany.value) {
    if (roleChanged || companyId !== (profile?.company_id ?? null) || position !== (profile?.position ?? null) || branchIds.join(',') !== initialBranchIds.join(',')) {
      payload.company_id = companyId;
      payload.position = position;
      payload.company_branch_ids = branchIds;
    }
  }
  emit('update', payload);
});
</script>

<template>
  <form class="space-y-6" @submit="onSubmit">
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

        <FormField v-if="!isSelf" v-slot="{ componentField }" name="password">
          <FormItem class="space-y-2 md:col-span-2">
            <FormLabel v-if="isEdit">{{ t('system.users.form.passwordOptional') }}</FormLabel>
            <FormLabel v-else>{{ t('system.users.form.password') }} <span class="text-red-500">*</span></FormLabel>
            <FormControl>
              <PasswordInput v-bind="componentField" :placeholder="isEdit ? t('system.users.form.passwordOptionalPlaceholder') : t('system.users.form.passwordPlaceholder')" />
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
              <SelectItem v-for="role in roleOptions" :key="role.id" :value="role.id.toString()">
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
                <SelectItem v-for="c in classOptions" :key="c.id" :value="c.id.toString()">{{ c.level }} - {{ c.name }}</SelectItem>
              </SelectContent>
            </Select>
            <p class="text-xs text-slate-500">{{ t('system.users.form.majorFollowsClass', { major: classMajorName }) }}</p>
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

        <FormField name="class_id">
          <FormItem class="space-y-2">
            <FormLabel>{{ t('system.users.form.homeroomClass') }}</FormLabel>
            <Select :model-value="form.values.class_id?.toString()" @update:model-value="form.setFieldValue('class_id', parseInt($event as string))">
              <FormControl><SelectTrigger class="w-full"><SelectValue :placeholder="t('system.users.form.classPlaceholder')" /></SelectTrigger></FormControl>
              <SelectContent>
                <SelectItem v-for="c in classOptions" :key="c.id" :value="c.id.toString()">{{ c.level }} - {{ c.name }}</SelectItem>
              </SelectContent>
            </Select>
            <p class="text-xs text-slate-500">{{ t('system.users.form.homeroomClassHint') }}</p>
            <p v-if="form.values.class_id" class="text-xs text-slate-500">{{ t('system.users.form.majorFollowsClass', { major: classMajorName }) }}</p>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="major_id">
          <FormItem class="space-y-2">
            <FormLabel>{{ t('system.users.form.headMajor') }}</FormLabel>
            <Select :model-value="form.values.major_id?.toString()" @update:model-value="form.setFieldValue('major_id', parseInt($event as string))">
              <FormControl><SelectTrigger class="w-full"><SelectValue :placeholder="t('system.users.form.majorPlaceholder')" /></SelectTrigger></FormControl>
              <SelectContent>
                <SelectItem v-for="m in majorOptions" :key="m.id" :value="m.id.toString()">{{ m.name }}</SelectItem>
              </SelectContent>
            </Select>
            <p class="text-xs text-slate-500">{{ t('system.users.form.headMajorHint') }}</p>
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
                <SelectItem v-for="c in companyOptions" :key="c.id" :value="c.id.toString()">{{ c.name }}</SelectItem>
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

        <FormField v-if="canReadBranches" name="company_branch_ids">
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
      <Button type="button" variant="outline" @click="router.push({ name: 'system.users.index' })">
        <X class="w-4 h-4" /> {{ t('common.actions.cancel') }}
      </Button>
      <Button variant="navy" type="submit" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
        <Save v-else class="w-4 h-4" /> {{ isEdit ? t('system.users.edit.submit') : t('system.users.create.submit') }}
      </Button>
    </div>
  </form>
</template>
