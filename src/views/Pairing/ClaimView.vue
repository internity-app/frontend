<script setup lang="ts">
import { computed, ref } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import { PinInputInput, PinInputRoot } from 'reka-ui';
import * as z from 'zod';
import { useAuthStore } from '@/lib/stores/auth';
import { usePairingPreviewQuery } from '@/hooks/Pairing/pairing.queries';
import { useClaimPairingMutation } from '@/hooks/Pairing/pairing.mutations';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, ArrowRight, CircleAlert, CircleCheck, Link2, Loader2 } from '@lucide/vue';
import type { ClaimPairingResult } from '@/types/Pairing/pairing';
import GuardianRegisterForm from './_components/GuardianRegisterForm.vue';
import AuthSplitLayout from '@/components/layout/AuthSplitLayout.vue';

const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const CODE_LENGTH = 6;

const code = computed(() => String(route.params.code ?? '').trim());

const { data: previewData, isLoading, error: previewError } = usePairingPreviewQuery(code);
const { mutate: claimPairing, isPending: isClaiming } = useClaimPairingMutation();

const preview = computed(() => previewData.value?.data);
const previewErrorMessage = computed(() => previewError.value?.response?.data?.message ?? t('pairing.invalid.defaultMessage'));
const claimed = ref<ClaimPairingResult | null>(null);

const showRegisterForm = computed(() => !!code.value && !!preview.value && !previewError.value && !claimed.value && !authStore.isAuthenticated);
const previewMeta = computed(() => {
  if (!preview.value) return '';
  return [preview.value.class_name, preview.value.school_name].filter(Boolean).join(' - ');
});

const codeSchema = computed(() => z.object({
  code: z.string().trim().length(CODE_LENGTH, t('pairing.code.length')),
}));
const { values, handleSubmit } = useZodForm<{ code: string }>({
  schema: codeSchema,
  initialValues: { code: '' },
});
const codeDigits = ref<string[]>([]);
const setCodeDigits = (digits: string[]) => {
  codeDigits.value = digits.map((digit) => digit.toUpperCase());
  values.code = codeDigits.value.join('');
};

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
  <AuthSplitLayout
    :wide="showRegisterForm"
    :title="showRegisterForm ? t('pairing.heroTitleRegister') : t('pairing.heroTitle')"
    :description="showRegisterForm ? t('pairing.heroDescriptionRegister') : t('pairing.heroDescription')"
  >
    <form v-if="!code" class="mx-auto w-full max-w-sm" @submit.prevent="onSubmitCode">
      <div class="text-center">
        <h2 class="text-3xl font-bold tracking-tight text-navy-internity sm:text-4xl">{{ t('pairing.title') }}</h2>
        <p class="mt-2 text-sm text-slate-500">{{ t('pairing.code.subtitle') }}</p>
      </div>

      <PinInputRoot
        :model-value="codeDigits"
        :aria-label="t('pairing.code.label')"
        class="mt-7 flex justify-center gap-2 sm:gap-2.5"
        @update:model-value="setCodeDigits"
        @complete="onSubmitCode()"
      >
        <PinInputInput
          v-for="(_, index) in CODE_LENGTH"
          :key="index"
          :index="index"
          class="h-12 w-11 rounded-xl border border-slate-200 bg-slate-100/80 text-center text-xl font-bold text-navy-internity uppercase transition-all outline-none focus-visible:border-teal-internity focus-visible:bg-white focus-visible:ring-3 focus-visible:ring-teal-internity/20 sm:size-13"
        />
      </PinInputRoot>

      <Button type="submit" variant="teal" class="mt-6 h-12 w-full rounded-xl text-sm font-semibold shadow-md shadow-teal-internity/25">
        <span>{{ t('pairing.code.continue') }}</span>
        <ArrowRight class="size-4" />
      </Button>
      <p class="mt-3.5 text-center text-xs text-slate-400">{{ t('pairing.code.hint') }}</p>
    </form>

    <div v-else-if="isLoading" class="flex justify-center py-12">
      <Loader2 class="size-8 animate-spin text-teal-internity" />
    </div>

    <div v-else-if="claimed" class="mx-auto w-full max-w-sm space-y-5 text-center">
      <div class="mx-auto flex size-16 items-center justify-center rounded-full bg-teal-soft-internity/50 text-teal-internity">
        <CircleCheck class="size-8" />
      </div>
      <div class="space-y-1">
        <h2 class="text-3xl font-bold tracking-tight text-navy-internity sm:text-4xl">{{ t('pairing.claimed.title') }}</h2>
        <i18n-t keypath="pairing.claimed.description" tag="p" scope="global" class="text-sm text-slate-600">
          <template #name><strong>{{ claimed.student_name }}</strong></template>
          <template #className>{{ claimed.class_name ? t('pairing.claimed.classSuffix', { name: claimed.class_name }) : '' }}</template>
          <template #schoolName>{{ claimed.school_name ? t('pairing.claimed.schoolSuffix', { name: claimed.school_name }) : '' }}</template>
        </i18n-t>
      </div>
      <Button variant="teal" class="h-12 w-full rounded-xl text-sm font-semibold shadow-md shadow-teal-internity/25" @click="router.push('/dashboard')">
        <span>{{ t('pairing.claimed.openDashboard') }}</span>
        <ArrowRight class="size-4" />
      </Button>
    </div>

    <div v-else-if="previewError || !preview" class="mx-auto w-full max-w-sm space-y-5 text-center">
      <div class="mx-auto flex size-16 items-center justify-center rounded-full bg-red-50 text-red-600">
        <CircleAlert class="size-8" />
      </div>
      <div class="space-y-1">
        <h2 class="text-3xl font-bold tracking-tight text-navy-internity sm:text-4xl">{{ t('pairing.invalid.title') }}</h2>
        <p class="text-sm text-slate-600">{{ previewErrorMessage }}</p>
        <p class="text-sm text-slate-400">{{ t('pairing.invalid.hint') }}</p>
      </div>
      <Button variant="outline" class="h-11 w-full rounded-xl border-slate-200 text-sm font-semibold text-navy-internity" @click="router.push({ name: 'pairing.claim' })">
        {{ t('pairing.invalid.enterAnother') }}
      </Button>
    </div>

    <div v-else :class="showRegisterForm ? 'w-full' : 'mx-auto w-full max-w-sm'">
      <div class="text-center">
        <h2 class="text-3xl font-bold tracking-tight text-navy-internity sm:text-4xl">
          {{ showRegisterForm ? t('pairing.registerTitle') : t('pairing.title') }}
        </h2>
        <p class="mt-2 text-sm text-slate-500">{{ t('pairing.subtitle') }}</p>
      </div>

      <div class="mt-5 flex items-center justify-between gap-3 rounded-xl border border-teal-internity/30 bg-teal-soft-internity/20 px-4 py-3.5">
        <div class="min-w-0">
          <p class="truncate text-sm font-bold text-navy-internity">{{ preview.student_name }}</p>
          <p v-if="previewMeta" class="mt-0.5 truncate text-xs text-slate-600">{{ previewMeta }}</p>
        </div>
        <Badge variant="success" class="shrink-0 rounded-full px-3 py-0.5">{{ t('pairing.preview.valid') }}</Badge>
      </div>

      <div v-if="authStore.isAuthenticated" class="mt-6 space-y-4">
        <p class="text-center text-sm text-slate-600">
          {{ t('pairing.authenticated.signedInAs', { name: authStore.user?.full_name ?? t('pairing.authenticated.defaultUser') }) }}
        </p>
        <Button variant="teal" class="h-12 w-full rounded-xl text-sm font-semibold shadow-md shadow-teal-internity/25" :disabled="isClaiming" @click="handleClaim">
          <Loader2 v-if="isClaiming" class="size-4 animate-spin" />
          <Link2 v-else class="size-4" />
          {{ t('pairing.authenticated.connect') }}
        </Button>
      </div>

      <GuardianRegisterForm v-else class="mt-5" :code="code" @registered="claimed = $event" />
    </div>

    <template v-if="!code || showRegisterForm" #footer>
      <RouterLink
        v-if="!code"
        to="/login"
        class="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-teal-internity transition-colors hover:bg-teal-soft-internity/25 hover:text-teal-dark-internity"
      >
        <ArrowLeft class="size-3.5" />
        {{ t('auth.forgot.back') }}
      </RouterLink>

      <p v-else class="text-xs font-medium text-slate-500">
        {{ t('pairing.guest.haveAccount') }}
        <button type="button" class="font-semibold text-teal-internity underline-offset-4 hover:underline" @click="goToLogin">
          {{ t('pairing.guest.login') }}
        </button>
      </p>
    </template>
  </AuthSplitLayout>
</template>
