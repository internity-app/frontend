<script setup lang="ts">
import { formatDateLong as formatDate } from '@/lib/date'
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useZodForm } from '@/composables/Common/useZodForm'
import * as z from 'zod'
import { Loader2, Building2, MailCheck, CalendarClock, Users, TriangleAlert } from '@lucide/vue'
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

const schema = computed(() => z.object({
  admin_name: z.string({ required_error: t('auth.activate.validation.adminNameRequired') }).trim().min(1, t('auth.activate.validation.adminNameRequired')).max(100, t('auth.activate.validation.adminNameMax')),
  position: z.string().max(100, t('auth.activate.validation.positionMax')).optional(),
  phone: z.string({ required_error: t('auth.activate.validation.phoneRequired') }).trim().min(1, t('auth.activate.validation.phoneRequired')).max(30, t('auth.activate.validation.phoneMax')),
  password: z.string({ required_error: t('auth.activate.validation.passwordRequired') }).min(8, t('auth.activate.validation.passwordMin')),
  password_confirmation: z.string({ required_error: t('auth.activate.validation.confirmRequired') }),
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
      <Loader2 class="size-8 animate-spin text-navy-internity" />
      <p class="text-sm">{{ t('auth.activate.verifying') }}</p>
    </div>

    <div v-else-if="isError || !invitation" class="mx-auto w-full max-w-sm space-y-4 text-center">
      <div class="mx-auto flex size-14 items-center justify-center rounded-full bg-red-50 text-red-600">
        <TriangleAlert class="size-7" />
      </div>
      <h2 class="text-4xl font-bold tracking-tight text-navy-internity">{{ t('auth.activate.invalidTitle') }}</h2>
      <p class="text-sm text-slate-500">{{ verifyErrorMessage }}</p>
      <Button as-child variant="navy" class="h-11 rounded-md px-8 text-sm font-semibold">
        <RouterLink :to="{ name: 'login' }">{{ t('auth.activate.toLogin') }}</RouterLink>
      </Button>
    </div>

    <div v-else class="w-full">
      <div class="text-center">
        <h2 class="text-4xl font-bold tracking-tight text-navy-internity">{{ t('auth.activate.title') }}</h2>
        <p class="mt-2 text-sm text-slate-500">{{ t('auth.activate.invitedBy', { school: invitation.school_name || t('auth.activate.defaultSchool') }) }}</p>
      </div>

      <ul class="mt-5 space-y-3 rounded-xl border border-teal-internity/30 bg-teal-soft-internity/20 p-4 text-sm">
        <li class="flex items-center gap-3 font-bold text-navy-internity">
          <Building2 class="size-4 shrink-0 text-teal-internity" />
          <span>{{ invitation.company_name || '-' }}</span>
        </li>
        <li class="flex items-center gap-3 text-slate-600">
          <MailCheck class="size-4 shrink-0 text-slate-400" />
          <span class="break-all">{{ invitation.email }}</span>
        </li>
        <li v-if="invitation.company_quota !== null" class="flex items-center gap-3 text-slate-600">
          <Users class="size-4 shrink-0 text-slate-400" />
          <span>{{ t('auth.activate.quota', { count: invitation.company_quota }) }}</span>
        </li>
        <li class="flex items-center gap-3 text-slate-600">
          <CalendarClock class="size-4 shrink-0 text-slate-400" />
          <span>{{ t('auth.activate.validUntil', { date: formatDate(invitation.expires_at) }) }}</span>
        </li>
      </ul>

      <form class="mt-6 grid gap-x-6 gap-y-4 md:grid-cols-2" @submit="onSubmit">
        <div class="space-y-2 md:col-span-2">
          <Label class="text-sm font-medium text-slate-900">{{ t('auth.activate.adminName') }}</Label>
          <Input v-model="form.values.admin_name" autocomplete="name" :placeholder="t('auth.activate.fullNamePlaceholder')" :disabled="isPending" class="h-11 rounded-md border-slate-200 bg-white placeholder:text-slate-400" />
        </div>

        <div class="space-y-2">
          <Label class="text-sm font-medium text-slate-900">{{ t('auth.activate.position') }}</Label>
          <Input v-model="form.values.position" :placeholder="t('auth.activate.positionPlaceholder')" :disabled="isPending" class="h-11 rounded-md border-slate-200 bg-white placeholder:text-slate-400" />
        </div>

        <div class="space-y-2">
          <Label class="text-sm font-medium text-slate-900">{{ t('auth.activate.phone') }}</Label>
          <Input v-model="form.values.phone" type="tel" autocomplete="tel" placeholder="08xxxxxxxxxx" :disabled="isPending" class="h-11 rounded-md border-slate-200 bg-white placeholder:text-slate-400" />
        </div>

        <div class="space-y-2">
          <Label class="text-sm font-medium text-slate-900">{{ t('auth.activate.password') }}</Label>
          <PasswordInput v-model="form.values.password" autocomplete="new-password" :placeholder="t('auth.activate.passwordPlaceholder')" :disabled="isPending" class="h-11 rounded-md border-slate-200 bg-white placeholder:text-slate-400" />
        </div>

        <div class="space-y-2">
          <Label class="text-sm font-medium text-slate-900">{{ t('auth.activate.confirm') }}</Label>
          <PasswordInput v-model="form.values.password_confirmation" autocomplete="new-password" :placeholder="t('auth.activate.confirmPlaceholder')" :disabled="isPending" class="h-11 rounded-md border-slate-200 bg-white placeholder:text-slate-400" />
        </div>

        <Button type="submit" variant="navy" class="mt-2 h-11 w-full rounded-md text-sm font-semibold md:col-span-2" :disabled="isPending">
          <Loader2 v-if="isPending" class="size-5 animate-spin" />
          <span v-else>{{ t('auth.activate.submit') }}</span>
        </Button>
      </form>
    </div>
  </AuthSplitLayout>
</template>
