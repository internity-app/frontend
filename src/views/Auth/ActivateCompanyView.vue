<script setup lang="ts">
import { formatDateLong as formatDate } from '@/lib/date'
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useForm } from 'vee-validate'
import { toTypedSchema } from '@vee-validate/zod'
import * as z from 'zod'
import { Loader2, Building2, MailCheck, CalendarClock, Users, TriangleAlert } from 'lucide-vue-next'
import { Button } from '@/components/ui/button'
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import LocaleSwitcher from '@/components/layout/LocaleSwitcher.vue'
import AuthBackdrop from '@/components/ui/AuthBackdrop.vue'
import { useVerifyCompanyInvitationQuery } from '@/hooks/Authentication/companyActivation.queries'
import { useActivateCompanyMutation } from '@/hooks/Authentication/companyActivation.mutations'
import type { ActivateCompanyPayload } from '@/types/Authentication/companyActivation'
import type { AxiosError } from 'axios'
import type { ApiErrorResponse } from '@/types/api'
import { toast } from '@/lib/toast'

const route = useRoute()
const { t } = useI18n()

const token = computed(() => (typeof route.query.token === 'string' ? route.query.token : ''))

const { data: invitationData, isLoading: isVerifying, isError, error } = useVerifyCompanyInvitationQuery(token)
const invitation = computed(() => invitationData.value?.data)

const verifyErrorMessage = computed(() => {
  if (!token.value) return t('auth.activate.missingToken')
  return (error.value as AxiosError<ApiErrorResponse> | null)?.response?.data?.message || t('auth.activate.unverifiable')
})

const schema = computed(() => toTypedSchema(z.object({
  admin_name: z.string({ required_error: t('auth.activate.validation.adminNameRequired') }).trim().min(1, t('auth.activate.validation.adminNameRequired')).max(100, t('auth.activate.validation.adminNameMax')),
  position: z.string().max(100, t('auth.activate.validation.positionMax')).optional(),
  phone: z.string().max(30, t('auth.activate.validation.phoneMax')).optional(),
  password: z.string({ required_error: t('auth.activate.validation.passwordRequired') }).min(8, t('auth.activate.validation.passwordMin')),
  password_confirmation: z.string({ required_error: t('auth.activate.validation.confirmRequired') }),
}).refine((data) => data.password === data.password_confirmation, {
  message: t('auth.activate.validation.mismatch'),
  path: ['password_confirmation'],
})))

const form = useForm({
  validationSchema: schema,
  initialValues: { admin_name: '', position: '', phone: '', password: '', password_confirmation: '' },
})

const { mutate: activate, isPending } = useActivateCompanyMutation()

const FORM_FIELDS = ['admin_name', 'position', 'phone', 'password', 'password_confirmation'] as const
type ActivationFieldName = (typeof FORM_FIELDS)[number]
const isFormField = (field: string): field is ActivationFieldName => (FORM_FIELDS as readonly string[]).includes(field)

const onSubmit = form.handleSubmit((values) => {
  const payload: ActivateCompanyPayload = {
    admin_name: values.admin_name.trim(),
    password: values.password,
    password_confirmation: values.password_confirmation,
    position: values.position?.trim() || null,
    phone: values.phone?.trim() || null,
  }

  activate({ token: token.value, payload }, {
    onError: (err: AxiosError<ApiErrorResponse>) => {
      if (err.response?.status !== 422) return
      const backendErrors = err.response.data?.errors
      if (!backendErrors) {
        toast.error(err.response.data?.message as string)
        return
      }
      for (const field in backendErrors) {
        if (isFormField(field)) form.setFieldError(field, backendErrors[field][0])
      }
    },
  })
})

const inputClass = 'rounded-full h-12 px-5 bg-white border-slate-200 focus-visible:ring-navy-internity/20 shadow-sm'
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

        <div class="z-10 mt-16 max-w-sm space-y-5 relative">
          <h1 class="text-4xl font-semibold leading-tight tracking-wide text-white">
            {{ t('auth.activate.heroTitle') }}
          </h1>
          <p class="text-sm font-light text-white/80 leading-relaxed pr-6">
            {{ t('auth.activate.heroDescription') }}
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
        <div v-if="isVerifying" class="flex flex-col items-center gap-3 text-slate-500">
          <Loader2 class="h-8 w-8 animate-spin text-navy-internity" />
          <p class="text-sm">{{ t('auth.activate.verifying') }}</p>
        </div>

        <div v-else-if="isError || !invitation" class="w-full max-w-sm text-center space-y-4">
          <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
            <TriangleAlert class="h-7 w-7" />
          </div>
          <h2 class="text-2xl font-bold text-navy-internity">{{ t('auth.activate.invalidTitle') }}</h2>
          <p class="text-sm text-slate-500">{{ verifyErrorMessage }}</p>
          <Button as-child variant="navy" class="rounded-full px-8">
            <RouterLink :to="{ name: 'login' }">{{ t('auth.activate.toLogin') }}</RouterLink>
          </Button>
        </div>

        <template v-else>
          <div class="w-full max-w-sm text-center mb-6">
            <h2 class="text-3xl font-bold text-navy-internity tracking-tight">{{ t('auth.activate.title') }}</h2>
            <p class="text-sm text-slate-400 mt-2">{{ t('auth.activate.invitedBy', { school: invitation.school_name || t('auth.activate.defaultSchool') }) }}</p>
          </div>

          <div class="w-full max-w-sm mb-6 rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-sm">
            <p class="flex items-center gap-2 font-bold text-navy-internity">
              <Building2 class="h-4 w-4 text-teal-internity" /> {{ invitation.company_name || '-' }}
            </p>
            <p class="flex items-center gap-2 text-slate-600">
              <MailCheck class="h-4 w-4 text-slate-400" /> {{ invitation.email }}
            </p>
            <p v-if="invitation.company_quota !== null" class="flex items-center gap-2 text-slate-600">
              <Users class="h-4 w-4 text-slate-400" /> {{ t('auth.activate.quota', { count: invitation.company_quota }) }}
            </p>
            <p class="flex items-center gap-2 text-slate-600">
              <CalendarClock class="h-4 w-4 text-slate-400" /> {{ t('auth.activate.validUntil', { date: formatDate(invitation.expires_at) }) }}
            </p>
          </div>

          <form class="w-full max-w-sm space-y-4" @submit="onSubmit">
            <FormField v-slot="{ componentField }" name="admin_name">
              <FormItem>
                <FormLabel>{{ t('auth.activate.adminName') }}</FormLabel>
                <FormControl>
                  <Input v-bind="componentField" :placeholder="t('auth.activate.fullNamePlaceholder')" :disabled="isPending" :class="inputClass" />
                </FormControl>
                <FormMessage class="ml-4" />
              </FormItem>
            </FormField>

            <FormField v-slot="{ componentField }" name="position">
              <FormItem>
                <FormLabel>{{ t('auth.activate.position') }}</FormLabel>
                <FormControl>
                  <Input v-bind="componentField" :placeholder="t('auth.activate.positionPlaceholder')" :disabled="isPending" :class="inputClass" />
                </FormControl>
                <FormMessage class="ml-4" />
              </FormItem>
            </FormField>

            <FormField v-slot="{ componentField }" name="phone">
              <FormItem>
                <FormLabel>{{ t('auth.activate.phone') }}</FormLabel>
                <FormControl>
                  <Input v-bind="componentField" placeholder="08xxxxxxxxxx" :disabled="isPending" :class="inputClass" />
                </FormControl>
                <FormMessage class="ml-4" />
              </FormItem>
            </FormField>

            <FormField v-slot="{ componentField }" name="password">
              <FormItem>
                <FormLabel>{{ t('auth.activate.password') }}</FormLabel>
                <FormControl>
                  <PasswordInput v-bind="componentField" autocomplete="new-password" :placeholder="t('auth.activate.passwordPlaceholder')" :disabled="isPending" :class="inputClass" />
                </FormControl>
                <FormMessage class="ml-4" />
              </FormItem>
            </FormField>

            <FormField v-slot="{ componentField }" name="password_confirmation">
              <FormItem>
                <FormLabel>{{ t('auth.activate.confirm') }}</FormLabel>
                <FormControl>
                  <PasswordInput v-bind="componentField" autocomplete="new-password" :placeholder="t('auth.activate.confirmPlaceholder')" :disabled="isPending" :class="inputClass" />
                </FormControl>
                <FormMessage class="ml-4" />
              </FormItem>
            </FormField>

            <Button type="submit" variant="navy" class="mt-6 w-full py-6 rounded-full text-sm font-bold shadow-md shadow-navy-internity/20" :disabled="isPending">
              <Loader2 v-if="isPending" class="h-5 w-5 animate-spin" />
              <span v-else>{{ t('auth.activate.submit') }}</span>
            </Button>
          </form>
        </template>
        </div>
      </div>
    </div>
  </div>
</template>
