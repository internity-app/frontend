<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { useAuthStore } from '@/stores/auth';
import { useUpdateProfileMutation } from '@/hooks/Authentication/settings.mutations';
import { resolveStorageUrl } from '@/lib/file';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { ImagePlus, Loader2, Save } from 'lucide-vue-next';
import type { AppLocale } from '@/types/Authentication/Auth';

const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

const LOCALE_OPTIONS: AppLocale[] = ['id', 'en'];

const { t } = useI18n();
const authStore = useAuthStore();
const canUpdate = computed(() => authStore.hasPermission('auth:update'));

const fullName = computed(() => authStore.user?.full_name || '');
const email = computed(() => authStore.user?.email || '');
const username = computed(() => authStore.user?.username || '');

const identityNumber = computed(() => {
  const profile = authStore.user?.profile;
  if (profile?.type === 'student' && profile.nis) return { label: t('settings.profile.studentNumber'), value: profile.nis };
  if (profile?.type === 'school' && profile.nip) return { label: t('settings.profile.employeeNumber'), value: profile.nip };
  return null;
});

const formSchema = computed(() => toTypedSchema(z.object({
  phone_number: z.string().trim().max(20, t('settings.profile.validation.phoneMax')),
  locale: z.enum(['id', 'en']),
  avatar: z.custom<File | null>().nullable().optional().refine(
    (file) => !file || (AVATAR_TYPES.includes(file.type) && file.size <= MAX_AVATAR_BYTES),
    t('settings.profile.validation.avatarInvalid')
  ),
})));

const form = useForm({
  validationSchema: formSchema,
  initialValues: {
    phone_number: authStore.user?.phone_number || '',
    locale: (authStore.user?.locale ?? 'id') as AppLocale,
    avatar: null as File | null,
  },
});

const avatarPreview = ref<string | null>(null);
const currentAvatar = computed(() => resolveStorageUrl(authStore.user?.avatar));
const avatarSource = computed(() => avatarPreview.value ?? currentAvatar.value);
const initial = computed(() => fullName.value.charAt(0).toUpperCase() || 'U');

const releasePreview = () => {
  if (avatarPreview.value) URL.revokeObjectURL(avatarPreview.value);
  avatarPreview.value = null;
};

const handleAvatarChange = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0] ?? null;
  input.value = '';
  releasePreview();
  form.setFieldValue('avatar', file);
  if (file) avatarPreview.value = URL.createObjectURL(file);
};

onBeforeUnmount(releasePreview);

const { mutate: updateProfile, isPending } = useUpdateProfileMutation();

const onSubmit = form.handleSubmit((values) => {
  updateProfile(
    { phone_number: values.phone_number, locale: values.locale, avatar: values.avatar ?? undefined },
    {
      onSuccess: () => {
        releasePreview();
        form.setFieldValue('avatar', null);
      },
    }
  );
});
</script>

<template>
  <form @submit="onSubmit" class="space-y-6">
    <div class="flex items-center gap-4">
      <label class="relative flex h-20 w-20 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-dashed border-slate-300 bg-slate-50 text-slate-400 hover:border-teal-internity">
        <img v-if="avatarSource" :src="avatarSource" :alt="t('settings.profilePhotoAlt')" class="h-full w-full object-cover" />
        <span v-else class="text-2xl font-bold">{{ initial }}</span>
        <span class="absolute inset-x-0 bottom-0 flex justify-center bg-black/40 py-1 text-white">
          <ImagePlus class="w-4 h-4" />
        </span>
        <input type="file" accept="image/jpeg,image/png,image/webp" class="hidden" :disabled="!canUpdate" @change="handleAvatarChange" />
      </label>
      <div class="space-y-1">
        <p class="text-sm font-medium leading-none">{{ t('settings.profile.photo') }}</p>
        <p class="text-xs text-slate-500">{{ t('settings.profile.photoHint') }}</p>
        <p v-if="form.errors.value.avatar" class="text-xs text-red-500">{{ form.errors.value.avatar }}</p>
      </div>
    </div>

    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div class="space-y-2">
        <label class="text-sm font-medium leading-none">{{ t('settings.profile.fullName') }}</label>
        <Input :model-value="fullName" disabled />
      </div>

      <div v-if="username" class="space-y-2">
        <label class="text-sm font-medium leading-none">{{ t('settings.profile.username') }}</label>
        <Input :model-value="username" disabled class="font-mono" />
      </div>

      <div v-if="identityNumber" class="space-y-2">
        <label class="text-sm font-medium leading-none">{{ identityNumber.label }}</label>
        <Input :model-value="identityNumber.value" disabled class="font-mono" />
      </div>

      <FormField v-slot="{ componentField }" name="phone_number">
        <FormItem class="space-y-2">
          <FormLabel>{{ t('settings.profile.phone') }}</FormLabel>
          <FormControl>
            <Input v-bind="componentField" type="tel" :disabled="!canUpdate" :placeholder="t('settings.profile.phonePlaceholder')" />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>

      <div class="space-y-2">
        <label class="text-sm font-medium leading-none">{{ t('settings.profile.email') }}</label>
        <Input :model-value="email" disabled class="font-mono" />
      </div>

      <FormField name="locale">
        <FormItem class="space-y-2">
          <FormLabel>{{ t('settings.profile.language') }}</FormLabel>
          <Select :model-value="form.values.locale" :disabled="!canUpdate" @update:model-value="(value) => form.setFieldValue('locale', value as AppLocale)">
            <FormControl>
              <SelectTrigger class="w-full">
                <SelectValue :placeholder="t('settings.profile.languagePlaceholder')" />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              <SelectItem v-for="option in LOCALE_OPTIONS" :key="option" :value="option">{{ t(`common.language.${option}`) }}</SelectItem>
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      </FormField>
    </div>

    <div class="flex justify-end pt-3 border-t border-slate-200">
      <Button type="submit" variant="navy" :disabled="isPending || !canUpdate">
        <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
        <Save v-else class="w-4 h-4" />
        {{ t('settings.profile.save') }}
      </Button>
    </div>
  </form>
</template>
