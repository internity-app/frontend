<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import { PinInputInput, PinInputRoot } from 'reka-ui';
import * as z from 'zod';
import { useAuthStore } from '@/stores/auth';
import { usePairingPreviewQuery } from '@/hooks/Pairing/pairing.queries';
import { useClaimPairingMutation } from '@/hooks/Pairing/pairing.mutations';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Link2, CircleCheck, CircleAlert, GraduationCap } from '@lucide/vue';
import type { ClaimPairingResult } from '@/types/Pairing/pairing';
import GuardianRegisterForm from './_components/GuardianRegisterForm.vue';
import AuthSplitLayout from '@/components/ui/AuthSplitLayout.vue';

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

const codeSchema = computed(() => z.object({
  code: z.string().trim().length(CODE_LENGTH, t('pairing.code.length')),
}));
const { handleSubmit, defineField, errors } = useForm<{ code: string }>({
  validationSchema: codeSchema,
  initialValues: { code: '' },
});
const [codeValue] = defineField('code');
const codeDigits = ref<string[]>([]);
const setCodeDigits = (digits: string[]) => {
  codeDigits.value = digits.map((digit) => digit.toUpperCase());
  codeValue.value = codeDigits.value.join('');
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
  <AuthSplitLayout :wide="showRegisterForm" :title="t('pairing.heroTitle')" :description="t('pairing.heroDescription')">
    <form v-if="!code" class="mx-auto w-full max-w-86" @submit.prevent="onSubmitCode">
      <div class="text-center">
        <h2 class="text-4xl font-bold tracking-tight text-navy-internity">{{ t('pairing.title') }}</h2>
        <p class="mt-2 text-sm text-slate-400">{{ t('pairing.code.subtitle') }}</p>
      </div>

      <PinInputRoot
        :model-value="codeDigits"
        :aria-label="t('pairing.code.label')"
        class="mt-8 flex justify-between gap-2"
        @update:model-value="setCodeDigits"
        @complete="onSubmitCode()"
      >
        <PinInputInput
          v-for="(_, index) in CODE_LENGTH"
          :key="index"
          :index="index"
          class="h-11 w-12 rounded-md border border-slate-200 bg-white text-center text-xl font-bold text-navy-internity uppercase shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-navy-internity focus-visible:ring-3 focus-visible:ring-navy-internity/15"
        />
      </PinInputRoot>
      <p v-if="errors.code" class="mt-2 text-center text-sm font-medium text-destructive">{{ errors.code }}</p>

      <Button type="submit" variant="navy" class="mt-8 h-12 w-full rounded-full text-sm font-semibold shadow-md shadow-navy-internity/20">
        <Link2 class="size-4" />
        {{ t('pairing.code.continue') }}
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
        <h2 class="text-4xl font-bold tracking-tight text-navy-internity">{{ t('pairing.claimed.title') }}</h2>
        <i18n-t keypath="pairing.claimed.description" tag="p" scope="global" class="text-sm text-slate-600">
          <template #name><strong>{{ claimed.student_name }}</strong></template>
          <template #className>{{ claimed.class_name ? t('pairing.claimed.classSuffix', { name: claimed.class_name }) : '' }}</template>
          <template #schoolName>{{ claimed.school_name ? t('pairing.claimed.schoolSuffix', { name: claimed.school_name }) : '' }}</template>
        </i18n-t>
      </div>
      <Button variant="navy" class="h-12 w-full rounded-full text-sm font-bold shadow-md shadow-navy-internity/20" @click="router.push('/dashboard')">
        {{ t('pairing.claimed.openDashboard') }}
      </Button>
    </div>

    <div v-else-if="previewError || !preview" class="mx-auto w-full max-w-sm space-y-5 text-center">
      <div class="mx-auto flex size-16 items-center justify-center rounded-full bg-red-50 text-red-600">
        <CircleAlert class="size-8" />
      </div>
      <div class="space-y-1">
        <h2 class="text-4xl font-bold tracking-tight text-navy-internity">{{ t('pairing.invalid.title') }}</h2>
        <p class="text-sm text-slate-600">{{ previewErrorMessage }}</p>
        <p class="text-sm text-slate-400">{{ t('pairing.invalid.hint') }}</p>
      </div>
      <Button variant="outline" class="h-12 w-full rounded-full border-slate-200 text-sm font-semibold text-slate-900" @click="router.push({ name: 'pairing.claim' })">
        {{ t('pairing.invalid.enterAnother') }}
      </Button>
    </div>

    <div v-else :class="showRegisterForm ? 'w-full' : 'mx-auto w-full max-w-sm'">
      <div class="text-center">
        <h2 class="text-4xl font-bold tracking-tight text-navy-internity">{{ t('pairing.title') }}</h2>
        <p class="mt-2 text-sm text-slate-500">{{ t('pairing.subtitle') }}</p>
      </div>

      <div class="mt-5 rounded-xl border border-teal-internity/30 bg-teal-soft-internity/20 px-4 py-3.5">
        <div class="flex items-center justify-between gap-3 pb-1.5">
          <p class="flex items-center gap-2 text-sm font-semibold text-navy-internity">
            <GraduationCap class="size-4 text-teal-internity" />
            {{ t('pairing.preview.student') }}
          </p>
          <Badge variant="success" class="shrink-0 bg-green-500 text-white">{{ t('pairing.preview.valid') }}</Badge>
        </div>
        <dl class="divide-y divide-teal-internity/20 text-sm">
          <div class="flex items-start justify-between gap-4 py-2">
            <dt class="shrink-0 text-slate-500">{{ t('pairing.preview.nameLabel') }}</dt>
            <dd class="text-right font-semibold text-navy-internity">{{ preview.student_name }}</dd>
          </div>
          <div v-if="preview.class_name" class="flex items-start justify-between gap-4 py-2">
            <dt class="shrink-0 text-slate-500">{{ t('pairing.preview.classLabel') }}</dt>
            <dd class="text-right font-semibold text-navy-internity">{{ preview.class_name }}</dd>
          </div>
          <div v-if="preview.school_name" class="flex items-start justify-between gap-4 pt-2">
            <dt class="shrink-0 text-slate-500">{{ t('pairing.preview.schoolLabel') }}</dt>
            <dd class="text-right font-semibold text-navy-internity">{{ preview.school_name }}</dd>
          </div>
        </dl>
      </div>

      <div v-if="authStore.isAuthenticated" class="mt-6 space-y-4">
        <p class="text-center text-sm text-slate-600">
          {{ t('pairing.authenticated.signedInAs', { name: authStore.user?.full_name ?? t('pairing.authenticated.defaultUser') }) }}
        </p>
        <Button variant="navy" class="h-12 w-full rounded-full text-sm font-bold shadow-md shadow-navy-internity/20" :disabled="isClaiming" @click="handleClaim">
          <Loader2 v-if="isClaiming" class="size-4 animate-spin" />
          <Link2 v-else class="size-4" />
          {{ t('pairing.authenticated.connect') }}
        </Button>
      </div>

      <template v-else>
        <GuardianRegisterForm class="mt-6" :code="code" @registered="claimed = $event" />

        <p class="mt-5 text-center text-sm text-slate-700">
          {{ t('pairing.guest.haveAccount') }}
          <button type="button" class="font-bold text-navy-internity underline-offset-4 hover:underline" @click="goToLogin">
            {{ t('pairing.guest.login') }}
          </button>
        </p>
      </template>
    </div>
  </AuthSplitLayout>
</template>
