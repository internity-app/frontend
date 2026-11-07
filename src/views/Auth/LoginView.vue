<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useForm } from 'vee-validate'
import * as z from 'zod'
import { ArrowLeft, Loader2, ScanQrCode } from '@lucide/vue'
import QrScannerDialog from '@/components/ui/QrScannerDialog.vue'
import { Button } from '@/components/ui/button'
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import LocaleSwitcher from '@/components/layout/LocaleSwitcher.vue'
import AuthBackdrop from '@/components/ui/AuthBackdrop.vue'
import { useLoginMutation, useGoogleLoginMutation } from '@/hooks/Authentication/auth.mutations'
import type { LoginPayload } from '@/types/Authentication/Auth'
import type { CallbackTypes } from 'vue3-google-login'
import type { AxiosError } from 'axios'
import type { ApiErrorResponse } from '@/types/api'

const { t } = useI18n()

const loginSchema = computed(() => z.object({
  login: z.string().min(1, t('auth.login.validation.loginRequired')),
  password: z.string().min(8, t('auth.login.validation.passwordMin')),
  remember_me: z.boolean().default(false)
}))

const form = useForm<LoginPayload>({
  validationSchema: loginSchema,
  initialValues: {
    login: '',
    password: '',
    remember_me: false
  }
})

const { mutateAsync: loginMutation, isPending: isLoading } = useLoginMutation()

const { mutate: googleLoginMutation } = useGoogleLoginMutation()

const router = useRouter()
const isScannerOpen = ref(false)

const onGuardianScan = (code: string) => {
  isScannerOpen.value = false
  router.push({ name: 'pairing.claim', params: { code } })
}

const handleGoogleCallback = (response: CallbackTypes.CredentialPopupResponse) => {
  if (response.credential) {
    googleLoginMutation({
      id_token: response.credential,
      client_type: 'web'
    })
  }
}


const onSubmit = form.handleSubmit(async (values) => {
  try {
    await loginMutation(values)
  } catch (error: unknown) {
    const axiosError = error as AxiosError<ApiErrorResponse>
    if (axiosError.response?.status === 422 && axiosError.response.data?.errors) {
      const backendErrors = axiosError.response.data.errors
      for (const field in backendErrors) {
        form.setFieldError(field as keyof LoginPayload, backendErrors[field][0])
      }
    }
  }
})
</script>

<template>
  <div class="relative isolate flex min-h-screen items-center justify-center font-sans p-4 sm:p-8">
    <AuthBackdrop />
    <div class="flex w-full max-w-5xl min-h-150 flex-col md:flex-row rounded-4xl bg-white p-6 overflow-hidden shadow-2xl shadow-navy-internity/10">

      <div class="relative hidden w-1/2 flex-col rounded-4xl bg-linear-to-br from-navy-internity via-navy-internity to-teal-internity p-12 md:flex overflow-hidden">
        <div class="absolute -bottom-10 -right-10 w-96 h-96 rounded-tl-full bg-teal-internity opacity-40 mix-blend-screen" />

        <svg class="absolute top-1/2 -mt-4 left-20 w-16 h-16 text-teal-internity" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
        </svg>
        <svg class="absolute top-2/3 left-16 w-8 h-8 text-white" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
        </svg>
        <svg class="absolute top-1/2 -translate-y-1/2 left-1/2 w-8 h-8 text-white" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
        </svg>

        <div class="z-10 mt-16 max-w-sm space-y-5 relative">
          <h1 class="text-4xl font-semibold leading-tight tracking-wide text-white">
            {{ t('auth.login.welcomeTitle') }}
          </h1>
          <p class="text-sm font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-white/80 leading-relaxed pr-6">
            {{ t('auth.login.welcomeDescription') }}
          </p>
        </div>

        <div class="absolute -bottom-4 -right-16 z-10 w-md h-md">
          <img src="/ava-internity.png" :alt="t('auth.mascotAlt')" class="w-full h-full object-contain object-bottom" />
        </div>
      </div>

      <div class="flex w-full md:w-1/2 flex-col p-6 sm:p-10 md:p-12">

        <div class="flex w-full items-center justify-between">
          <RouterLink to="/" class="inline-flex items-center gap-2">
            <img src="/InternityLogoTransparant.svg" :alt="t('auth.logoAlt')" class="w-9 h-9 object-contain" />
            <span class="text-xl font-bold text-navy-internity tracking-tight">Internity</span>
          </RouterLink>
          <LocaleSwitcher />
        </div>

        <div class="flex flex-1 flex-col items-center justify-center py-10 md:py-8">
          <div class="w-full max-w-sm text-center mb-8 space-y-2">
            <h2 class="text-3xl sm:text-4xl font-bold text-navy-internity tracking-tight">{{ t('auth.login.title') }}</h2>
            <p class="text-sm font-medium leading-relaxed text-slate-400">{{ t('auth.login.subtitle') }}</p>
          </div>

        <form @submit="onSubmit" class="w-full max-w-sm space-y-4">
          <FormField v-slot="{ componentField }" name="login">
            <FormItem>
              <FormControl>
                <Input type="text" :placeholder="t('auth.login.loginPlaceholder')" v-bind="componentField" :disabled="isLoading" class="rounded-full h-12 px-5 bg-white border-slate-200 focus-visible:ring-navy-internity/20 shadow-sm" />
              </FormControl>
              <FormMessage class="ml-4" />
            </FormItem>
          </FormField>

          <FormField v-slot="{ componentField }" name="password">
            <FormItem>
              <FormControl>
                <PasswordInput :placeholder="t('auth.login.passwordPlaceholder')" v-bind="componentField" :disabled="isLoading" class="rounded-full h-12 px-5 bg-white border-slate-200 focus-visible:ring-navy-internity/20 shadow-sm" />
              </FormControl>
              <FormMessage class="ml-4" />
            </FormItem>
          </FormField>

          <FormField v-slot="{ value, handleChange }" name="remember_me">
            <FormItem class="flex flex-row items-center space-x-2 space-y-0 mt-2">
              <FormControl>
                <input type="checkbox" id="remember_me" :checked="value" @change="handleChange(($event.target as HTMLInputElement).checked)" class="h-4 w-4 rounded border-slate-300 text-navy-internity focus:ring-navy-internity cursor-pointer accent-navy-internity" />
              </FormControl>
              <label for="remember_me" class="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-slate-500 cursor-pointer select-none ">
                {{ t('auth.login.rememberMe') }}
              </label>
            </FormItem>
          </FormField>

          <Button type="submit" variant="navy" class="w-full py-6 rounded-full text-sm font-bold shadow-md shadow-navy-internity/20" :disabled="isLoading">
            <Loader2 v-if="isLoading" class="h-5 w-5 animate-spin" />
            <span v-else>{{ t('auth.login.submit') }}</span>
          </Button>
        </form>

          <div class="relative py-4">
            <div class="absolute inset-0 flex items-center">
              <span class="w-full border-t border-slate-200" />
            </div>
            <div class="relative flex justify-center text-xs uppercase">
              <span class="bg-white px-2 text-slate-400">{{ t('auth.login.orContinueWith') }}</span>
            </div>
          </div>

          <div class="flex justify-center w-full overflow-hidden rounded-full">
            <GoogleLogin :callback="handleGoogleCallback" />
          </div>

          <Button type="button" variant="outline" class="mt-3 w-full rounded-full py-5 text-sm font-semibold" @click="isScannerOpen = true">
            <ScanQrCode class="size-4" />
            {{ t('auth.login.connectGuardian') }}
          </Button>
          <QrScannerDialog v-model:open="isScannerOpen" @scan="onGuardianScan" />


        <RouterLink to="/forgot-password" class="mt-8 text-sm text-slate-400 hover:text-navy-internity transition-colors font-medium">
          {{ t('auth.login.forgotPassword') }}
        </RouterLink>
        </div>

        <div class="flex justify-center">
          <RouterLink
            to="/"
            class="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold text-slate-500 transition-colors hover:bg-slate-100 hover:text-navy-internity"
          >
            <ArrowLeft class="size-3.5" />
            {{ t('auth.login.backToHome') }}
          </RouterLink>
        </div>

      </div>
    </div>
  </div>
</template>

