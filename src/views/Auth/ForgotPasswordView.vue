<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useZodForm } from '@/composables/Common/useZodForm'
import * as z from 'zod'
import { ArrowLeft, ArrowRight, Loader2 } from '@lucide/vue'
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
        <h2 class="text-3xl font-bold tracking-tight text-navy-internity sm:text-4xl">{{ t('auth.forgot.title') }}</h2>
        <p class="mt-2 text-sm text-slate-500">{{ t('auth.forgot.subtitle') }}</p>
      </div>

      <form class="mt-7 space-y-4" @submit="onSubmit">
        <Input
          v-model="form.values.email"
          type="email"
          autocomplete="email"
          :aria-label="t('auth.forgot.emailPlaceholder')"
          :placeholder="t('auth.forgot.emailPlaceholder')"
          :disabled="isLoading"
          class="h-12 rounded-xl border-slate-200 bg-slate-100/80 px-4 text-navy-internity placeholder:text-slate-400 focus-visible:border-teal-internity focus-visible:bg-white focus-visible:ring-teal-internity/20"
        />

        <Button
          type="submit"
          variant="teal"
          class="h-12 w-full rounded-xl text-sm font-semibold shadow-md shadow-teal-internity/25"
          :disabled="isLoading"
        >
          <Loader2 v-if="isLoading" class="size-5 animate-spin" />
          <template v-else>
            <span>{{ t('auth.forgot.submit') }}</span>
            <ArrowRight class="size-4" />
          </template>
        </Button>
      </form>
    </div>

    <template #footer>
      <RouterLink
        to="/login"
        class="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-teal-internity transition-colors hover:bg-teal-soft-internity/25 hover:text-teal-dark-internity"
      >
        <ArrowLeft class="size-3.5" />
        {{ t('auth.forgot.back') }}
      </RouterLink>
    </template>
  </AuthSplitLayout>
</template>
