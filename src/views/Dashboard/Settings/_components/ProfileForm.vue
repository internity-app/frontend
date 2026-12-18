<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { useAuthStore } from '@/lib/stores/auth';
import { useUpdateProfileMutation } from '@/hooks/Authentication/settings.mutations';
import { resolveStorageUrl } from '@/lib/file';
import { DateInput } from '@/components/ui/date-input';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ImagePlus, Loader2, Save, Trash2 } from '@lucide/vue';
import type { AppLocale } from '@/types/Authentication/Auth';

const LOCALE_OPTIONS: AppLocale[] = ['id', 'en'];

const { t } = useI18n();
const authStore = useAuthStore();
const canUpdate = computed(() => authStore.hasPermission('auth:update'));

const fullName = computed(() => authStore.user?.full_name || '');
const email = computed(() => authStore.user?.email || '');
const username = computed(() => authStore.user?.username || '');
const isStudent = computed(() => authStore.user?.profile?.type === 'student');

const identityNumber = computed(() => {
  const profile = authStore.user?.profile;
  if (profile?.type === 'student' && profile.nis) return { label: t('settings.profile.studentNumber'), value: profile.nis };
  if (profile?.type === 'school' && profile.nip) return { label: t('settings.profile.employeeNumber'), value: profile.nip };
  return null;
});

const formSchema = computed(() => z.object({
  phone_number: z.string().trim().max(20, t('settings.profile.validation.phoneMax')),
  birth_place: z.string().trim().max(100, t('settings.profile.validation.birthPlaceMax')).nullable().optional(),
  birth_date: z.string().nullable().optional(),
  locale: z.enum(['id', 'en']),
  avatar: z.custom<File | null>().nullable().optional(),
}));

const form = useZodForm({
  schema: formSchema,
  initialValues: {
    phone_number: authStore.user?.phone_number || '',
    birth_place: authStore.user?.profile?.birth_place ?? null,
    birth_date: authStore.user?.profile?.birth_date ?? null,
    locale: (authStore.user?.locale ?? 'id') as AppLocale,
    avatar: null as File | null,
  },
});

watch(() => authStore.user?.locale, (locale) => {
  if (locale) form.values.locale = locale;
});

watch(() => authStore.user?.profile, (profile) => {
  if (profile?.type === 'student') {
    form.values.birth_place = profile.birth_place ?? null;
    form.values.birth_date = profile.birth_date ?? null;
  }
});

const avatarPreview = ref<string | null>(null);
const removeAvatar = ref(false);
const currentAvatar = computed(() => resolveStorageUrl(authStore.user?.avatar));
const avatarSource = computed(() => avatarPreview.value ?? (removeAvatar.value ? null : currentAvatar.value));
const initial = computed(() => fullName.value.charAt(0).toUpperCase() || 'U');

const releasePreview = () => {
  if (avatarPreview.value) URL.revokeObjectURL(avatarPreview.value);
  avatarPreview.value = null;
};

const handleAvatarChange = (event: Event) => {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0] ?? null;
  input.value = '';
  if (!file) return;
  releasePreview();
  removeAvatar.value = false;
  form.values.avatar = file;
  avatarPreview.value = URL.createObjectURL(file);
};

const handleRemoveAvatar = () => {
  releasePreview();
  form.values.avatar = null;
  removeAvatar.value = true;
};

onBeforeUnmount(releasePreview);

const { mutate: updateProfile, isPending } = useUpdateProfileMutation();

const onSubmit = form.handleSubmit((values) => {
  updateProfile(
    {
      phone_number: values.phone_number,
      locale: values.locale,
      ...(isStudent.value
        ? {
          birth_place: values.birth_place?.trim() || null,
          birth_date: values.birth_date || null,
        }
        : {}),
      avatar: values.avatar ?? (removeAvatar.value ? null : undefined),
    },
    {
      onSuccess: () => {
        releasePreview();
        form.values.avatar = null;
        removeAvatar.value = false;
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
        <Button
          v-if="canUpdate && avatarSource"
          type="button"
          variant="ghost"
          size="sm"
          class="-ml-2 text-destructive hover:text-destructive"
          @click="handleRemoveAvatar"
        >
          <Trash2 class="w-4 h-4" />
          {{ t('settings.profile.removePhoto') }}
        </Button>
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

      <div class="space-y-2">
        <Label>{{ t('settings.profile.phone') }}</Label>
        <Input v-model="form.values.phone_number" type="tel" :disabled="!canUpdate" :placeholder="t('settings.profile.phonePlaceholder')" />
      </div>

      <div v-if="isStudent" class="space-y-2">
        <Label>{{ t('settings.profile.birthPlace') }}</Label>
        <Input v-model="form.values.birth_place" :disabled="!canUpdate" :placeholder="t('settings.profile.birthPlacePlaceholder')" />
      </div>

      <div v-if="isStudent" class="space-y-2">
        <Label>{{ t('settings.profile.birthDate') }}</Label>
        <DateInput v-model="form.values.birth_date" :disabled="!canUpdate" />
      </div>

      <div class="space-y-2">
        <label class="text-sm font-medium leading-none">{{ t('settings.profile.email') }}</label>
        <Input :model-value="email" disabled class="font-mono" />
      </div>

      <div class="space-y-2">
        <Label>{{ t('settings.profile.language') }}</Label>
        <Select :model-value="form.values.locale" :disabled="!canUpdate" @update:model-value="(value) => { form.values.locale = value as AppLocale }">
          <SelectTrigger class="w-full">
            <SelectValue :placeholder="t('settings.profile.languagePlaceholder')" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem v-for="option in LOCALE_OPTIONS" :key="option" :value="option">{{ t(`common.language.${option}`) }}</SelectItem>
          </SelectContent>
        </Select>
      </div>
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
