<script setup lang="ts">
import InfoNote from '@/components/shared/InfoNote.vue';
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DateInput } from '@/components/ui/date-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import StringListEditor from '@/components/shared/StringListEditor.vue';
import { Loader2, Save, X } from '@lucide/vue';
import { APP_VERSION_PLATFORM_OPTIONS, APP_VERSION_PLATFORM_LABELS } from '@/types/Platform/AppVersions/appVersion';
import type { AppVersion, AppVersionPayload, AppVersionPlatform, UpdateAppVersionPayload } from '@/types/Platform/AppVersions/appVersion';

const props = defineProps<{
  version?: AppVersion | null;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'create', payload: AppVersionPayload): void;
  (e: 'update', payload: UpdateAppVersionPayload): void;
}>();

const router = useRouter();
const { t } = useI18n();
const isEdit = computed(() => !!props.version);

const requiredInt = (message: string) =>
  z.preprocess(
    (value) => (value === '' || value === null || value === undefined || (typeof value === 'number' && Number.isNaN(value)) ? null : Number(value)),
    z.number({ required_error: message, invalid_type_error: message }).int(t('platform.appVersions.form.validation.integer')).min(1, t('platform.appVersions.form.validation.min1'))
  );

const parseBlacklist = (text: string): number[] =>
  text.split(',').map((part) => part.trim()).filter((part) => part !== '').map(Number);

const schema = computed(() => z.object({
  platform: z.enum(['Android', 'iOS', 'Web'], { required_error: t('platform.appVersions.form.validation.platformRequired'), invalid_type_error: t('platform.appVersions.form.validation.platformRequired') }),
  version: z.string({ required_error: t('platform.appVersions.form.validation.versionRequired') }).trim().min(1, t('platform.appVersions.form.validation.versionRequired')).max(32, t('platform.appVersions.form.validation.versionMax')),
  build_number: requiredInt(t('platform.appVersions.form.validation.buildNumberRequired')),
  min_supported_build_number: requiredInt(t('platform.appVersions.form.validation.minBuildRequired')),
  title: z.string({ required_error: t('platform.appVersions.form.validation.titleRequired') }).trim().min(1, t('platform.appVersions.form.validation.titleRequired')).max(255, t('platform.appVersions.form.validation.titleMax')),
  changelog: z
    .array(z.string().max(500, t('platform.appVersions.form.validation.changelogItemMax')))
    .refine((items) => items.some((item) => item.trim() !== ''), t('platform.appVersions.form.validation.changelogRequired')),
  download_url: z.string({ required_error: t('platform.appVersions.form.validation.downloadUrlRequired') }).trim().min(1, t('platform.appVersions.form.validation.downloadUrlRequired')).url(t('platform.appVersions.form.validation.urlInvalid')),
  blacklisted_text: z.string().refine(
    (text) => parseBlacklist(text).every((n) => Number.isInteger(n) && n >= 1),
    t('platform.appVersions.form.validation.blacklistInvalid')
  ),
  is_force_update: z.boolean(),
  is_active: z.boolean(),
  released_at: z.string().optional(),
}).superRefine((data, ctx) => {
  if (!isEdit.value && data.min_supported_build_number > data.build_number) {
    ctx.addIssue({ code: 'custom', path: ['min_supported_build_number'], message: t('platform.appVersions.form.validation.minBuildTooLarge') });
  }
}));

interface AppVersionFormValues {
  platform: AppVersionPlatform | undefined;
  version: string;
  build_number: number | null;
  min_supported_build_number: number | null;
  title: string;
  changelog: string[];
  download_url: string;
  blacklisted_text: string;
  is_force_update: boolean;
  is_active: boolean;
  released_at?: string;
}

const v = props.version;
const toNumber = (value: number | string | null | undefined) => (value === null || value === undefined || value === '' ? null : Number(value));

const { handleSubmit, values } = useZodForm<AppVersionFormValues>({
  schema,
  initialValues: {
    platform: v?.platform,
    version: v?.version ?? '',
    build_number: v?.build_number ?? null,
    min_supported_build_number: v?.min_supported_build_number ?? null,
    title: v?.title ?? '',
    changelog: v?.changelog.length ? v.changelog : [''],
    download_url: v?.download_url ?? '',
    blacklisted_text: v?.blacklisted_build_numbers.join(', ') ?? '',
    is_force_update: v?.is_force_update ?? false,
    is_active: v?.is_active ?? true,
    released_at: '',
  },
});

const onSubmit = handleSubmit((formValues) => {
  const changelog = formValues.changelog.map((item) => item.trim()).filter((item) => item !== '');
  const blacklisted = parseBlacklist(formValues.blacklisted_text);

  if (isEdit.value) {
    emit('update', {
      title: formValues.title.trim(),
      changelog,
      download_url: formValues.download_url.trim(),
      blacklisted_build_numbers: blacklisted.length ? blacklisted : null,
      is_force_update: formValues.is_force_update,
      is_active: formValues.is_active,
    });
    return;
  }

  if (!formValues.platform || formValues.build_number === null || formValues.min_supported_build_number === null) return;

  const payload: AppVersionPayload = {
    platform: formValues.platform,
    version: formValues.version.trim(),
    build_number: formValues.build_number,
    min_supported_build_number: formValues.min_supported_build_number,
    title: formValues.title.trim(),
    changelog,
    download_url: formValues.download_url.trim(),
    blacklisted_build_numbers: blacklisted.length ? blacklisted : null,
    is_force_update: formValues.is_force_update,
    is_active: formValues.is_active,
  };
  if (formValues.released_at) payload.released_at = new Date(formValues.released_at).toISOString();

  emit('create', payload);
});
</script>

<template>
  <form class="space-y-6" @submit.prevent="onSubmit">
    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <div>
        <h3 class="text-lg font-bold text-navy-internity">{{ t('platform.appVersions.form.identity.title') }}</h3>
        <InfoNote v-if="isEdit" class="mt-3">{{ t('platform.appVersions.form.identity.lockedHint') }}</InfoNote>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="space-y-2">
          <Label>{{ t('platform.appVersions.form.platformLabel') }}</Label>
          <Select
            :model-value="values.platform"
            :disabled="isEdit"
            @update:model-value="(val) => (values.platform = String(val) as AppVersionPlatform)"
          >
            <SelectTrigger class="w-full"><SelectValue :placeholder="t('platform.appVersions.form.platformPlaceholder')" /></SelectTrigger>
            <SelectContent>
              <SelectItem v-for="p in APP_VERSION_PLATFORM_OPTIONS" :key="p" :value="p">{{ APP_VERSION_PLATFORM_LABELS[p] }}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="space-y-2">
          <Label>{{ t('platform.appVersions.form.versionLabel') }}</Label>
          <Input v-model="values.version" :disabled="isEdit" class="w-full" :placeholder="t('platform.appVersions.form.versionPlaceholder')" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('platform.appVersions.form.buildNumberLabel') }}</Label>
          <Input
            :model-value="values.build_number"
            type="number"
            min="1"
            :disabled="isEdit"
            class="w-full"
            :placeholder="t('platform.appVersions.form.buildNumberPlaceholder')"
            @update:model-value="(val) => (values.build_number = toNumber(val))"
          />
          <p class="text-xs text-slate-500">{{ t('platform.appVersions.form.buildNumberHint') }}</p>
        </div>

        <div class="space-y-2">
          <Label>{{ t('platform.appVersions.form.minBuildLabel') }}</Label>
          <Input
            :model-value="values.min_supported_build_number"
            type="number"
            min="1"
            :disabled="isEdit"
            class="w-full"
            :placeholder="t('platform.appVersions.form.minBuildPlaceholder')"
            @update:model-value="(val) => (values.min_supported_build_number = toNumber(val))"
          />
          <p class="text-xs text-slate-500">{{ t('platform.appVersions.form.minBuildHint') }}</p>
        </div>

        <div v-if="!isEdit" class="space-y-2 md:col-span-2">
          <Label>{{ t('platform.appVersions.form.releasedAtLabel') }}</Label>
          <DateInput v-model="values.released_at" with-time class="w-full" />
          <p class="text-xs text-slate-500">{{ t('platform.appVersions.form.releasedAtHint') }}</p>
        </div>
      </div>
    </div>

    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <h3 class="text-lg font-bold text-navy-internity">{{ t('platform.appVersions.form.content.title') }}</h3>

      <div class="space-y-2">
        <Label>{{ t('platform.appVersions.form.titleLabel') }}</Label>
        <Input v-model="values.title" class="w-full" :placeholder="t('platform.appVersions.form.titlePlaceholder')" />
      </div>

      <div class="space-y-2">
        <Label>{{ t('platform.appVersions.form.changelogLabel') }}</Label>
        <StringListEditor
          :model-value="values.changelog"
          :max-length="500"
          :placeholder="t('platform.appVersions.form.changelogPlaceholder')"
          :add-label="t('platform.appVersions.form.changelogAdd')"
          @update:model-value="(items) => (values.changelog = items)"
        />
        <p class="text-xs text-slate-500">{{ t('platform.appVersions.form.changelogHint') }}</p>
      </div>

      <div class="space-y-2">
        <Label>{{ t('platform.appVersions.form.downloadUrlLabel') }}</Label>
        <Input
          v-model="values.download_url"
          class="w-full"
          :placeholder="t('platform.appVersions.form.downloadUrlPlaceholder')"
        />
      </div>
    </div>

    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <h3 class="text-lg font-bold text-navy-internity">{{ t('platform.appVersions.form.control.title') }}</h3>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="space-y-2">
          <Label>{{ t('platform.appVersions.form.control.forceLabel') }}</Label>
          <Select
            :model-value="values.is_force_update ? 'yes' : 'no'"
            @update:model-value="(val) => (values.is_force_update = val === 'yes')"
          >
            <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="no">{{ t('platform.appVersions.form.control.forceNo') }}</SelectItem>
              <SelectItem value="yes">{{ t('platform.appVersions.form.control.forceYes') }}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="space-y-2">
          <Label>{{ t('platform.appVersions.form.control.statusLabel') }}</Label>
          <Select
            :model-value="values.is_active ? 'active' : 'inactive'"
            @update:model-value="(val) => (values.is_active = val === 'active')"
          >
            <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="active">{{ t('platform.appVersions.form.control.statusActive') }}</SelectItem>
              <SelectItem value="inactive">{{ t('platform.appVersions.form.control.statusInactive') }}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="space-y-2 md:col-span-2">
          <Label>{{ t('platform.appVersions.form.control.blacklistLabel') }}</Label>
          <Input v-model="values.blacklisted_text" class="w-full" :placeholder="t('platform.appVersions.form.control.blacklistPlaceholder')" />
          <p class="text-xs text-slate-500">{{ t('platform.appVersions.form.control.blacklistHint') }}</p>
        </div>
      </div>
    </div>

    <div class="pt-2 flex justify-end gap-3">
      <Button type="button" variant="outline" @click="router.push({ name: 'platform.app-versions' })">
        <X class="w-4 h-4" />
        {{ t('common.actions.cancel') }}
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
        <Save v-else class="w-4 h-4" />
        {{ isEdit ? t('platform.appVersions.form.submitEdit') : t('platform.appVersions.form.submitCreate') }}
      </Button>
    </div>
  </form>
</template>
