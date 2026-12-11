<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PasswordInput } from '@/components/ui/password-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useBranchesQuery } from '@/hooks/Company/Branches/branch.queries';
import { useAuthStore } from '@/lib/stores/auth';
import { Loader2, Save, X, AlertTriangle, Check } from '@lucide/vue';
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
const initialRoleIds = [...(props.user?.role_ids ?? [])].sort((a, b) => a - b);
const initialMajorId = profile?.head_of_major_ids?.[0] ?? null;
const initialBranchIds = [...(profile?.company_branch_ids ?? [])].sort((a, b) => a - b);

const roleOptions = computed<UserRoleOption[]>(() => {
  const options: UserRoleOption[] = (props.formOptions?.roles ?? []).filter((r) => r.role_type !== 'guardian' || initialRoleIds.includes(r.id));
  props.user?.role_ids.forEach((id, index) => {
    if (!options.some((r) => r.id === id)) {
      options.push({ id, name: props.user?.roles[index] ?? '', role_type: props.user?.role_type ?? '' });
    }
  });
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
  role_ids: z.array(z.number()).min(1, t('system.users.validation.roleRequired')),
  nis: z.string().max(50, t('system.users.validation.nisMax')).optional().nullable(),
  nip: z.string().max(50, t('system.users.validation.nipMax')).optional().nullable(),
  class_id: z.number().optional().nullable(),
  major_id: z.number().optional().nullable(),
  company_id: z.number().optional().nullable(),
  company_branch_ids: z.array(z.number()).optional(),
  position: z.string().max(100, t('system.users.validation.positionMax')).optional().nullable(),
}));

const form = useZodForm({
  schema: formSchema,
  initialValues: {
    username: props.user?.username ?? '',
    full_name: props.user?.full_name ?? '',
    email: props.user?.email ?? '',
    phone_number: props.user?.phone_number ?? '',
    password: '',
    role_ids: initialRoleIds,
    nis: profile?.nis ?? null,
    nip: profile?.nip ?? null,
    class_id: profile?.class_id ?? null,
    major_id: initialMajorId,
    company_id: profile?.company_id ?? null,
    company_branch_ids: initialBranchIds,
    position: profile?.position ?? null,
  },
});

const selectedRoleType = computed(() => roleOf(form.values.role_ids[0])?.role_type ?? null);

const toggleRole = (role: UserRoleOption) => {
  const current = form.values.role_ids;
  if (current.includes(role.id)) {
    form.values.role_ids = current.filter((id) => id !== role.id);
  } else {
    form.values.role_ids = role.role_type === selectedRoleType.value ? [...current, role.id] : [role.id];
  }
};
const isStudent = computed(() => selectedRoleType.value === 'student');
const isSchool = computed(() => selectedRoleType.value === 'school');
const isCompany = computed(() => selectedRoleType.value === 'company');
const selectedRoles = computed(() =>
  form.values.role_ids
    .map((id) => roleOf(id))
    .filter((role): role is UserRoleOption => role !== undefined)
);
const isKaprogRoleSelected = computed(() =>
  isSchool.value && selectedRoles.value.some((role) => /kaprog|kaprodi/i.test(role.name))
);
const isHomeroomRoleSelected = computed(() =>
  isSchool.value && selectedRoles.value.some((role) => /wali\s*kelas|homeroom/i.test(role.name))
);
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
  form.values.company_branch_ids = current.includes(id) ? current.filter((b) => b !== id) : [...current, id];
};

watch(selectedRoleType, (roleType, previousRoleType) => {
  if (!roleType || !previousRoleType) return;
  form.setValues({
    nis: profile?.nis ?? null,
    nip: profile?.nip ?? null,
    class_id: null,
    major_id: null,
    company_id: null,
    company_branch_ids: [],
    position: null,
  });
});

watch(isKaprogRoleSelected, (selected) => {
  if (!selected && isSchool.value) form.values.major_id = null;
});

watch(isHomeroomRoleSelected, (selected) => {
  if (!selected && isSchool.value) form.values.class_id = null;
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
      role_ids: values.role_ids,
    };
    if (isStudent.value) {
      payload.nis = nis ?? undefined;
      payload.class_id = classId ?? undefined;
    } else if (isSchool.value) {
      payload.nip = nip ?? undefined;
      if (isHomeroomRoleSelected.value) payload.class_id = classId ?? undefined;
      if (isKaprogRoleSelected.value) payload.major_id = majorId ?? undefined;
    } else if (isCompany.value) {
      payload.company_id = companyId ?? undefined;
      payload.position = position ?? undefined;
      payload.company_branch_ids = branchIds;
    }
    emit('create', payload);
    return;
  }

  const roleChanged = [...values.role_ids].sort((a, b) => a - b).join(',') !== initialRoleIds.join(',');
  const payload: UpdateUserPayload = {
    username: values.username,
    full_name: values.full_name,
    email: values.email,
    phone_number: values.phone_number || null,
  };
  if (roleChanged) payload.role_ids = values.role_ids;
  if (values.password) payload.password = values.password;

  if (isStudent.value) {
    payload.nis = nis;
    payload.class_id = classId;
  } else if (isSchool.value) {
    const effectiveClassId = isHomeroomRoleSelected.value ? classId : null;
    const effectiveMajorId = isKaprogRoleSelected.value ? majorId : null;
    payload.nip = nip;
    if (roleChanged || effectiveClassId !== (profile?.class_id ?? null)) payload.class_id = effectiveClassId;
    if (roleChanged || effectiveMajorId !== initialMajorId) payload.major_id = effectiveMajorId;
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
        <div class="space-y-2">
          <Label>{{ t('system.users.form.username') }} <span class="text-red-500">*</span></Label>
          <Input v-model="form.values.username" :placeholder="t('system.users.form.usernamePlaceholder')" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('system.users.form.fullName') }} <span class="text-red-500">*</span></Label>
          <Input v-model="form.values.full_name" :placeholder="t('system.users.form.fullNamePlaceholder')" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('system.users.form.email') }} <span class="text-red-500">*</span></Label>
          <Input v-model="form.values.email" type="email" :placeholder="t('system.users.form.emailPlaceholder')" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('system.users.form.phone') }}</Label>
          <Input v-model="form.values.phone_number" :placeholder="t('system.users.form.phonePlaceholder')" />
        </div>

        <div v-if="!isSelf" class="space-y-2 md:col-span-2">
          <Label v-if="isEdit">{{ t('system.users.form.passwordOptional') }}</Label>
          <Label v-else>{{ t('system.users.form.password') }} <span class="text-red-500">*</span></Label>
          <PasswordInput v-model="form.values.password" :placeholder="isEdit ? t('system.users.form.passwordOptionalPlaceholder') : t('system.users.form.passwordPlaceholder')" />
        </div>
      </div>
    </div>

    <div class="space-y-4 pt-4">
      <h3 class="text-sm font-bold text-navy-internity uppercase tracking-wider border-b pb-2">{{ t('system.users.form.roleAssignment') }}</h3>

      <div class="space-y-2">
        <Label>{{ t('system.users.form.roles') }} <span class="text-red-500">*</span></Label>
        <p class="text-xs text-slate-500">{{ t('system.users.form.rolesHint') }}</p>
        <div class="flex flex-wrap gap-2">
          <Button
            v-for="role in roleOptions"
            :key="role.id"
            type="button"
            size="sm"
            :variant="form.values.role_ids.includes(role.id) ? 'navy' : 'outline'"
            :aria-pressed="form.values.role_ids.includes(role.id)"
            @click="toggleRole(role)"
          >
            <Check v-if="form.values.role_ids.includes(role.id)" class="w-4 h-4" />
            {{ role.name }} ({{ role.role_type }})
          </Button>
        </div>
      </div>

      <div v-if="isRoleTypeChanged" class="flex items-start gap-3 rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
        <AlertTriangle class="w-5 h-5 shrink-0 text-amber-500" />
        <p>{{ t('system.users.edit.roleTypeChanged') }}</p>
      </div>

      <div v-if="isStudent" class="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-md border mt-4">
        <div class="space-y-2">
          <Label>{{ t('system.users.form.nis') }} <span class="text-red-500">*</span></Label>
          <Input v-model="form.values.nis" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('system.users.form.class') }} <span class="text-red-500">*</span></Label>
          <Select :model-value="form.values.class_id?.toString()" @update:model-value="(val) => { form.values.class_id = parseInt(val as string); }">
            <SelectTrigger><SelectValue :placeholder="t('system.users.form.classPlaceholder')" /></SelectTrigger>
            <SelectContent>
              <SelectItem v-for="c in classOptions" :key="c.id" :value="c.id.toString()">{{ c.level }} - {{ c.name }}</SelectItem>
            </SelectContent>
          </Select>
          <p class="text-xs text-slate-500">{{ t('system.users.form.majorFollowsClass', { major: classMajorName }) }}</p>
        </div>
      </div>

      <div v-if="isSchool" class="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-md border mt-4">
        <div class="space-y-2 md:col-span-2">
          <Label>{{ t('system.users.form.nip') }} <span class="text-red-500">*</span></Label>
          <Input v-model="form.values.nip" />
        </div>

        <div v-if="isHomeroomRoleSelected" :class="['space-y-2', !isKaprogRoleSelected ? 'md:col-span-2' : '']">
          <Label>{{ t('system.users.form.homeroomClass') }}</Label>
          <Select :model-value="form.values.class_id?.toString()" @update:model-value="(val) => { form.values.class_id = parseInt(val as string); }">
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('system.users.form.classPlaceholder')" /></SelectTrigger>
            <SelectContent>
              <SelectItem v-for="c in classOptions" :key="c.id" :value="c.id.toString()">{{ c.level }} - {{ c.name }}</SelectItem>
            </SelectContent>
          </Select>
          <p class="text-xs text-slate-500">{{ t('system.users.form.homeroomClassHint') }}</p>
          <p v-if="form.values.class_id" class="text-xs text-slate-500">{{ t('system.users.form.majorFollowsClass', { major: classMajorName }) }}</p>
        </div>

        <div v-if="isKaprogRoleSelected" :class="['space-y-2', !isHomeroomRoleSelected ? 'md:col-span-2' : '']">
          <Label>{{ t('system.users.form.headMajor') }}</Label>
          <Select :model-value="form.values.major_id?.toString()" @update:model-value="(val) => { form.values.major_id = parseInt(val as string); }">
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('system.users.form.majorPlaceholder')" /></SelectTrigger>
            <SelectContent>
              <SelectItem v-for="m in majorOptions" :key="m.id" :value="m.id.toString()">{{ m.name }}</SelectItem>
            </SelectContent>
          </Select>
          <p class="text-xs text-slate-500">{{ t('system.users.form.headMajorHint') }}</p>
        </div>
      </div>

      <div v-if="isCompany" class="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-md border mt-4">
        <div class="space-y-2">
          <Label>{{ t('system.users.form.company') }} <span class="text-red-500">*</span></Label>
          <Select :model-value="form.values.company_id?.toString()" @update:model-value="(val) => { form.values.company_id = parseInt(val as string); form.values.company_branch_ids = []; }">
            <SelectTrigger><SelectValue :placeholder="t('system.users.form.companyPlaceholder')" /></SelectTrigger>
            <SelectContent>
              <SelectItem v-for="c in companyOptions" :key="c.id" :value="c.id.toString()">{{ c.name }}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="space-y-2">
          <Label>{{ t('system.users.form.position') }}</Label>
          <Input v-model="form.values.position" />
        </div>

        <div v-if="canReadBranches" class="space-y-2 md:col-span-2">
          <Label>{{ t('system.users.form.branches') }}</Label>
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
        </div>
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
