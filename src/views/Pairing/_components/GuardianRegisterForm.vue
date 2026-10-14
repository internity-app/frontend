<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import type { CallbackTypes } from 'vue3-google-login';
import { useRegisterGuardianMutation } from '@/hooks/Pairing/pairing.mutations';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2, UserPlus } from 'lucide-vue-next';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import type { ClaimPairingResult } from '@/types/Pairing/pairing';

const props = defineProps<{
  code: string;
}>();

const emit = defineEmits<{
  (e: 'registered', result: ClaimPairingResult): void;
}>();

const { t } = useI18n();

const formSchema = computed(() => toTypedSchema(z.object({
  full_name: z.string({ required_error: t('pairing.register.validation.fullNameRequired') }).trim().min(1, t('pairing.register.validation.fullNameRequired')).max(100, t('pairing.register.validation.fullNameMax')),
  email: z.string({ required_error: t('pairing.register.validation.emailRequired') }).trim().min(1, t('pairing.register.validation.emailRequired')).email(t('pairing.register.validation.emailInvalid')).max(255, t('pairing.register.validation.emailMax')),
  phone_number: z.string().trim().max(20, t('pairing.register.validation.phoneMax')),
  relationship: z.string().trim().max(50, t('pairing.register.validation.relationshipMax')),
  password: z.string({ required_error: t('pairing.register.validation.passwordRequired') }).min(8, t('pairing.register.validation.passwordMin')),
})));

const form = useForm({
  validationSchema: formSchema,
  initialValues: {
    full_name: '',
    email: '',
    phone_number: '',
    relationship: '',
    password: '',
  },
});

const { mutate: registerGuardian, isPending } = useRegisterGuardianMutation();

const applyBackendErrors = (error: AxiosError<ApiErrorResponse>) => {
  const backendErrors = error.response?.data?.errors;
  if (error.response?.status !== 422 || !backendErrors) return;
  for (const field of ['full_name', 'email', 'phone_number', 'relationship', 'password'] as const) {
    const message = backendErrors[field]?.[0];
    if (message) form.setFieldError(field, message);
  }
};

const onSubmit = form.handleSubmit((values) => {
  registerGuardian(
    {
      code: props.code,
      payload: {
        full_name: values.full_name,
        email: values.email,
        password: values.password,
        phone_number: values.phone_number || null,
        relationship: values.relationship || null,
        client_type: 'web',
      },
    },
    {
      onSuccess: (res) => emit('registered', res.data.paired_student),
      onError: applyBackendErrors,
    }
  );
});

const handleGoogleCallback = (response: CallbackTypes.CredentialPopupResponse) => {
  if (!response.credential) return;
  registerGuardian(
    { code: props.code, payload: { id_token: response.credential, client_type: 'web' } },
    { onSuccess: (res) => emit('registered', res.data.paired_student) }
  );
};
</script>

<template>
  <div class="space-y-4">
    <form class="space-y-4" @submit="onSubmit">
      <FormField v-slot="{ componentField }" name="full_name">
        <FormItem>
          <FormLabel>{{ t('pairing.register.fullName') }}</FormLabel>
          <FormControl>
            <Input :placeholder="t('pairing.register.fullNamePlaceholder')" class="w-full" v-bind="componentField" />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField v-slot="{ componentField }" name="email">
        <FormItem>
          <FormLabel>{{ t('pairing.register.email') }}</FormLabel>
          <FormControl>
            <Input type="email" :placeholder="t('pairing.register.emailPlaceholder')" class="w-full" v-bind="componentField" />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>

      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <FormField v-slot="{ componentField }" name="phone_number">
          <FormItem>
            <FormLabel>{{ t('pairing.register.phone') }}</FormLabel>
            <FormControl>
              <Input type="tel" :placeholder="t('pairing.register.phonePlaceholder')" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="relationship">
          <FormItem>
            <FormLabel>{{ t('pairing.register.relationship') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t('pairing.register.relationshipPlaceholder')" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <FormField v-slot="{ componentField }" name="password">
        <FormItem>
          <FormLabel>{{ t('pairing.register.password') }}</FormLabel>
          <FormControl>
            <PasswordInput :placeholder="t('pairing.register.passwordPlaceholder')" v-bind="componentField" />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>

      <Button type="submit" variant="navy" class="w-full" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
        <UserPlus v-else class="w-4 h-4" />
        {{ t('pairing.register.submit') }}
      </Button>
    </form>

    <div class="relative py-2">
      <div class="absolute inset-0 flex items-center">
        <span class="w-full border-t border-slate-200" />
      </div>
      <div class="relative flex justify-center text-xs uppercase">
        <span class="bg-white px-2 text-slate-400">{{ t('pairing.register.or') }}</span>
      </div>
    </div>

    <div class="flex justify-center w-full overflow-hidden rounded-full">
      <GoogleLogin :callback="handleGoogleCallback" />
    </div>
  </div>
</template>
