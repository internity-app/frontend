<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useZodForm } from '@/composables/Common/useZodForm'
import { PinInputInput, PinInputRoot } from 'reka-ui'
import * as z from 'zod'
import { ArrowLeft, ArrowRight, Loader2 } from '@lucide/vue'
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
  <AuthSplitLayout
    :title="resetToken ? t('auth.reset.heroTitleNew') : t('auth.reset.heroTitleVerify')"
    :description="resetToken ? t('auth.reset.heroDescriptionNew') : t('auth.reset.heroDescriptionVerify')"
  >
    <div class="mx-auto w-full max-w-sm">
      <div class="text-center">
        <h2 class="text-3xl font-bold tracking-tight text-navy-internity sm:text-4xl">
          {{ resetToken ? t('auth.reset.titleNew') : t('auth.reset.titleVerify') }}
        </h2>
        <p class="mt-2 text-sm text-slate-500">
          <template v-if="resetToken">{{ t('auth.reset.subtitleNew') }}</template>
          <i18n-t v-else keypath="auth.reset.subtitleVerify" tag="span" scope="global">
            <template #email><span class="font-semibold text-navy-internity">{{ email }}</span></template>
          </i18n-t>
        </p>
      </div>

      <form v-if="!resetToken" class="mt-7" @submit="onVerify">
        <PinInputRoot
          :model-value="otpDigits"
          otp
          :disabled="isVerifying"
          :aria-label="t('auth.reset.codeAria')"
          class="flex justify-center gap-2 sm:gap-2.5"
          @update:model-value="setOtpDigits"
          @complete="onVerify()"
        >
          <PinInputInput
            v-for="(_, index) in CODE_LENGTH"
            :key="index"
            :index="index"
            class="h-12 w-11 rounded-xl border border-slate-200 bg-slate-100/80 text-center text-xl font-bold text-navy-internity uppercase transition-all outline-none focus-visible:border-teal-internity focus-visible:bg-white focus-visible:ring-3 focus-visible:ring-teal-internity/20 disabled:opacity-50 sm:size-13"
          />
        </PinInputRoot>

        <Button
          type="submit"
          variant="teal"
          class="mt-6 h-12 w-full rounded-xl text-sm font-semibold shadow-md shadow-teal-internity/25"
          :disabled="isVerifying"
        >
          <Loader2 v-if="isVerifying" class="size-5 animate-spin" />
          <template v-else>
            <span>{{ t('auth.reset.verify') }}</span>
            <ArrowRight class="size-4" />
          </template>
        </Button>

        <p class="mt-5 text-center text-xs text-slate-500">
          {{ t('auth.reset.resendPrompt') }}
          <button
            type="button"
            class="font-semibold text-teal-internity underline-offset-4 hover:underline disabled:opacity-50"
            :disabled="isResending"
            @click="resendCode({ email })"
          >
            {{ isResending ? t('auth.reset.resending') : t('auth.reset.resendAction') }}
          </button>
        </p>
      </form>

      <form v-else class="mt-7 space-y-3.5" @submit="onSubmit">
        <PasswordInput
          v-model="form.values.password"
          autocomplete="new-password"
          :aria-label="t('auth.reset.newPasswordPlaceholder')"
          :placeholder="t('auth.reset.newPasswordPlaceholder')"
          :disabled="isLoading"
          class="h-12 rounded-xl border-slate-200 bg-slate-100/80 px-4 text-navy-internity placeholder:text-slate-400 focus-visible:border-teal-internity focus-visible:bg-white focus-visible:ring-teal-internity/20"
        />

        <PasswordInput
          v-model="form.values.confirmPassword"
          autocomplete="new-password"
          :aria-label="t('auth.reset.confirmPlaceholder')"
          :placeholder="t('auth.reset.confirmPlaceholder')"
          :disabled="isLoading"
          class="h-12 rounded-xl border-slate-200 bg-slate-100/80 px-4 text-navy-internity placeholder:text-slate-400 focus-visible:border-teal-internity focus-visible:bg-white focus-visible:ring-teal-internity/20"
        />

        <Button
          type="submit"
          variant="teal"
          class="mt-2 h-12 w-full rounded-xl text-sm font-semibold shadow-md shadow-teal-internity/25"
          :disabled="isLoading"
        >
          <Loader2 v-if="isLoading" class="size-5 animate-spin" />
          <template v-else>
            <span>{{ t('auth.reset.save') }}</span>
            <ArrowRight class="size-4" />
          </template>
        </Button>
      </form>
    </div>

    <template #footer>
      <RouterLink
        :to="resetToken ? '/login' : '/forgot-password'"
        class="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-teal-internity transition-colors hover:bg-teal-soft-internity/25 hover:text-teal-dark-internity"
      >
        <ArrowLeft class="size-3.5" />
        {{ resetToken ? t('auth.forgot.back') : t('auth.reset.changeEmail') }}
      </RouterLink>
    </template>
  </AuthSplitLayout>
</template>
