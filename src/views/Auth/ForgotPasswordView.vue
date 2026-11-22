<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useZodForm } from '@/composables/Common/useZodForm'
import * as z from 'zod'
import { Loader2, ArrowLeft } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import AuthSplitLayout from '@/components/layout/AuthSplitLayout.vue'
import { useForgotPasswordMutation } from '@/hooks/Authentication/auth.mutations'
import type { ForgotPasswordPayload } from '@/types/Authentication/Auth'

const router = useRouter()
const { t } = useI18n()

const forgotSchema = computed(() => z.object({
  email: z.string().email(t('auth.forgot.validation.emailInvalid'))
}))

const form = useZodForm<ForgotPasswordPayload>({
  schema: forgotSchema,
  initialValues: { email: '' },
})

const { mutate: forgotMutation, isPending: isLoading } = useForgotPasswordMutation()

const onSubmit = form.handleSubmit((values) => {
  forgotMutation(values, {
    onSuccess: () => {
      router.push({ name: 'reset-password', query: { email: values.email } })
    },
  })
})
</script>

<template>
  <AuthSplitLayout :title="t('auth.forgot.heroTitle')" :description="t('auth.forgot.heroDescription')">
    <div class="mx-auto w-full max-w-sm">
      <div class="text-center">
        <h2 class="text-4xl font-bold tracking-tight text-navy-internity">{{ t('auth.forgot.title') }}</h2>
        <p class="mt-2 text-sm text-slate-400">{{ t('auth.forgot.subtitle') }}</p>
      </div>

      <form class="mt-8 space-y-4" @submit="onSubmit">
        <Input
          v-model="form.values.email"
          type="email"
          autocomplete="email"
          :placeholder="t('auth.forgot.emailPlaceholder')"
          :disabled="isLoading"
          class="h-12 rounded-full border-slate-200 bg-white px-5 placeholder:text-slate-400"
        />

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
