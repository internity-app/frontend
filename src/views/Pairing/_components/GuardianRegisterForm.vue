<script setup lang="ts">
import { computed, ref } from 'vue';
import { useElementSize } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import { RadioGroupItem } from 'reka-ui';
import * as z from 'zod';
import type { CallbackTypes } from 'vue3-google-login';
import { useRegisterGuardianMutation } from '@/hooks/Pairing/pairing.mutations';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { RadioGroup } from '@/components/ui/radio-group';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2, UserPlus } from '@lucide/vue';
import { currentLocale } from '@/lib/locale';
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

const RELATIONSHIPS = ['Ayah', 'Ibu', 'Saudara'] as const;

const formSchema = computed(() => z.object({
  full_name: z.string({ required_error: t('pairing.register.validation.fullNameRequired') }).trim().min(1, t('pairing.register.validation.fullNameRequired')).max(100, t('pairing.register.validation.fullNameMax')),
  email: z.string({ required_error: t('pairing.register.validation.emailRequired') }).trim().min(1, t('pairing.register.validation.emailRequired')).email(t('pairing.register.validation.emailInvalid')).max(255, t('pairing.register.validation.emailMax')),
  phone_number: z.string().trim().max(20, t('pairing.register.validation.phoneMax')),
  relationship: z.enum(RELATIONSHIPS).or(z.literal('')),
  password: z.string({ required_error: t('pairing.register.validation.passwordRequired') }).min(8, t('pairing.register.validation.passwordMin')),
}));

const form = useForm({
  validationSchema: formSchema,
  initialValues: {
    full_name: '',
    email: '',
    phone_number: '',
    relationship: '' as (typeof RELATIONSHIPS)[number] | '',
    password: '',
  },
});

const { mutate: registerGuardian, isPending } = useRegisterGuardianMutation();

/** Google hanya menerima lebar tombol 200 sampai 400 piksel, jadi tombol dibuat sepenuh wadah dalam batas itu. */
const googleBox = ref<HTMLElement | null>(null);
const { width: boxWidth } = useElementSize(googleBox);
const googleWidth = computed(() => (boxWidth.value > 0 ? String(Math.min(400, Math.max(200, Math.round(boxWidth.value)))) : ''));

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
  <div>
    <form class="grid gap-x-6 gap-y-0 md:grid-cols-2" @submit="onSubmit">
      <FormField v-slot="{ value, handleChange }" name="relationship">
        <FormItem class="relative pb-5 md:col-span-2">
          <FormLabel class="text-sm font-medium text-slate-900">{{ t('pairing.register.relationship') }}</FormLabel>
          <RadioGroup :model-value="value" class="grid-cols-3 gap-2" @update:model-value="handleChange">
            <RadioGroupItem
              v-for="option in RELATIONSHIPS"
              :key="option"
              :value="option"
              class="h-11 rounded-md border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 focus-visible:ring-3 focus-visible:ring-navy-internity/15 focus-visible:outline-none data-[state=checked]:border-navy-internity data-[state=checked]:bg-navy-internity data-[state=checked]:text-white"
            >
              {{ t(`pairing.register.relationshipOptions.${option}`) }}
            </RadioGroupItem>
          </RadioGroup>
          <FormMessage class="absolute bottom-0 left-0 text-xs leading-4" />
        </FormItem>
      </FormField>

      <FormField v-slot="{ componentField }" name="full_name">
        <FormItem class="relative pb-5">
          <FormLabel class="text-sm font-medium text-slate-900">{{ t('pairing.register.fullName') }}</FormLabel>
          <FormControl>
            <Input :placeholder="t('pairing.register.fullNamePlaceholder')" class="h-11 rounded-md border-slate-200 bg-white placeholder:text-slate-400" autocomplete="name" v-bind="componentField" />
          </FormControl>
          <FormMessage class="absolute bottom-0 left-0 text-xs leading-4" />
        </FormItem>
      </FormField>

      <FormField v-slot="{ componentField }" name="email">
        <FormItem class="relative pb-5">
          <FormLabel class="text-sm font-medium text-slate-900">{{ t('pairing.register.email') }}</FormLabel>
          <FormControl>
            <Input type="email" :placeholder="t('pairing.register.emailPlaceholder')" class="h-11 rounded-md border-slate-200 bg-white placeholder:text-slate-400" autocomplete="email" v-bind="componentField" />
          </FormControl>
          <FormMessage class="absolute bottom-0 left-0 text-xs leading-4" />
        </FormItem>
      </FormField>

      <FormField v-slot="{ componentField }" name="phone_number">
        <FormItem class="relative pb-5">
          <FormLabel class="text-sm font-medium text-slate-900">{{ t('pairing.register.phone') }}</FormLabel>
          <FormControl>
            <Input type="tel" :placeholder="t('pairing.register.phonePlaceholder')" class="h-11 rounded-md border-slate-200 bg-white placeholder:text-slate-400" autocomplete="tel" v-bind="componentField" />
          </FormControl>
          <FormMessage class="absolute bottom-0 left-0 text-xs leading-4" />
        </FormItem>
      </FormField>

      <FormField v-slot="{ componentField }" name="password">
        <FormItem class="relative pb-5">
          <FormLabel class="text-sm font-medium text-slate-900">{{ t('pairing.register.password') }}</FormLabel>
          <FormControl>
            <PasswordInput :placeholder="t('pairing.register.passwordPlaceholder')" class="h-11 rounded-md border-slate-200 bg-white placeholder:text-slate-400" autocomplete="new-password" v-bind="componentField" />
          </FormControl>
          <FormMessage class="absolute bottom-0 left-0 text-xs leading-4" />
        </FormItem>
      </FormField>

      <Button type="submit" variant="navy" class="h-11 w-full rounded-md text-sm font-semibold md:col-span-2" :disabled="isPending">
        <Loader2 v-if="isPending" class="size-4 animate-spin" />
        <UserPlus v-else class="size-4" />
        {{ t('pairing.register.submit') }}
      </Button>

      <div class="relative py-1 md:col-span-2">
        <div class="absolute inset-0 flex items-center">
          <span class="w-full border-t border-slate-200" />
        </div>
        <p class="relative mx-auto w-fit bg-white px-3 text-xs text-slate-400 uppercase">{{ t('pairing.register.or') }}</p>
      </div>

      <div ref="googleBox" class="flex h-10 w-full items-center justify-center md:col-span-2">
        <GoogleLogin
          v-if="googleWidth"
          :key="`${googleWidth}-${currentLocale}`"
          :callback="handleGoogleCallback"
          :button-config="{ width: googleWidth, shape: 'pill', theme: 'outline', size: 'large', text: 'signin_with', logo_alignment: 'center', locale: currentLocale }"
        />
      </div>
    </form>
  </div>
</template>
