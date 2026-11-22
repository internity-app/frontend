<script setup lang="ts">
import { computed, ref } from 'vue';
import { useElementSize } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import { RadioGroupItem } from 'reka-ui';
import * as z from 'zod';
import type { CallbackTypes } from 'vue3-google-login';
import { useRegisterGuardianMutation } from '@/hooks/Pairing/pairing.mutations';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PasswordInput } from '@/components/ui/password-input';
import { RadioGroup } from '@/components/ui/radio-group';
import { Loader2, UserPlus } from '@lucide/vue';
import { currentLocale } from '@/lib/locale';
import type { ClaimPairingResult } from '@/types/Pairing/pairing';

const props = defineProps<{
  code: string;
}>();

const emit = defineEmits<{
  (e: 'registered', result: ClaimPairingResult): void;
}>();

const { t } = useI18n();

const RELATIONSHIPS = ['Ayah', 'Ibu', 'Saudara'] as const;
type Relationship = (typeof RELATIONSHIPS)[number] | '';

const formSchema = computed(() => z.object({
  full_name: z.string({ required_error: t('pairing.register.validation.fullNameRequired') }).trim().min(1, t('pairing.register.validation.fullNameRequired')).max(100, t('pairing.register.validation.fullNameMax')),
  email: z.string({ required_error: t('pairing.register.validation.emailRequired') }).trim().min(1, t('pairing.register.validation.emailRequired')).email(t('pairing.register.validation.emailInvalid')).max(255, t('pairing.register.validation.emailMax')),
  phone_number: z.string().trim().max(20, t('pairing.register.validation.phoneMax')),
  relationship: z.enum(RELATIONSHIPS).or(z.literal('')),
  password: z.string({ required_error: t('pairing.register.validation.passwordRequired') }).min(8, t('pairing.register.validation.passwordMin')),
}));

const form = useZodForm({
  schema: formSchema,
  initialValues: {
    full_name: '',
    email: '',
    phone_number: '',
    relationship: '' as Relationship,
    password: '',
  },
});

const { mutate: registerGuardian, isPending } = useRegisterGuardianMutation();

const googleBox = ref<HTMLElement | null>(null);
const { width: boxWidth } = useElementSize(googleBox);
const googleWidth = computed(() => (boxWidth.value > 0 ? String(Math.min(400, Math.max(200, Math.round(boxWidth.value)))) : ''));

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
    <form class="grid gap-x-6 gap-y-4 md:grid-cols-2" @submit="onSubmit">
      <div class="space-y-2 md:col-span-2">
        <Label class="text-sm font-medium text-slate-900">{{ t('pairing.register.relationship') }}</Label>
        <RadioGroup
          :model-value="form.values.relationship"
          class="grid-cols-3 gap-2"
          @update:model-value="(val) => { form.values.relationship = val as Relationship }"
        >
          <RadioGroupItem
            v-for="option in RELATIONSHIPS"
            :key="option"
            :value="option"
            class="h-11 rounded-md border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 focus-visible:ring-3 focus-visible:ring-navy-internity/15 focus-visible:outline-none data-[state=checked]:border-navy-internity data-[state=checked]:bg-navy-internity data-[state=checked]:text-white"
          >
            {{ t(`pairing.register.relationshipOptions.${option}`) }}
          </RadioGroupItem>
        </RadioGroup>
      </div>

      <div class="space-y-2">
        <Label class="text-sm font-medium text-slate-900">{{ t('pairing.register.fullName') }}</Label>
        <Input v-model="form.values.full_name" :placeholder="t('pairing.register.fullNamePlaceholder')" class="h-11 rounded-md border-slate-200 bg-white placeholder:text-slate-400" autocomplete="name" />
      </div>

      <div class="space-y-2">
        <Label class="text-sm font-medium text-slate-900">{{ t('pairing.register.email') }}</Label>
        <Input v-model="form.values.email" type="email" :placeholder="t('pairing.register.emailPlaceholder')" class="h-11 rounded-md border-slate-200 bg-white placeholder:text-slate-400" autocomplete="email" />
      </div>

      <div class="space-y-2">
        <Label class="text-sm font-medium text-slate-900">{{ t('pairing.register.phone') }}</Label>
        <Input v-model="form.values.phone_number" type="tel" :placeholder="t('pairing.register.phonePlaceholder')" class="h-11 rounded-md border-slate-200 bg-white placeholder:text-slate-400" autocomplete="tel" />
      </div>

      <div class="space-y-2">
        <Label class="text-sm font-medium text-slate-900">{{ t('pairing.register.password') }}</Label>
        <PasswordInput v-model="form.values.password" :placeholder="t('pairing.register.passwordPlaceholder')" class="h-11 rounded-md border-slate-200 bg-white placeholder:text-slate-400" autocomplete="new-password" />
      </div>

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
