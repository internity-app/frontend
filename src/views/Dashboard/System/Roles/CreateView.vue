<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import { useCreateRoleMutation } from '@/hooks/System/Roles/role.mutations';
import { usePlatformSchoolsQuery } from '@/hooks/System/Roles/role.queries';
import { useAuthStore } from '@/lib/stores/auth';
import { Shield, Loader2, Save, X } from '@lucide/vue';
import type { StoreRolePayload, RoleType } from '@/types/System/Roles/role';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';

const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();

const formSchema = computed(() => z.object({
  name: z.string().trim().min(1, t('system.roles.validation.nameRequired')).max(100, t('system.roles.validation.nameMax')),
  role_type: z.enum(['student', 'school', 'company', 'guardian'], {
    error: (issue) => (issue.input === undefined
      ? t('system.roles.validation.typeRequired')
      : t('system.roles.validation.typeInvalid')),
  }),
  school_id: z.number().nullable().optional(),
  description: z.string().optional().nullable(),
}));

const form = useZodForm({
  schema: formSchema,
  initialValues: {
    name: '',
    role_type: 'school',
    school_id: null as number | null,
    description: '',
  },
});

const canScopeToSchool = computed(() => authStore.isSuperAdmin && authStore.hasPermission('platform-schools:read') && form.values.role_type !== 'company');
const schoolSearch = ref('');
const schoolDropdownOpened = shallowRef(false);
const shouldFetchSchools = computed(() => canScopeToSchool.value && schoolDropdownOpened.value);
const { data: schoolsData, isFetching: isFetchingSchools } = usePlatformSchoolsQuery(schoolSearch, shouldFetchSchools);
const schoolOptions = computed(() => (schoolsData.value?.data ?? []).map((school) => ({
  value: school.id,
  label: school.npsn ? `${school.name} (${school.npsn})` : school.name,
})));

watch(() => form.values.role_type, (roleType) => {
  if (roleType === 'company') {
    form.values.school_id = null;
  }
});

const { mutate: createRole, isPending } = useCreateRoleMutation();

const onSubmit = form.handleSubmit((values) => {
  const payload: StoreRolePayload = {
    name: values.name,
    role_type: values.role_type,
    ...(canScopeToSchool.value ? { school_id: values.school_id ?? null } : {}),
    description: values.description?.trim() || undefined,
  };
  createRole(payload, {
    onSuccess: () => {
      router.push({ name: 'system.roles.index' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('system.roles.create.title')"
      :subtitle="t('system.roles.create.subtitle')"
      backUrl="/dashboard/system/roles"
      :icon="Shield"
    />

    <div class="bg-white rounded-md border shadow-sm p-6">
      <form @submit="onSubmit" class="space-y-6">
        <div class="space-y-2">
          <Label>{{ t('system.roles.create.name') }} <span class="text-red-500">*</span></Label>
          <Input v-model="form.values.name" :placeholder="t('system.roles.create.namePlaceholder')" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('system.roles.create.roleType') }} <span class="text-red-500">*</span></Label>
          <Select :model-value="form.values.role_type" @update:model-value="(val) => { form.values.role_type = val as RoleType }">
            <SelectTrigger>
              <SelectValue :placeholder="t('system.roles.create.roleTypePlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem v-if="authStore.isSuperAdmin" value="student">{{ t('system.roles.typeOptions.student') }}</SelectItem>
              <SelectItem value="school">{{ t('system.roles.typeOptions.school') }}</SelectItem>
              <SelectItem v-if="authStore.isSuperAdmin" value="company">{{ t('system.roles.typeOptions.company') }}</SelectItem>
              <SelectItem v-if="authStore.isSuperAdmin" value="guardian">{{ t('system.roles.typeOptions.guardian') }}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div v-if="canScopeToSchool" class="space-y-2">
          <Label>{{ t('system.roles.create.school') }}</Label>
          <AsyncSelect
            v-model:search="schoolSearch"
            :model-value="form.values.school_id ?? null"
            :options="schoolOptions"
            :loading="isFetchingSchools"
            :placeholder="t('system.roles.create.schoolPlaceholder')"
            clearable
            @open="schoolDropdownOpened = true"
            @update:model-value="(val) => { form.values.school_id = val === null ? null : Number(val); }"
          />
          <p class="text-xs text-slate-500">{{ t('system.roles.create.schoolHint') }}</p>
        </div>

        <div class="space-y-2">
          <Label>{{ t('system.roles.create.description') }}</Label>
          <Textarea
            v-model="form.values.description"
            rows="4"
            :placeholder="t('system.roles.create.descriptionPlaceholder')"
          />
        </div>

        <div class="pt-4 flex justify-end gap-3 border-t border-slate-100 mt-6">
          <Button type="button" variant="outline" @click="router.push('/dashboard/system/roles')">
            <X class="w-4 h-4" />
            {{ t('common.actions.cancel') }}
          </Button>
          <Button variant="navy" type="submit" :disabled="isPending">
            <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
            <Save v-else class="w-4 h-4" />
            {{ t('system.roles.create.submit') }}
          </Button>
        </div>
      </form>
    </div>
  </div>
</template>
