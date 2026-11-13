<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useForm } from 'vee-validate'
import * as z from 'zod'
import { Loader2, ArrowLeft } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import AuthSplitLayout from '@/components/ui/AuthSplitLayout.vue'
import { useForgotPasswordMutation } from '@/hooks/Authentication/auth.mutations'
import type { ForgotPasswordPayload } from '@/types/Authentication/Auth'
import type { AxiosError } from 'axios'
import type { ApiErrorResponse } from '@/types/api'

const router = useRouter()
const { t } = useI18n()

const forgotSchema = computed(() => z.object({
  email: z.string().email(t('auth.forgot.validation.emailInvalid'))
}))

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
  <AuthSplitLayout :title="t('auth.forgot.heroTitle')" :description="t('auth.forgot.heroDescription')">
    <div class="mx-auto w-full max-w-sm">
      <div class="text-center">
        <h2 class="text-4xl font-bold tracking-tight text-navy-internity">{{ t('auth.forgot.title') }}</h2>
        <p class="mt-2 text-sm text-slate-400">{{ t('auth.forgot.subtitle') }}</p>
      </div>

      <form class="mt-8 space-y-1" @submit="onSubmit">
        <FormField v-slot="{ componentField }" name="email">
          <FormItem class="relative pb-5">
            <FormControl>
              <Input
                type="email"
                autocomplete="email"
                :placeholder="t('auth.forgot.emailPlaceholder')"
                v-bind="componentField"
                :disabled="isLoading"
                class="h-12 rounded-full border-slate-200 bg-white px-5 placeholder:text-slate-400"
              />
            </FormControl>
            <FormMessage class="absolute bottom-0 left-5 text-xs leading-4" />
          </FormItem>
        </FormField>

        <Button type="submit" variant="navy" class="h-12 w-full rounded-full text-sm font-bold shadow-md shadow-navy-internity/20" :disabled="isLoading">
          <Loader2 v-if="isLoading" class="size-5 animate-spin" />
          <span v-else>{{ t('auth.forgot.submit') }}</span>
        </Button>
      </form>

      <RouterLink to="/login" class="mx-auto mt-8 flex w-fit items-center gap-2 text-sm font-medium text-slate-400 transition-colors hover:text-navy-internity">
        <ArrowLeft class="size-4" />
        {{ t('auth.forgot.back') }}
      </RouterLink>
    </div>
  </AuthSplitLayout>
</template>
