<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { useChangePasswordMutation } from '@/hooks/Authentication/settings.mutations';
import { useAuthStore } from '@/stores/auth';
import { PasswordInput } from '@/components/ui/password-input';
import { Button } from '@/components/ui/button';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2, Save } from 'lucide-vue-next';
import type { ChangePasswordPayload } from '@/types/Authentication/Auth';

const { t } = useI18n();
const authStore = useAuthStore();
const canSubmit = computed(() => authStore.hasPermission('auth:update') || !!authStore.user?.must_change_password);

const formSchema = computed(() => toTypedSchema(z.object({
  current_password: z.string({ required_error: t('settings.password.validation.currentRequired') }).min(1, t('settings.password.validation.currentRequired')),
  password: z.string({ required_error: t('settings.password.validation.newRequired') }).min(8, t('settings.password.validation.newMin')),
  password_confirmation: z.string({ required_error: t('settings.password.validation.confirmRequired') }).min(1, t('settings.password.validation.confirmRequired')),
}).refine((data) => data.password === data.password_confirmation, {
  message: t('settings.password.validation.mismatch'),
  path: ['password_confirmation'],
})));

const form = useForm({
  validationSchema: formSchema,
  initialValues: {
    current_password: '',
    password: '',
    password_confirmation: '',
  },
});

const { mutate: changePassword, isPending } = useChangePasswordMutation();

const onSubmit = form.handleSubmit((values) => {
  const payload: ChangePasswordPayload = values;
  changePassword(payload);
});
</script>

<template>
  <form @submit="onSubmit" class="space-y-4">
    <FormField v-slot="{ componentField }" name="current_password">
      <FormItem class="space-y-2">
        <FormLabel>{{ t('settings.password.current') }}</FormLabel>
        <FormControl>
          <PasswordInput v-bind="componentField" :placeholder="t('settings.password.currentPlaceholder')" />
        </FormControl>
        <FormMessage />
      </FormItem>
    </FormField>

    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <FormField v-slot="{ componentField }" name="password">
        <FormItem class="space-y-2">
          <FormLabel>{{ t('settings.password.new') }}</FormLabel>
          <FormControl>
            <PasswordInput v-bind="componentField" :placeholder="t('settings.password.newPlaceholder')" />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField v-slot="{ componentField }" name="password_confirmation">
        <FormItem class="space-y-2">
          <FormLabel>{{ t('settings.password.confirm') }}</FormLabel>
          <FormControl>
            <PasswordInput v-bind="componentField" :placeholder="t('settings.password.confirmPlaceholder')" />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>
    </div>

    <div class="flex justify-end pt-3 border-t border-slate-200">
      <Button type="submit" variant="navy" :disabled="isPending || !canSubmit">
        <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
        <Save v-else class="w-4 h-4" />
        {{ t('settings.password.submit') }}
      </Button>
    </div>
  </form>
</template>
