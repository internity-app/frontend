<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useZodForm } from '@/composables/Common/useZodForm'
import { PinInputInput, PinInputRoot } from 'reka-ui'
import * as z from 'zod'
import { Loader2, ArrowLeft } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { PasswordInput } from '@/components/ui/password-input'
import AuthSplitLayout from '@/components/layout/AuthSplitLayout.vue'
import { useForgotPasswordMutation, useResetPasswordMutation, useVerifyOtpMutation } from '@/hooks/Authentication/auth.mutations'
import type { ResetPasswordPayload, VerifyOtpPayload } from '@/types/Authentication/Auth'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()

const email = typeof route.query.email === 'string' ? route.query.email : ''
if (!email) router.replace({ name: 'forgot-password' })

const CODE_LENGTH = 6

const resetToken = ref<string | null>(null)

const otpForm = useZodForm({
  schema: computed(() => z.object({
    token: z.string().trim().length(CODE_LENGTH, t('auth.reset.validation.codeLength')),
  })),
  initialValues: { token: '' },
})
const otpDigits = ref<string[]>([])
const setOtpDigits = (digits: string[]) => {
  otpDigits.value = digits.map((digit) => digit.toUpperCase())
  otpForm.values.token = otpDigits.value.join('')
}

const { mutate: verifyOtp, isPending: isVerifying } = useVerifyOtpMutation()
const { mutate: resendCode, isPending: isResending } = useForgotPasswordMutation()

const onVerify = otpForm.handleSubmit((values) => {
  if (isVerifying.value) return
  const payload: VerifyOtpPayload = { email, token: values.token.toUpperCase() }
  verifyOtp(payload, {
    onSuccess: (res) => {
      resetToken.value = res.data?.reset_token ?? null
    },
  })
})

const resetSchema = computed(() => z.object({
  password: z.string().min(8, t('auth.reset.validation.passwordMin')),
  confirmPassword: z.string()
}).refine((data) => data.password === data.confirmPassword, {
  message: t('auth.reset.validation.passwordMismatch'),
  path: ['confirmPassword'],
}))

const form = useZodForm({
  schema: resetSchema,
  initialValues: { password: '', confirmPassword: '' },
})

const { mutate: resetMutation, isPending: isLoading } = useResetPasswordMutation()

const onSubmit = form.handleSubmit((values) => {
  if (!resetToken.value) return
  const payload: ResetPasswordPayload = {
    email,
    reset_token: resetToken.value,
    password: values.password,
    password_confirmation: values.confirmPassword
  }

  resetMutation(payload)
})
</script>

<template>
  <AuthSplitLayout :title="t('auth.reset.heroTitle')" :description="t('auth.reset.heroDescription')">
    <div class="mx-auto w-full max-w-sm">
      <div class="text-center">
        <h2 class="text-4xl font-bold tracking-tight text-navy-internity">{{ resetToken ? t('auth.reset.titleNew') : t('auth.reset.titleVerify') }}</h2>
        <p class="mt-2 text-sm text-slate-400">
          <template v-if="resetToken">{{ t('auth.reset.subtitleNew') }}</template>
          <i18n-t v-else keypath="auth.reset.subtitleVerify" tag="span" scope="global">
            <template #email><span class="font-semibold text-navy-internity">{{ email }}</span></template>
          </i18n-t>
        </p>
      </div>

      <form v-if="!resetToken" class="mt-8" @submit="onVerify">
        <PinInputRoot
          :model-value="otpDigits"
          otp
          :disabled="isVerifying"
          :aria-label="t('auth.reset.codeAria')"
          class="flex justify-center gap-2.5"
          @update:model-value="setOtpDigits"
          @complete="onVerify()"
        >
          <PinInputInput
            v-for="(_, index) in CODE_LENGTH"
            :key="index"
            :index="index"
            class="h-11 w-12 rounded-md border border-slate-200 bg-white text-center text-xl font-bold text-navy-internity uppercase shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-navy-internity focus-visible:ring-3 focus-visible:ring-navy-internity/15 disabled:opacity-50"
          />
        </PinInputRoot>

        <Button type="submit" variant="navy" class="mt-6 h-12 w-full rounded-full text-sm font-bold shadow-md shadow-navy-internity/20" :disabled="isVerifying">
          <Loader2 v-if="isVerifying" class="size-5 animate-spin" />
          <span v-else>{{ t('auth.reset.verify') }}</span>
        </Button>

        <p class="mt-6 text-center text-sm font-medium text-navy-internity">
          {{ t('auth.reset.resendPrompt') }}
          <button
            type="button"
            class="font-bold underline-offset-4 hover:underline disabled:opacity-50"
            :disabled="isResending"
            @click="resendCode({ email })"
          >
            {{ isResending ? t('auth.reset.resending') : t('auth.reset.resendAction') }}
          </button>
        </p>
      </form>

      <form v-else class="mt-8 space-y-4" @submit="onSubmit">
        <PasswordInput
          v-model="form.values.password"
          autocomplete="new-password"
          :placeholder="t('auth.reset.newPasswordPlaceholder')"
          :disabled="isLoading"
          class="h-12 rounded-full border-slate-200 bg-white px-5 placeholder:text-slate-400"
        />

        <PasswordInput
          v-model="form.values.confirmPassword"
          autocomplete="new-password"
          :placeholder="t('auth.reset.confirmPlaceholder')"
          :disabled="isLoading"
          class="h-12 rounded-full border-slate-200 bg-white px-5 placeholder:text-slate-400"
        />

        <Button type="submit" variant="navy" class="mt-4 h-12 w-full rounded-full text-sm font-bold shadow-md shadow-navy-internity/20" :disabled="isLoading">
          <Loader2 v-if="isLoading" class="size-5 animate-spin" />
          <span v-else>{{ t('auth.reset.save') }}</span>
        </Button>
      </form>

      <RouterLink to="/forgot-password" class="mx-auto mt-10 flex w-fit items-center gap-2 text-sm font-medium text-slate-400 transition-colors hover:text-navy-internity">
        <ArrowLeft class="size-4" />
        {{ t('auth.reset.changeEmail') }}
      </RouterLink>
    </div>
  </AuthSplitLayout>
</template>
