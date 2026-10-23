<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import * as z from 'zod'
import { Loader2, ArrowLeft } from 'lucide-vue-next'
import { toast } from '@/lib/toast'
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
import { useForgotPasswordMutation, useResetPasswordMutation, useVerifyOtpMutation } from '@/hooks/Authentication/auth.mutations'
import type { ResetPasswordPayload, VerifyOtpPayload } from '@/types/Authentication/Auth'
import type { AxiosError } from 'axios'
import type { ApiErrorResponse } from '@/types/api'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()

const email = typeof route.query.email === 'string' ? route.query.email : ''
if (!email) router.replace({ name: 'forgot-password' })

const resetToken = ref<string | null>(null)

const applyBackendErrors = (
  error: unknown,
  setFieldError: (field: string, message: string) => void,
  fieldMap: Record<string, string>,
) => {
  const axiosError = error as AxiosError<ApiErrorResponse>
  const backendErrors = axiosError.response?.status === 422 ? axiosError.response.data?.errors : undefined
  if (!backendErrors) return
  for (const field in backendErrors) {
    const formField = fieldMap[field]
    if (formField) setFieldError(formField, backendErrors[field][0])
    else toast.error(backendErrors[field][0])
  }
}

/**
 * Pakai defineField (bukan <FormField>) karena FormField meng-inject form
 * yang dibuat terakhir (form kata sandi di bawah).
 */
const otpForm = useForm({
  validationSchema: computed(() => toTypedSchema(z.object({
    token: z.string().trim().length(6, t('auth.reset.validation.codeLength')),
  }))),
})
const [otpToken, otpTokenAttrs] = otpForm.defineField('token')
const { mutateAsync: verifyOtp, isPending: isVerifying } = useVerifyOtpMutation()
const { mutate: resendCode, isPending: isResending } = useForgotPasswordMutation()

const onVerify = otpForm.handleSubmit(async (values) => {
  /**
   * Backend membuat kode dengan huruf kapital dan memeriksanya case-sensitive.
   */
  const payload: VerifyOtpPayload = { email, token: values.token.toUpperCase() }
  try {
    const res = await verifyOtp(payload)
    resetToken.value = res.data?.reset_token ?? null
  } catch (error: unknown) {
    applyBackendErrors(error, (f, m) => otpForm.setFieldError(f as 'token', m), { token: 'token' })
  }
})

const resetSchema = computed(() => toTypedSchema(z.object({
  password: z.string().min(8, t('auth.reset.validation.passwordMin')),
  confirmPassword: z.string()
}).refine((data) => data.password === data.confirmPassword, {
  message: t('auth.reset.validation.passwordMismatch'),
  path: ["confirmPassword"],
})))

const form = useForm({
  validationSchema: resetSchema,
})

const { mutateAsync: resetMutation, isPending: isLoading } = useResetPasswordMutation()

const onSubmit = form.handleSubmit(async (values) => {
  if (!resetToken.value) return
  const payload: ResetPasswordPayload = {
    email,
    reset_token: resetToken.value,
    password: values.password,
    password_confirmation: values.confirmPassword
  }

  try {
    await resetMutation(payload)
  } catch (error: unknown) {
    applyBackendErrors(
      error,
      (f, m) => form.setFieldError(f as 'password' | 'confirmPassword', m),
      { password: 'password', password_confirmation: 'confirmPassword' },
    )
  }
})
</script>

<template>
  <div class="relative isolate flex min-h-screen items-center justify-center font-sans p-4 sm:p-8">
    <AuthBackdrop />
    <div class="flex w-full max-w-5xl min-h-160 flex-col md:flex-row rounded-3xl bg-white p-6 overflow-hidden shadow-2xl shadow-navy-internity/10">

      <div class="relative hidden w-1/2 flex-col rounded-3xl bg-linear-to-br from-navy-internity via-navy-internity to-teal-internity p-12 md:flex overflow-hidden">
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
            {{ t('auth.reset.heroTitle') }}
          </h1>
          <p class="text-sm font-light text-white/80 leading-relaxed pr-6">
            {{ t('auth.reset.heroDescription') }}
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
        <div class="w-full max-w-sm text-center mb-8">
          <h2 class="text-3xl sm:text-4xl font-bold text-navy-internity tracking-tight">{{ resetToken ? t('auth.reset.titleNew') : t('auth.reset.titleVerify') }}</h2>
          <p class="text-sm text-slate-400 mt-2">
            <template v-if="resetToken">{{ t('auth.reset.subtitleNew') }}</template>
            <i18n-t v-else keypath="auth.reset.subtitleVerify" tag="span" scope="global">
              <template #email><span class="font-semibold text-slate-600">{{ email }}</span></template>
            </i18n-t>
          </p>
        </div>

        <form v-if="!resetToken" @submit="onVerify" class="w-full max-w-sm space-y-4">
          <div class="space-y-2">
            <Input
              v-model="otpToken"
              v-bind="otpTokenAttrs"
              maxlength="6"
              autocomplete="one-time-code"
              :placeholder="t('auth.reset.codePlaceholder')"
              :aria-label="t('auth.reset.codeAria')"
              :disabled="isVerifying"
              class="rounded-full h-12 px-5 text-center tracking-widest uppercase bg-white border-slate-200 focus-visible:ring-navy-internity/20 shadow-sm"
            />
            <p v-if="otpForm.errors.value.token" class="ml-4 text-sm font-medium text-destructive">{{ otpForm.errors.value.token }}</p>
          </div>

          <Button type="submit" variant="navy" class="mt-6 w-full py-6 rounded-full text-sm font-bold shadow-md shadow-navy-internity/20" :disabled="isVerifying">
            <Loader2 v-if="isVerifying" class="h-5 w-5 animate-spin" />
            <span v-else>{{ t('auth.reset.verify') }}</span>
          </Button>

          <button type="button" class="w-full text-sm text-slate-500 hover:text-navy-internity font-medium disabled:opacity-50" :disabled="isResending" @click="resendCode({ email })">
            {{ isResending ? t('auth.reset.resending') : t('auth.reset.resend') }}
          </button>
        </form>

        <form v-else @submit="onSubmit" class="w-full max-w-sm space-y-4">
          <FormField v-slot="{ componentField }" name="password">
            <FormItem>
              <FormControl>
                <PasswordInput :placeholder="t('auth.reset.newPasswordPlaceholder')" v-bind="componentField" :disabled="isLoading" class="rounded-full h-12 px-5 bg-white border-slate-200 focus-visible:ring-navy-internity/20 shadow-sm" />
              </FormControl>
              <FormMessage class="ml-4" />
            </FormItem>
          </FormField>

          <FormField v-slot="{ componentField }" name="confirmPassword">
            <FormItem>
              <FormControl>
                <PasswordInput :placeholder="t('auth.reset.confirmPlaceholder')" v-bind="componentField" :disabled="isLoading" class="rounded-full h-12 px-5 bg-white border-slate-200 focus-visible:ring-navy-internity/20 shadow-sm" />
              </FormControl>
              <FormMessage class="ml-4" />
            </FormItem>
          </FormField>

          <Button type="submit" variant="navy" class="mt-8 w-full py-6 rounded-full text-sm font-bold shadow-md shadow-navy-internity/20" :disabled="isLoading">
            <Loader2 v-if="isLoading" class="h-5 w-5 animate-spin" />
            <span v-else>{{ t('auth.reset.save') }}</span>
          </Button>
        </form>

        <RouterLink to="/forgot-password" class="mt-8 text-sm text-slate-400 hover:text-navy-internity transition-colors font-medium flex items-center gap-2">
          <ArrowLeft class="w-4 h-4" /> {{ t('auth.reset.changeEmail') }}
        </RouterLink>
        </div>

      </div>
    </div>
  </div>
</template>

