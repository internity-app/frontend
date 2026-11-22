<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useZodForm } from '@/composables/Common/useZodForm'
import { useElementSize } from '@vueuse/core'
import * as z from 'zod'
import { ArrowLeft, Loader2, ScanQrCode } from '@lucide/vue'
import QrScannerDialog from '@/components/shared/QrScannerDialog.vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import AuthSplitLayout from '@/components/layout/AuthSplitLayout.vue'
import { currentLocale } from '@/lib/locale'
import { useLoginMutation, useGoogleLoginMutation } from '@/hooks/Authentication/auth.mutations'
import type { LoginPayload } from '@/types/Authentication/Auth'
import type { CallbackTypes } from 'vue3-google-login'

const { t } = useI18n()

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
const isScannerOpen = ref(false)

const onGuardianScan = (code: string) => {
  isScannerOpen.value = false
  router.push({ name: 'pairing.claim', params: { code } })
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
        <h2 class="text-4xl font-bold tracking-tight text-navy-internity">{{ t('auth.login.title') }}</h2>
        <p class="mt-2 text-sm font-medium text-slate-400">{{ t('auth.login.subtitle') }}</p>
      </div>

      <form class="mt-8 space-y-4" @submit="onSubmit">
        <Input
          v-model="form.values.login"
          type="text"
          autocomplete="username"
          :placeholder="t('auth.login.loginPlaceholder')"
          :disabled="isLoading"
          class="h-12 rounded-full border-slate-200 bg-white px-5 placeholder:text-slate-400"
        />

        <PasswordInput
          v-model="form.values.password"
          autocomplete="current-password"
          :placeholder="t('auth.login.passwordPlaceholder')"
          :disabled="isLoading"
          class="h-12 rounded-full border-slate-200 bg-white px-5 placeholder:text-slate-400"
        />

        <div class="flex flex-row items-center gap-2 pt-1">
          <input
            id="remember_me"
            type="checkbox"
            :checked="form.values.remember_me"
            class="size-4 cursor-pointer rounded-sm border-slate-300 accent-navy-internity"
            @change="form.values.remember_me = ($event.target as HTMLInputElement).checked"
          />
          <label for="remember_me" class="cursor-pointer text-sm font-medium text-slate-500 select-none">
            {{ t('auth.login.rememberMe') }}
          </label>
        </div>

        <Button type="submit" variant="navy" class="mt-4 h-12 w-full rounded-full text-sm font-bold shadow-md shadow-navy-internity/20" :disabled="isLoading">
          <Loader2 v-if="isLoading" class="size-5 animate-spin" />
          <span v-else>{{ t('auth.login.submit') }}</span>
        </Button>
      </form>

      <div class="relative py-5">
        <div class="absolute inset-0 flex items-center">
          <span class="w-full border-t border-slate-200" />
        </div>
        <p class="relative mx-auto w-fit bg-white px-3 text-xs text-slate-400 uppercase">{{ t('auth.login.orContinueWith') }}</p>
      </div>

      <div ref="googleBox" class="flex h-10 w-full items-center justify-center">
        <GoogleLogin
          v-if="googleWidth"
          :key="`${googleWidth}-${currentLocale}`"
          :callback="handleGoogleCallback"
          :button-config="{ width: googleWidth, shape: 'pill', theme: 'outline', size: 'large', text: 'signin_with', logo_alignment: 'center', locale: currentLocale }"
        />
      </div>

      <Button type="button" variant="outline" class="mt-2 h-10 w-full rounded-full border-slate-200 text-sm font-semibold text-slate-900" @click="isScannerOpen = true">
        <ScanQrCode class="size-4" />
        {{ t('auth.login.connectGuardian') }}
      </Button>
      <QrScannerDialog v-model:open="isScannerOpen" @scan="onGuardianScan" />

      <RouterLink to="/forgot-password" class="mt-8 block text-center text-sm font-medium text-slate-400 transition-colors hover:text-navy-internity">
        {{ t('auth.login.forgotPassword') }}
      </RouterLink>
    </div>

    <template #footer>
      <RouterLink
        to="/"
        class="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-navy-internity"
      >
        <ArrowLeft class="size-3.5" />
        {{ t('auth.login.backToHome') }}
      </RouterLink>
    </template>
  </AuthSplitLayout>
</template>
