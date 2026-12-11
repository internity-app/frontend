<script setup lang="ts">
import { formatDateLong as formatDate } from '@/lib/date'
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useZodForm } from '@/composables/Common/useZodForm'
import * as z from 'zod'
import { ArrowRight, Loader2, TriangleAlert } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PasswordInput } from '@/components/ui/password-input'
import AuthSplitLayout from '@/components/layout/AuthSplitLayout.vue'
import { useVerifyCompanyInvitationQuery } from '@/hooks/Authentication/companyActivation.queries'
import { useActivateCompanyMutation } from '@/hooks/Authentication/companyActivation.mutations'
import type { ActivateCompanyPayload } from '@/types/Authentication/companyActivation'
import type { AxiosError } from 'axios'
import type { ApiErrorResponse } from '@/types/api'

const route = useRoute()
const { t } = useI18n()

const token = computed(() => (typeof route.query.token === 'string' ? route.query.token : ''))

const { data: invitationData, isLoading: isVerifying, isError, error } = useVerifyCompanyInvitationQuery(token)
const invitation = computed(() => invitationData.value?.data)

const verifyErrorMessage = computed(() => {
  if (!token.value) return t('auth.activate.missingToken')
  return (error.value as AxiosError<ApiErrorResponse> | null)?.response?.data?.message || t('auth.activate.unverifiable')
})

const invitationSummary = computed(() => {
  if (!invitation.value) return ''
  const parts: string[] = []
  if (invitation.value.company_quota !== null) {
    parts.push(t('auth.activate.quota', { count: invitation.value.company_quota }))
  }
  parts.push(t('auth.activate.validUntil', { date: formatDate(invitation.value.expires_at) }))
  return parts.join(', ')
})

const schema = computed(() => z.object({
  admin_name: z.string({ error: t('auth.activate.validation.adminNameRequired') }).trim().min(1, t('auth.activate.validation.adminNameRequired')).max(100, t('auth.activate.validation.adminNameMax')),
  position: z.string().max(100, t('auth.activate.validation.positionMax')).optional(),
  phone: z.string({ error: t('auth.activate.validation.phoneRequired') }).trim().min(1, t('auth.activate.validation.phoneRequired')).max(30, t('auth.activate.validation.phoneMax')),
  password: z.string({ error: t('auth.activate.validation.passwordRequired') }).min(8, t('auth.activate.validation.passwordMin')),
  password_confirmation: z.string({ error: t('auth.activate.validation.confirmRequired') }),
}).refine((data) => data.password === data.password_confirmation, {
  message: t('auth.activate.validation.mismatch'),
  path: ['password_confirmation'],
}))

const form = useZodForm({
  schema,
  initialValues: { admin_name: '', position: '', phone: '', password: '', password_confirmation: '' },
})

const { mutate: activate, isPending } = useActivateCompanyMutation()

const onSubmit = form.handleSubmit((values) => {
  const payload: ActivateCompanyPayload = {
    admin_name: values.admin_name.trim(),
    password: values.password,
    password_confirmation: values.password_confirmation,
    position: values.position?.trim() || null,
    phone: values.phone.trim(),
  }

  activate({ token: token.value, payload })
})
</script>

<template>
  <AuthSplitLayout wide :title="t('auth.activate.heroTitle')" :description="t('auth.activate.heroDescription')">
    <div v-if="isVerifying" class="flex flex-col items-center gap-3 py-16 text-slate-500">
      <Loader2 class="size-8 animate-spin text-teal-internity" />
      <p class="text-sm">{{ t('auth.activate.verifying') }}</p>
    </div>

    <div v-else-if="isError || !invitation" class="mx-auto w-full max-w-sm space-y-4 text-center">
      <div class="mx-auto flex size-14 items-center justify-center rounded-full bg-red-50 text-red-600">
        <TriangleAlert class="size-7" />
      </div>
      <h2 class="text-3xl font-bold tracking-tight text-navy-internity sm:text-4xl">{{ t('auth.activate.invalidTitle') }}</h2>
      <p class="text-sm text-slate-500">{{ verifyErrorMessage }}</p>
      <Button as-child variant="teal" class="h-11 rounded-xl px-8 text-sm font-semibold shadow-md shadow-teal-internity/25">
        <RouterLink :to="{ name: 'login' }">{{ t('auth.activate.toLogin') }}</RouterLink>
      </Button>
    </div>

    <div v-else class="w-full">
      <div class="text-center">
        <h2 class="text-3xl font-bold tracking-tight text-navy-internity sm:text-4xl">{{ t('auth.activate.title') }}</h2>
        <p class="mt-2 text-sm text-slate-500">{{ t('auth.activate.invitedBy', { school: invitation.school_name || t('auth.activate.defaultSchool') }) }}</p>
      </div>

      <div class="mt-5 rounded-xl border border-teal-internity/30 bg-teal-soft-internity/20 px-4 py-3.5 text-sm">
        <p class="font-bold text-navy-internity">{{ invitation.company_name || '-' }}</p>
        <p class="mt-0.5 break-all text-xs text-slate-600">{{ invitation.email }}</p>
        <p class="mt-0.5 text-xs text-slate-500">{{ invitationSummary }}</p>
      </div>

      <form class="mt-5 grid gap-4 md:grid-cols-2" @submit="onSubmit">
        <div class="space-y-1.5 md:col-span-2">
          <Label for="activate_admin_name" class="text-xs font-semibold text-navy-internity">{{ t('auth.activate.adminName') }}</Label>
          <Input
            id="activate_admin_name"
            v-model="form.values.admin_name"
            autocomplete="name"
            :placeholder="t('auth.activate.fullNamePlaceholder')"
            :disabled="isPending"
            class="h-11 rounded-xl border-slate-200 bg-slate-100/80 px-3.5 text-navy-internity placeholder:text-slate-400 focus-visible:border-teal-internity focus-visible:bg-white focus-visible:ring-teal-internity/20"
          />
        </div>

        <div class="space-y-1.5">
          <Label for="activate_position" class="text-xs font-semibold text-navy-internity">{{ t('auth.activate.position') }}</Label>
          <Input
            id="activate_position"
            v-model="form.values.position"
            :placeholder="t('auth.activate.positionPlaceholder')"
            :disabled="isPending"
            class="h-11 rounded-xl border-slate-200 bg-slate-100/80 px-3.5 text-navy-internity placeholder:text-slate-400 focus-visible:border-teal-internity focus-visible:bg-white focus-visible:ring-teal-internity/20"
          />
        </div>

        <div class="space-y-1.5">
          <Label for="activate_phone" class="text-xs font-semibold text-navy-internity">{{ t('auth.activate.phone') }}</Label>
          <Input
            id="activate_phone"
            v-model="form.values.phone"
            type="tel"
            autocomplete="tel"
            placeholder="08xxxxxxxxxx"
            :disabled="isPending"
            class="h-11 rounded-xl border-slate-200 bg-slate-100/80 px-3.5 text-navy-internity placeholder:text-slate-400 focus-visible:border-teal-internity focus-visible:bg-white focus-visible:ring-teal-internity/20"
          />
        </div>

        <div class="space-y-1.5">
          <Label for="activate_password" class="text-xs font-semibold text-navy-internity">{{ t('auth.activate.password') }}</Label>
          <PasswordInput
            id="activate_password"
            v-model="form.values.password"
            autocomplete="new-password"
            :placeholder="t('auth.activate.passwordPlaceholder')"
            :disabled="isPending"
            class="h-11 rounded-xl border-slate-200 bg-slate-100/80 px-3.5 text-navy-internity placeholder:text-slate-400 focus-visible:border-teal-internity focus-visible:bg-white focus-visible:ring-teal-internity/20"
          />
        </div>

        <div class="space-y-1.5">
          <Label for="activate_confirm" class="text-xs font-semibold text-navy-internity">{{ t('auth.activate.confirm') }}</Label>
          <PasswordInput
            id="activate_confirm"
            v-model="form.values.password_confirmation"
            autocomplete="new-password"
            :placeholder="t('auth.activate.confirmPlaceholder')"
            :disabled="isPending"
            class="h-11 rounded-xl border-slate-200 bg-slate-100/80 px-3.5 text-navy-internity placeholder:text-slate-400 focus-visible:border-teal-internity focus-visible:bg-white focus-visible:ring-teal-internity/20"
          />
        </div>

        <Button
          type="submit"
          variant="teal"
          class="mt-1 h-12 w-full rounded-xl text-sm font-semibold shadow-md shadow-teal-internity/25 md:col-span-2"
          :disabled="isPending"
        >
          <Loader2 v-if="isPending" class="size-5 animate-spin" />
          <template v-else>
            <span>{{ t('auth.activate.submit') }}</span>
            <ArrowRight class="size-4" />
          </template>
        </Button>
      </form>
    </div>

    <template v-if="!isVerifying && !isError && invitation" #footer>
      <p class="text-xs font-medium text-slate-500">
        {{ t('auth.activate.haveAccount') }}
        <RouterLink :to="{ name: 'login' }" class="font-semibold text-teal-internity underline-offset-4 hover:underline">
          {{ t('auth.activate.loginNow') }}
        </RouterLink>
      </p>
    </template>
  </AuthSplitLayout>
</template>
