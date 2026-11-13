<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useForm } from 'vee-validate'
import { useElementSize } from '@vueuse/core'
import * as z from 'zod'
import { ArrowLeft, Loader2, ScanQrCode } from '@lucide/vue'
import QrScannerDialog from '@/components/ui/QrScannerDialog.vue'
import { Button } from '@/components/ui/button'
import { FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import AuthSplitLayout from '@/components/ui/AuthSplitLayout.vue'
import { currentLocale } from '@/lib/locale'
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

/** Google hanya menerima lebar tombol 200 sampai 400 piksel, jadi tombol dibuat sepenuh wadah dalam batas itu. */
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
  <AuthSplitLayout :title="t('auth.login.welcomeTitle')" :description="t('auth.login.welcomeDescription')">
    <div class="mx-auto w-full max-w-sm">
      <div class="text-center">
        <h2 class="text-4xl font-bold tracking-tight text-navy-internity">{{ t('auth.login.title') }}</h2>
        <p class="mt-2 text-sm font-medium text-slate-400">{{ t('auth.login.subtitle') }}</p>
      </div>

      <form class="mt-8 space-y-0" @submit="onSubmit">
        <FormField v-slot="{ componentField }" name="login">
          <FormItem class="relative pb-5">
            <FormControl>
              <Input
                type="text"
                autocomplete="username"
                :placeholder="t('auth.login.loginPlaceholder')"
                v-bind="componentField"
                :disabled="isLoading"
                class="h-12 rounded-full border-slate-200 bg-white px-5 placeholder:text-slate-400"
              />
            </FormControl>
            <FormMessage class="absolute bottom-0 left-5 text-xs leading-4" />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="password">
          <FormItem class="relative pb-5">
            <FormControl>
              <PasswordInput
                autocomplete="current-password"
                :placeholder="t('auth.login.passwordPlaceholder')"
                v-bind="componentField"
                :disabled="isLoading"
                class="h-12 rounded-full border-slate-200 bg-white px-5 placeholder:text-slate-400"
              />
            </FormControl>
            <FormMessage class="absolute bottom-0 left-5 text-xs leading-4" />
          </FormItem>
        </FormField>

        <FormField v-slot="{ value, handleChange }" name="remember_me">
          <FormItem class="flex flex-row items-center gap-2 pt-2">
            <FormControl>
              <input
                id="remember_me"
                type="checkbox"
                :checked="value"
                class="size-4 cursor-pointer rounded-sm border-slate-300 accent-navy-internity"
                @change="handleChange(($event.target as HTMLInputElement).checked)"
              />
            </FormControl>
            <label for="remember_me" class="cursor-pointer text-sm font-medium text-slate-500 select-none">
              {{ t('auth.login.rememberMe') }}
            </label>
          </FormItem>
        </FormField>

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
