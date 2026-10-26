<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import {
  FormControl, FormField, FormItem, FormLabel, FormMessage
} from '@/components/ui/form';
import { useCreateRoleMutation } from '@/hooks/System/Roles/role.mutations';
import { useAuthStore } from '@/stores/auth';
import { Shield, Loader2, Save, X } from 'lucide-vue-next';
import type { StoreRolePayload, RoleType } from '@/types/System/Roles/role';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';

const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();

const formSchema = computed(() => toTypedSchema(z.object({
  name: z.string().trim().min(1, t('system.roles.validation.nameRequired')).max(100, t('system.roles.validation.nameMax')),
  role_type: z.enum(['student', 'school', 'company', 'guardian'], {
    required_error: t('system.roles.validation.typeRequired'),
    invalid_type_error: t('system.roles.validation.typeInvalid'),
  }),
  description: z.string().optional().nullable(),
})));

const form = useForm({
  validationSchema: formSchema,
  initialValues: {
    name: '',
    role_type: 'school',
    description: '',
  },
});

const { mutate: createRole, isPending } = useCreateRoleMutation();

const onSubmit = form.handleSubmit((values) => {
  const payload: StoreRolePayload = {
    name: values.name,
    role_type: values.role_type,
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
        <FormField v-slot="{ field }" name="name">
          <FormItem class="space-y-2">
            <FormLabel>{{ t('system.roles.create.name') }} <span class="text-red-500">*</span></FormLabel>
            <FormControl>
              <Input v-bind="field" :placeholder="t('system.roles.create.namePlaceholder')" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="role_type">
          <FormItem class="space-y-2">
            <FormLabel>{{ t('system.roles.create.roleType') }} <span class="text-red-500">*</span></FormLabel>
            <Select :model-value="form.values.role_type" @update:model-value="form.setFieldValue('role_type', $event as RoleType)">
              <FormControl>
                <SelectTrigger>
                  <SelectValue :placeholder="t('system.roles.create.roleTypePlaceholder')" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-if="authStore.isSuperAdmin" value="student">{{ t('system.roles.typeOptions.student') }}</SelectItem>
                <SelectItem value="school">{{ t('system.roles.typeOptions.school') }}</SelectItem>
                <SelectItem v-if="authStore.isSuperAdmin" value="company">{{ t('system.roles.typeOptions.company') }}</SelectItem>
                <SelectItem v-if="authStore.isSuperAdmin" value="guardian">{{ t('system.roles.typeOptions.guardian') }}</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ field }" name="description">
          <FormItem class="space-y-2">
            <FormLabel>{{ t('system.roles.create.description') }}</FormLabel>
            <FormControl>
              <Textarea 
                v-bind="field"
                rows="4"
                :placeholder="t('system.roles.create.descriptionPlaceholder')"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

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
