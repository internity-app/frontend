<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import * as z from 'zod'
import { Loader2, ArrowLeft } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import {
  FormControl,
  FormField,
  FormItem,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import LocaleSwitcher from '@/components/layout/LocaleSwitcher.vue'
import AuthBackdrop from '@/components/ui/AuthBackdrop.vue'
import { useForgotPasswordMutation } from '@/hooks/Authentication/auth.mutations'
import type { ForgotPasswordPayload } from '@/types/Authentication/Auth'
import type { AxiosError } from 'axios'
import type { ApiErrorResponse } from '@/types/api'

const router = useRouter()
const { t } = useI18n()

const forgotSchema = computed(() => toTypedSchema(z.object({
  email: z.string().email(t('auth.forgot.validation.emailInvalid'))
})))

const form = useForm<ForgotPasswordPayload>({
  validationSchema: forgotSchema,
})

const { mutateAsync: forgotMutation, isPending: isLoading } = useForgotPasswordMutation()

const onSubmit = form.handleSubmit(async (values) => {
  try {
    await forgotMutation(values)
    router.push({ name: 'reset-password', query: { email: values.email } })
  } catch (error: unknown) {
    const axiosError = error as AxiosError<ApiErrorResponse>
    if (axiosError.response?.status === 422 && axiosError.response.data?.errors) {
      const backendErrors = axiosError.response.data.errors
      for (const field in backendErrors) {
        form.setFieldError(field as keyof ForgotPasswordPayload, backendErrors[field][0])
      }
    }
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
            {{ t('auth.forgot.heroTitle') }}
          </h1>
          <p class="text-sm font-light text-white/80 leading-relaxed pr-6">
            {{ t('auth.forgot.heroDescription') }}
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
          <h2 class="text-3xl sm:text-4xl font-bold text-navy-internity tracking-tight">{{ t('auth.forgot.title') }}</h2>
          <p class="text-sm text-slate-400 mt-2">{{ t('auth.forgot.subtitle') }}</p>
        </div>

        <form @submit="onSubmit" class="w-full max-w-sm space-y-4">
          <FormField v-slot="{ componentField }" name="email">
            <FormItem>
              <FormControl>
                <Input type="email" :placeholder="t('auth.forgot.emailPlaceholder')" v-bind="componentField" :disabled="isLoading" class="rounded-full h-12 px-5 bg-white border-slate-200 focus-visible:ring-navy-internity/20 shadow-sm" />
              </FormControl>
              <FormMessage class="ml-4" />
            </FormItem>
          </FormField>

          <Button type="submit" variant="navy" class="mt-6 w-full py-6 rounded-full text-sm font-bold shadow-md shadow-navy-internity/20" :disabled="isLoading">
            <Loader2 v-if="isLoading" class="h-5 w-5 animate-spin" />
            <span v-else>{{ t('auth.forgot.submit') }}</span>
          </Button>
        </form>

        <RouterLink to="/login" class="mt-8 text-sm text-slate-400 hover:text-navy-internity transition-colors font-medium flex items-center gap-2">
          <ArrowLeft class="w-4 h-4" /> {{ t('auth.forgot.back') }}
        </RouterLink>
        </div>

      </div>
    </div>
  </div>
</template>

