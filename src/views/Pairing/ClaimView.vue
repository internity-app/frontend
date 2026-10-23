<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { useAuthStore } from '@/stores/auth';
import { usePairingPreviewQuery } from '@/hooks/Pairing/pairing.queries';
import { useClaimPairingMutation } from '@/hooks/Pairing/pairing.mutations';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2, Link2, CheckCircle2, AlertCircle, GraduationCap, School, LogIn } from 'lucide-vue-next';
import type { ClaimPairingResult } from '@/types/Pairing/pairing';
import GuardianRegisterForm from './_components/GuardianRegisterForm.vue';
import LocaleSwitcher from '@/components/layout/LocaleSwitcher.vue';
import AuthBackdrop from '@/components/ui/AuthBackdrop.vue';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const code = computed(() => String(route.params.code ?? '').trim());

const { data: previewData, isLoading, error: previewError } = usePairingPreviewQuery(code);
const { mutate: claimPairing, isPending: isClaiming } = useClaimPairingMutation();

const preview = computed(() => previewData.value?.data);
const previewErrorMessage = computed(() => previewError.value?.response?.data?.message ?? t('pairing.invalid.defaultMessage'));
const claimed = ref<ClaimPairingResult | null>(null);

const codeSchema = computed(() => toTypedSchema(z.object({
  code: z.string().trim().min(1, t('pairing.code.required')).max(64, t('pairing.code.maxLength')),
})));
const { handleSubmit } = useForm<{ code: string }>({
  validationSchema: codeSchema,
  initialValues: { code: '' },
});

const onSubmitCode = handleSubmit((values) => {
  router.push({ name: 'pairing.claim', params: { code: values.code } });
});

const goToLogin = () => {
  router.push({ name: 'login', query: { redirect: route.fullPath } });
};

const handleClaim = () => {
  claimPairing({ code: code.value }, {
    onSuccess: (res) => {
      claimed.value = res.data;
    }
  });
};
</script>

<template>
  <div class="relative isolate flex min-h-screen items-center justify-center font-sans p-4 sm:p-8">
    <AuthBackdrop />
    <div class="absolute right-4 top-4 sm:right-8 sm:top-8">
      <LocaleSwitcher />
    </div>

    <div class="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl shadow-navy-internity/10 space-y-6">
      <div class="flex items-center gap-3">
        <img src="/InternityLogoTransparant.svg" :alt="t('pairing.logoAlt')" class="w-9 h-9 object-contain" />
        <div>
          <h1 class="text-lg font-bold text-navy-internity leading-tight">{{ t('pairing.title') }}</h1>
          <p class="text-sm text-slate-500">{{ t('pairing.subtitle') }}</p>
        </div>
      </div>

      <form v-if="!code" class="space-y-4" @submit.prevent="onSubmitCode">
        <FormField v-slot="{ componentField }" name="code">
          <FormItem>
            <FormLabel>{{ t('pairing.code.label') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t('pairing.code.placeholder')" class="w-full font-mono tracking-widest" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
        <Button type="submit" variant="navy" class="w-full">
          <Link2 class="w-4 h-4" />
          {{ t('pairing.code.continue') }}
        </Button>
        <p class="text-xs text-slate-500">{{ t('pairing.code.hint') }}</p>
      </form>

      <div v-else-if="isLoading" class="flex justify-center py-10">
        <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
      </div>

      <div v-else-if="claimed" class="space-y-5 text-center">
        <CheckCircle2 class="w-14 h-14 mx-auto text-teal-internity" />
        <div class="space-y-1">
          <h2 class="text-lg font-bold text-navy-internity">{{ t('pairing.claimed.title') }}</h2>
          <i18n-t keypath="pairing.claimed.description" tag="p" scope="global" class="text-sm text-slate-600">
            <template #name><strong>{{ claimed.student_name }}</strong></template>
            <template #className>{{ claimed.class_name ? t('pairing.claimed.classSuffix', { name: claimed.class_name }) : '' }}</template>
            <template #schoolName>{{ claimed.school_name ? t('pairing.claimed.schoolSuffix', { name: claimed.school_name }) : '' }}</template>
          </i18n-t>
        </div>
        <Button variant="navy" class="w-full" @click="router.push('/dashboard')">{{ t('pairing.claimed.openDashboard') }}</Button>
      </div>

      <div v-else-if="previewError || !preview" class="space-y-5 text-center">
        <AlertCircle class="w-14 h-14 mx-auto text-red-500" />
        <div class="space-y-1">
          <h2 class="text-lg font-bold text-navy-internity">{{ t('pairing.invalid.title') }}</h2>
          <p class="text-sm text-slate-600">{{ previewErrorMessage }}</p>
          <p class="text-xs text-slate-500">{{ t('pairing.invalid.hint') }}</p>
        </div>
        <Button variant="outline" class="w-full" @click="router.push({ name: 'pairing.claim' })">{{ t('pairing.invalid.enterAnother') }}</Button>
      </div>

      <div v-else class="space-y-5">
        <div class="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
          <div class="flex items-center justify-between">
            <span class="text-xs font-semibold uppercase text-slate-500">{{ t('pairing.preview.student') }}</span>
            <Badge variant="success">{{ t('pairing.preview.valid') }}</Badge>
          </div>
          <div class="flex items-center gap-3">
            <GraduationCap class="w-5 h-5 text-teal-internity shrink-0" />
            <div>
              <p class="font-bold text-navy-internity">{{ preview.student_name }}</p>
              <p v-if="preview.class_name" class="text-sm text-slate-500">{{ t('pairing.preview.class', { name: preview.class_name }) }}</p>
            </div>
          </div>
          <div v-if="preview.school_name" class="flex items-center gap-3">
            <School class="w-5 h-5 text-teal-internity shrink-0" />
            <p class="text-sm text-slate-600">{{ preview.school_name }}</p>
          </div>
        </div>

        <div v-if="authStore.isAuthenticated" class="space-y-3">
          <p class="text-sm text-slate-600">
            {{ t('pairing.authenticated.signedInAs', { name: authStore.user?.full_name ?? t('pairing.authenticated.defaultUser') }) }}
          </p>
          <Button variant="navy" class="w-full" :disabled="isClaiming" @click="handleClaim">
            <Loader2 v-if="isClaiming" class="w-4 h-4 animate-spin" />
            <Link2 v-else class="w-4 h-4" />
            {{ t('pairing.authenticated.connect') }}
          </Button>
        </div>

        <div v-else class="space-y-4">
          <p class="text-sm text-slate-600">{{ t('pairing.guest.createAccount') }}</p>
          <GuardianRegisterForm :code="code" @registered="claimed = $event" />
          <div class="space-y-2 border-t border-slate-200 pt-4">
            <p class="text-sm text-slate-600">{{ t('pairing.guest.haveAccount') }}</p>
            <Button variant="outline" class="w-full" @click="goToLogin">
              <LogIn class="w-4 h-4" />
              {{ t('pairing.guest.login') }}
            </Button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
