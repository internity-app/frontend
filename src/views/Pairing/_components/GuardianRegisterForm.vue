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
import { ArrowRight, Loader2 } from '@lucide/vue';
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
  full_name: z.string({ error: t('pairing.register.validation.fullNameRequired') }).trim().min(1, t('pairing.register.validation.fullNameRequired')).max(100, t('pairing.register.validation.fullNameMax')),
  email: z.string({ error: t('pairing.register.validation.emailRequired') }).trim().min(1, t('pairing.register.validation.emailRequired')).email(t('pairing.register.validation.emailInvalid')).max(255, t('pairing.register.validation.emailMax')),
  phone_number: z.string().trim().max(20, t('pairing.register.validation.phoneMax')),
  relationship: z.enum(RELATIONSHIPS).or(z.literal('')),
  password: z.string({ error: t('pairing.register.validation.passwordRequired') }).min(8, t('pairing.register.validation.passwordMin')),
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
    <form class="grid gap-4 md:grid-cols-2" @submit="onSubmit">
      <div class="space-y-1.5 md:col-span-2">
        <Label class="text-xs font-semibold text-navy-internity">{{ t('pairing.register.relationship') }}</Label>
        <RadioGroup
          :model-value="form.values.relationship"
          class="grid-cols-3 gap-2.5"
          @update:model-value="(val) => { form.values.relationship = val as Relationship }"
        >
          <RadioGroupItem
            v-for="option in RELATIONSHIPS"
            :key="option"
            :value="option"
            class="h-11 cursor-pointer rounded-xl border border-slate-200 bg-slate-100/80 px-3 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-200/70 focus-visible:ring-3 focus-visible:ring-teal-internity/20 focus-visible:outline-none data-[state=checked]:border-teal-internity data-[state=checked]:bg-teal-internity data-[state=checked]:text-white"
          >
            {{ t(`pairing.register.relationshipOptions.${option}`) }}
          </RadioGroupItem>
        </RadioGroup>
      </div>

      <div class="space-y-1.5">
        <Label for="guardian_full_name" class="text-xs font-semibold text-navy-internity">{{ t('pairing.register.fullName') }}</Label>
        <Input
          id="guardian_full_name"
          v-model="form.values.full_name"
          :placeholder="t('pairing.register.fullNamePlaceholder')"
          class="h-11 rounded-xl border-slate-200 bg-slate-100/80 px-3.5 text-navy-internity placeholder:text-slate-400 focus-visible:border-teal-internity focus-visible:bg-white focus-visible:ring-teal-internity/20"
          autocomplete="name"
        />
      </div>

      <div class="space-y-1.5">
        <Label for="guardian_email" class="text-xs font-semibold text-navy-internity">{{ t('pairing.register.email') }}</Label>
        <Input
          id="guardian_email"
          v-model="form.values.email"
          type="email"
          :placeholder="t('pairing.register.emailPlaceholder')"
          class="h-11 rounded-xl border-slate-200 bg-slate-100/80 px-3.5 text-navy-internity placeholder:text-slate-400 focus-visible:border-teal-internity focus-visible:bg-white focus-visible:ring-teal-internity/20"
          autocomplete="email"
        />
      </div>

      <div class="space-y-1.5">
        <Label for="guardian_phone" class="text-xs font-semibold text-navy-internity">{{ t('pairing.register.phone') }}</Label>
        <Input
          id="guardian_phone"
          v-model="form.values.phone_number"
          type="tel"
          :placeholder="t('pairing.register.phonePlaceholder')"
          class="h-11 rounded-xl border-slate-200 bg-slate-100/80 px-3.5 text-navy-internity placeholder:text-slate-400 focus-visible:border-teal-internity focus-visible:bg-white focus-visible:ring-teal-internity/20"
          autocomplete="tel"
        />
      </div>

      <div class="space-y-1.5">
        <Label for="guardian_password" class="text-xs font-semibold text-navy-internity">{{ t('pairing.register.password') }}</Label>
        <PasswordInput
          id="guardian_password"
          v-model="form.values.password"
          :placeholder="t('pairing.register.passwordPlaceholder')"
          class="h-11 rounded-xl border-slate-200 bg-slate-100/80 px-3.5 text-navy-internity placeholder:text-slate-400 focus-visible:border-teal-internity focus-visible:bg-white focus-visible:ring-teal-internity/20"
          autocomplete="new-password"
        />
      </div>

      <Button
        type="submit"
        variant="teal"
        class="mt-1 h-12 w-full rounded-xl text-sm font-semibold shadow-md shadow-teal-internity/25 md:col-span-2"
        :disabled="isPending"
      >
        <Loader2 v-if="isPending" class="size-4 animate-spin" />
        <template v-else>
          <span>{{ t('pairing.register.submit') }}</span>
          <ArrowRight class="size-4" />
        </template>
      </Button>

      <div ref="googleBox" class="flex min-h-11 w-full items-center justify-center md:col-span-2">
        <GoogleLogin
          v-if="googleWidth"
          :key="`${googleWidth}-${currentLocale}`"
          :callback="handleGoogleCallback"
          :button-config="{ width: googleWidth, shape: 'rectangular', theme: 'outline', size: 'large', text: 'signup_with', logo_alignment: 'center', locale: currentLocale }"
        />
      </div>
    </form>
  </div>
</template>
