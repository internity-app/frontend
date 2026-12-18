<script setup lang="ts">
import { computed, defineAsyncComponent, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useZodForm } from '@/composables/Common/useZodForm'
import { useElementSize } from '@vueuse/core'
import * as z from 'zod'
import { ArrowLeft, ArrowRight, Loader2 } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import AuthSplitLayout from '@/components/layout/AuthSplitLayout.vue'
import { currentLocale } from '@/lib/locale'
import { useLoginMutation, useGoogleLoginMutation } from '@/hooks/Authentication/auth.mutations'
import type { LoginPayload } from '@/types/Authentication/Auth'
import type { CallbackTypes } from 'vue3-google-login'

const { t } = useI18n()
const GuardianConnectDialog = defineAsyncComponent(() => import('./_components/GuardianConnectDialog.vue'))
const QrScannerDialog = defineAsyncComponent(() => import('@/components/shared/QrScannerDialog.vue'))

const loginSchema = computed(() => z.object({
  login: z.string().min(1, t('auth.login.validation.loginRequired')),
  password: z.string().min(8, t('auth.login.validation.passwordMin')),
  remember_me: z.boolean().default(false)
}))

const form = useZodForm<LoginPayload>({
  schema: loginSchema,
  initialValues: {
    login: '',
    password: '',
    remember_me: false
  }
})

const { mutate: loginMutation, isPending: isLoading } = useLoginMutation()
const { mutate: googleLoginMutation } = useGoogleLoginMutation()

const router = useRouter()
const isGuardianDialogOpen = ref(false)
const isScannerOpen = ref(false)
const scannedPairingCode = ref('')

const openGuardianDialog = () => {
  scannedPairingCode.value = ''
  isGuardianDialogOpen.value = true
}

const onGuardianCode = (code: string) => {
  isGuardianDialogOpen.value = false
  isScannerOpen.value = false
  scannedPairingCode.value = ''
  router.push({ name: 'pairing.claim', params: { code } })
}

const onGuardianQrScanned = (code: string) => {
  isScannerOpen.value = false
  scannedPairingCode.value = code
  isGuardianDialogOpen.value = true
}

const openGuardianScanner = () => {
  isGuardianDialogOpen.value = false
  isScannerOpen.value = true
}

const googleBox = ref<HTMLElement | null>(null)
const { width: boxWidth } = useElementSize(googleBox)
const googleWidth = computed(() => (boxWidth.value > 0 ? String(Math.min(400, Math.max(200, Math.round(boxWidth.value)))) : ''))

const handleGoogleCallback = (response: CallbackTypes.CredentialPopupResponse) => {
  if (response.credential) {
    googleLoginMutation({
      id_token: response.credential,
      client_type: 'web'
    })
  }
}

const onSubmit = form.handleSubmit((values) => {
  loginMutation(values)
})
</script>

<template>
  <AuthSplitLayout :title="t('auth.login.welcomeTitle')" :description="t('auth.login.welcomeDescription')">
    <div class="mx-auto w-full max-w-sm">
      <div class="text-center">
        <h2 class="text-3xl font-bold tracking-tight text-navy-internity sm:text-4xl">{{ t('auth.login.title') }}</h2>
        <p class="mt-2 text-sm text-slate-500">{{ t('auth.login.subtitle') }}</p>
      </div>

      <form class="mt-7 space-y-3.5" @submit="onSubmit">
        <Input
          v-model="form.values.login"
          type="text"
          autocomplete="username"
          :aria-label="t('auth.login.loginPlaceholder')"
          :placeholder="t('auth.login.loginPlaceholder')"
          :disabled="isLoading"
          class="h-12 rounded-xl border-slate-200 bg-slate-100/80 px-4 text-navy-internity placeholder:text-slate-400 focus-visible:border-teal-internity focus-visible:bg-white focus-visible:ring-teal-internity/20"
        />

        <PasswordInput
          v-model="form.values.password"
          autocomplete="current-password"
          :aria-label="t('auth.login.passwordPlaceholder')"
          :placeholder="t('auth.login.passwordPlaceholder')"
          :disabled="isLoading"
          class="h-12 rounded-xl border-slate-200 bg-slate-100/80 px-4 text-navy-internity placeholder:text-slate-400 focus-visible:border-teal-internity focus-visible:bg-white focus-visible:ring-teal-internity/20"
        />

        <div class="flex items-center justify-between gap-3 pt-0.5">
          <label for="remember_me" class="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-600 select-none">
            <Checkbox
              id="remember_me"
              v-model="form.values.remember_me"
            />
            <span>{{ t('auth.login.rememberMe') }}</span>
          </label>

          <RouterLink to="/forgot-password" class="text-sm font-semibold text-teal-internity transition-colors hover:text-teal-dark-internity">
            {{ t('auth.login.forgotPassword') }}
          </RouterLink>
        </div>

        <Button
          type="submit"
          variant="teal"
          class="mt-2 h-12 w-full rounded-xl text-sm font-semibold shadow-md shadow-teal-internity/25"
          :disabled="isLoading"
        >
          <Loader2 v-if="isLoading" class="size-5 animate-spin" />
          <template v-else>
            <span>{{ t('auth.login.submit') }}</span>
            <ArrowRight class="size-4" />
          </template>
        </Button>
      </form>

      <div class="relative py-4">
        <div class="absolute inset-0 flex items-center">
          <span class="w-full border-t border-slate-200" />
        </div>
        <p class="relative mx-auto w-fit bg-white px-3 text-xs text-slate-400">{{ t('auth.login.orContinueWith') }}</p>
      </div>

      <div ref="googleBox" class="flex min-h-11 w-full items-center justify-center">
        <GoogleLogin
          v-if="googleWidth"
          :key="`${googleWidth}-${currentLocale}`"
          :callback="handleGoogleCallback"
          :button-config="{ width: googleWidth, shape: 'rectangular', theme: 'outline', size: 'large', text: 'continue_with', logo_alignment: 'center', locale: currentLocale }"
        />
      </div>

      <p class="mt-5 flex items-center justify-center gap-1.5 text-sm text-slate-500">
        <span>{{ t('auth.login.guardianPrompt') }}</span>
        <button
          type="button"
          class="cursor-pointer font-semibold text-teal-internity transition-colors hover:text-teal-dark-internity hover:underline underline-offset-4"
          @click="openGuardianDialog"
        >
          {{ t('auth.login.guardianAction') }}
        </button>
      </p>
      <GuardianConnectDialog
        v-if="isGuardianDialogOpen"
        v-model:open="isGuardianDialogOpen"
        :initial-code="scannedPairingCode"
        @submit="onGuardianCode"
        @scan-qr="openGuardianScanner"
      />
      <QrScannerDialog
        v-if="isScannerOpen"
        v-model:open="isScannerOpen"
        @scan="onGuardianQrScanned"
        @manual="openGuardianDialog"
      />
    </div>

    <template #footer>
      <RouterLink
        to="/"
        class="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-navy-internity"
      >
        <ArrowLeft class="size-3.5" />
        {{ t('auth.login.backToHome') }}
      </RouterLink>
    </template>
  </AuthSplitLayout>
</template>
