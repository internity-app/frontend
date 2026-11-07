<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import * as z from 'zod';
import { useAuthStore } from '@/stores/auth';
import { usePairingPreviewQuery } from '@/hooks/Pairing/pairing.queries';
import { useClaimPairingMutation } from '@/hooks/Pairing/pairing.mutations';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2, Link2, CircleCheck, CircleAlert, GraduationCap } from '@lucide/vue';
import type { ClaimPairingResult } from '@/types/Pairing/pairing';
import GuardianRegisterForm from './_components/GuardianRegisterForm.vue';
import AuthSplitLayout from '@/components/ui/AuthSplitLayout.vue';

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

const codeSchema = computed(() => z.object({
  code: z.string().trim().min(1, t('pairing.code.required')).max(64, t('pairing.code.maxLength')),
}));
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
  <AuthSplitLayout :title="t('pairing.heroTitle')" :description="t('pairing.heroDescription')">
    <div class="space-y-6">
      <div class="space-y-1">
        <h2 class="text-2xl font-bold tracking-tight text-navy-internity sm:text-3xl">{{ t('pairing.title') }}</h2>
        <p class="text-sm text-slate-500">{{ t('pairing.subtitle') }}</p>
      </div>

      <form v-if="!code" class="mx-auto w-full max-w-md space-y-4" @submit.prevent="onSubmitCode">
        <FormField v-slot="{ componentField }" name="code">
          <FormItem>
            <FormLabel>{{ t('pairing.code.label') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t('pairing.code.placeholder')" class="h-11 w-full font-mono tracking-widest" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
        <Button type="submit" variant="navy" class="h-11 w-full">
          <Link2 class="size-4" />
          {{ t('pairing.code.continue') }}
        </Button>
        <p class="text-xs text-slate-500">{{ t('pairing.code.hint') }}</p>
      </form>

      <div v-else-if="isLoading" class="flex justify-center py-12">
        <Loader2 class="size-8 animate-spin text-teal-internity" />
      </div>

      <div v-else-if="claimed" class="mx-auto w-full max-w-md space-y-5 text-center">
        <div class="mx-auto flex size-16 items-center justify-center rounded-full bg-teal-soft-internity/50 text-teal-internity">
          <CircleCheck class="size-8" />
        </div>
        <div class="space-y-1">
          <h3 class="text-lg font-bold text-navy-internity">{{ t('pairing.claimed.title') }}</h3>
          <i18n-t keypath="pairing.claimed.description" tag="p" scope="global" class="text-sm text-slate-600">
            <template #name><strong>{{ claimed.student_name }}</strong></template>
            <template #className>{{ claimed.class_name ? t('pairing.claimed.classSuffix', { name: claimed.class_name }) : '' }}</template>
            <template #schoolName>{{ claimed.school_name ? t('pairing.claimed.schoolSuffix', { name: claimed.school_name }) : '' }}</template>
          </i18n-t>
        </div>
        <Button variant="navy" class="h-11 w-full" @click="router.push('/dashboard')">{{ t('pairing.claimed.openDashboard') }}</Button>
      </div>

      <div v-else-if="previewError || !preview" class="mx-auto w-full max-w-md space-y-5 text-center">
        <div class="mx-auto flex size-16 items-center justify-center rounded-full bg-red-50 text-red-600">
          <CircleAlert class="size-8" />
        </div>
        <div class="space-y-1">
          <h3 class="text-lg font-bold text-navy-internity">{{ t('pairing.invalid.title') }}</h3>
          <p class="text-sm text-slate-600">{{ previewErrorMessage }}</p>
          <p class="text-xs text-slate-500">{{ t('pairing.invalid.hint') }}</p>
        </div>
        <Button variant="outline" class="h-11 w-full" @click="router.push({ name: 'pairing.claim' })">{{ t('pairing.invalid.enterAnother') }}</Button>
      </div>

      <template v-else>
        <div class="rounded-xl border border-teal-internity/30 bg-teal-soft-internity/20 px-4 py-3">
          <div class="flex items-center justify-between gap-3 pb-2">
            <p class="flex items-center gap-2 text-sm font-semibold text-navy-internity">
              <GraduationCap class="size-4 text-teal-internity" />
              {{ t('pairing.preview.student') }}
            </p>
            <Badge variant="success" class="shrink-0">{{ t('pairing.preview.valid') }}</Badge>
          </div>
          <dl class="divide-y divide-teal-internity/20 text-sm">
            <div class="flex items-start justify-between gap-4 py-1.5">
              <dt class="shrink-0 text-slate-500">{{ t('pairing.preview.nameLabel') }}</dt>
              <dd class="text-right font-semibold text-navy-internity">{{ preview.student_name }}</dd>
            </div>
            <div v-if="preview.class_name" class="flex items-start justify-between gap-4 py-1.5">
              <dt class="shrink-0 text-slate-500">{{ t('pairing.preview.classLabel') }}</dt>
              <dd class="text-right font-semibold text-navy-internity">{{ preview.class_name }}</dd>
            </div>
            <div v-if="preview.school_name" class="flex items-start justify-between gap-4 py-1.5">
              <dt class="shrink-0 text-slate-500">{{ t('pairing.preview.schoolLabel') }}</dt>
              <dd class="text-right font-semibold text-navy-internity">{{ preview.school_name }}</dd>
            </div>
          </dl>
        </div>

        <div v-if="authStore.isAuthenticated" class="mx-auto w-full max-w-md space-y-3">
          <p class="text-sm text-slate-600">
            {{ t('pairing.authenticated.signedInAs', { name: authStore.user?.full_name ?? t('pairing.authenticated.defaultUser') }) }}
          </p>
          <Button variant="navy" class="h-11 w-full" :disabled="isClaiming" @click="handleClaim">
            <Loader2 v-if="isClaiming" class="size-4 animate-spin" />
            <Link2 v-else class="size-4" />
            {{ t('pairing.authenticated.connect') }}
          </Button>
        </div>

        <div v-else class="space-y-4">
          <GuardianRegisterForm :code="code" @registered="claimed = $event" />

          <p class="text-center text-sm text-slate-600">
            {{ t('pairing.guest.haveAccount') }}
            <button type="button" class="ml-1 font-semibold text-navy-internity underline underline-offset-4 hover:text-teal-internity" @click="goToLogin">
              {{ t('pairing.guest.login') }}
            </button>
          </p>
        </div>
      </template>
    </div>
  </AuthSplitLayout>
</template>
