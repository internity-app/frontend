<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { useChangePasswordMutation } from '@/hooks/Authentication/settings.mutations';
import { useAuthStore } from '@/lib/stores/auth';
import { PasswordInput } from '@/components/ui/password-input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Loader2, Save } from '@lucide/vue';
import type { ChangePasswordPayload } from '@/types/Authentication/Auth';

const { t } = useI18n();
const authStore = useAuthStore();
const canSubmit = computed(() => authStore.hasPermission('auth:update') || !!authStore.user?.must_change_password);

const formSchema = computed(() => z.object({
  current_password: z.string({ required_error: t('settings.password.validation.currentRequired') }).min(1, t('settings.password.validation.currentRequired')),
  password: z.string({ required_error: t('settings.password.validation.newRequired') }).min(8, t('settings.password.validation.newMin')),
  password_confirmation: z.string({ required_error: t('settings.password.validation.confirmRequired') }).min(1, t('settings.password.validation.confirmRequired')),
}).refine((data) => data.password === data.password_confirmation, {
  message: t('settings.password.validation.mismatch'),
  path: ['password_confirmation'],
}));

const form = useZodForm({
  schema: formSchema,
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
    <div class="space-y-2">
      <Label>{{ t('settings.password.current') }}</Label>
      <PasswordInput v-model="form.values.current_password" :placeholder="t('settings.password.currentPlaceholder')" />
    </div>

    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div class="space-y-2">
        <Label>{{ t('settings.password.new') }}</Label>
        <PasswordInput v-model="form.values.password" :placeholder="t('settings.password.newPlaceholder')" />
      </div>

      <div class="space-y-2">
        <Label>{{ t('settings.password.confirm') }}</Label>
        <PasswordInput v-model="form.values.password_confirmation" :placeholder="t('settings.password.confirmPlaceholder')" />
      </div>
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
