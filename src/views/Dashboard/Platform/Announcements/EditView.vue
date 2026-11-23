<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DateInput } from '@/components/ui/date-input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import { usePlatformAnnouncementDetailQuery } from '@/hooks/Platform/Announcements/platformAnnouncement.queries';
import { useUpdatePlatformAnnouncementMutation } from '@/hooks/Platform/Announcements/platformAnnouncement.mutations';
import { Megaphone, Loader2, Save, X } from '@lucide/vue';
import type { UpdatePlatformAnnouncementPayload, PlatformAnnouncementType, PlatformAnnouncementSeverity } from '@/types/Platform/Announcements/platformAnnouncement';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';

const router = useRouter();
const route = useRoute();
const { t } = useI18n();
const id = route.params.id as string;

const emptyToNull = (v: string | null | undefined) => (v && v.trim() !== '' ? v.trim() : null);

const formSchema = computed(() => z.object({
  title: z.string({ error: t('platform.announcements.form.validation.titleRequired') }).trim().min(1, t('platform.announcements.form.validation.titleRequired')).max(255, t('platform.announcements.form.validation.titleMax')),
  message: z.string({ error: t('platform.announcements.form.validation.messageRequired') }).trim().min(1, t('platform.announcements.form.validation.messageRequired')),
  type: z.enum(['maintenance', 'incident', 'announcement'], { error: (issue) => (issue.input === undefined ? t('platform.announcements.form.validation.typeRequired') : t('platform.announcements.form.validation.typeInvalid')) }),
  severity: z.enum(['info', 'warning', 'critical'], { error: (issue) => (issue.input === undefined ? t('platform.announcements.form.validation.severityRequired') : t('platform.announcements.form.validation.severityInvalid')) }),
  is_blocking: z.boolean(),
  is_active: z.boolean(),
  action_url: z.string().nullable().optional()
    .refine((v) => !v || v.trim() === '' || z.string().url().safeParse(v.trim()).success, t('platform.announcements.form.validation.actionUrlInvalid'))
    .transform(emptyToNull),
  action_label: z.string().max(64, t('platform.announcements.form.validation.actionLabelMax')).nullable().optional().transform(emptyToNull),
  starts_at: z.string().nullable().optional().transform(emptyToNull),
  ends_at: z.string().nullable().optional().transform(emptyToNull),
}).refine(
  (v) => !v.starts_at || !v.ends_at || new Date(v.ends_at).getTime() > new Date(v.starts_at).getTime(),
  { message: t('platform.announcements.form.validation.endsAtAfterStartsAt'), path: ['ends_at'] }
));

const toLocalDatetime = (dateStr: string) => {
  const d = new Date(dateStr);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const form = useZodForm({
  schema: formSchema,
  initialValues: {
    title: '',
    message: '',
    type: 'announcement' as PlatformAnnouncementType,
    severity: 'info' as PlatformAnnouncementSeverity,
    is_blocking: false,
    is_active: true,
    action_url: '',
    action_label: '',
    starts_at: '',
    ends_at: ''
  },
});

const { data: announcementData, isLoading: isLoadingData } = usePlatformAnnouncementDetailQuery(id);
const { mutate: updateAnnouncement, isPending } = useUpdatePlatformAnnouncementMutation();

watch(() => announcementData.value?.data, (newData) => {
  if (newData) {
    form.resetForm({
      values: {
        title: newData.title,
        message: newData.message,
        type: newData.type,
        severity: newData.severity,
        is_blocking: newData.is_blocking,
        is_active: newData.is_active,
        action_url: newData.action_url || '',
        action_label: newData.action_label || '',
        starts_at: newData.starts_at ? toLocalDatetime(newData.starts_at) : '',
        ends_at: newData.ends_at ? toLocalDatetime(newData.ends_at) : ''
      }
    });
  }
}, { immediate: true });

const onSubmit = form.handleSubmit((values) => {
  const payload: UpdatePlatformAnnouncementPayload = values;
  updateAnnouncement({ id, payload }, {
    onSuccess: () => {
      router.push({ name: 'platform.announcements.index' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('platform.announcements.edit.title')"
      :subtitle="t('platform.announcements.edit.subtitle')"
      backUrl="/dashboard/platform/announcements"
      :icon="Megaphone"
    />

    <div v-if="isLoadingData" class="flex justify-center p-8">
      <Loader2 class="w-8 h-8 animate-spin text-muted-foreground" />
    </div>

    <div v-else-if="!announcementData?.data" class="p-12 text-center text-sm text-slate-500 bg-white rounded-md border shadow-sm">
      {{ t('platform.announcements.edit.notFound') }}
    </div>

    <div v-else class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <form @submit.prevent="onSubmit" class="space-y-6">
        <div class="space-y-2">
          <Label>{{ t('platform.announcements.form.titleLabel') }}</Label>
          <Input v-model="form.values.title" :placeholder="t('platform.announcements.form.titlePlaceholder')" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('platform.announcements.form.messageLabel') }}</Label>
          <Textarea
            v-model="form.values.message"
            rows="6"
            :placeholder="t('platform.announcements.form.messagePlaceholder')"
          />
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="space-y-2">
            <Label>{{ t('platform.announcements.form.typeLabel') }}</Label>
            <Select :model-value="form.values.type" @update:model-value="(val) => (form.values.type = val as PlatformAnnouncementType)">
              <SelectTrigger>
                <SelectValue :placeholder="t('platform.announcements.form.typePlaceholder')" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="announcement">{{ t('platform.announcements.type.announcement') }}</SelectItem>
                <SelectItem value="maintenance">{{ t('platform.announcements.type.maintenance') }}</SelectItem>
                <SelectItem value="incident">{{ t('platform.announcements.type.incident') }}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div class="space-y-2">
            <Label>{{ t('platform.announcements.form.severityLabel') }}</Label>
            <Select :model-value="form.values.severity" @update:model-value="(val) => (form.values.severity = val as PlatformAnnouncementSeverity)">
              <SelectTrigger>
                <SelectValue :placeholder="t('platform.announcements.form.severityPlaceholder')" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="info">{{ t('platform.announcements.severity.info') }}</SelectItem>
                <SelectItem value="warning">{{ t('platform.announcements.severity.warning') }}</SelectItem>
                <SelectItem value="critical">{{ t('platform.announcements.severity.critical') }}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="space-y-2">
            <Label>{{ t('platform.announcements.form.startsAtLabel') }}</Label>
            <DateInput v-model="form.values.starts_at" with-time />
          </div>

          <div class="space-y-2">
            <Label>{{ t('platform.announcements.form.endsAtLabel') }}</Label>
            <DateInput v-model="form.values.ends_at" with-time />
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="space-y-2">
            <Label>{{ t('platform.announcements.form.actionLabelLabel') }}</Label>
            <Input v-model="form.values.action_label" :placeholder="t('platform.announcements.form.actionLabelPlaceholder')" />
          </div>

          <div class="space-y-2">
            <Label>{{ t('platform.announcements.form.actionUrlLabel') }}</Label>
            <Input v-model="form.values.action_url" :placeholder="t('platform.announcements.form.actionUrlPlaceholder')" />
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <label
            class="flex cursor-pointer items-start gap-3.5 rounded-lg border p-4 transition-all"
            :class="form.values.is_blocking ? 'border-amber-500 bg-amber-50/40 shadow-xs ring-1 ring-amber-500/20' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'"
          >
            <input
              v-model="form.values.is_blocking"
              type="checkbox"
              class="mt-0.5 h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-600 accent-amber-600 cursor-pointer shrink-0"
            />
            <div class="space-y-1">
              <p class="text-sm font-semibold text-navy-internity leading-none">{{ t('platform.announcements.form.blockingLabel') }}</p>
              <p class="text-xs text-slate-500 leading-relaxed">{{ t('platform.announcements.form.blockingDescription') }}</p>
            </div>
          </label>

          <label
            class="flex cursor-pointer items-start gap-3.5 rounded-lg border p-4 transition-all"
            :class="form.values.is_active ? 'border-teal-internity bg-teal-50/30 shadow-xs ring-1 ring-teal-internity/20' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'"
          >
            <input
              v-model="form.values.is_active"
              type="checkbox"
              class="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-internity focus:ring-teal-internity accent-teal-internity cursor-pointer shrink-0"
            />
            <div class="space-y-1">
              <p class="text-sm font-semibold text-navy-internity leading-none">{{ t('platform.announcements.form.activeLabel') }}</p>
              <p class="text-xs text-slate-500 leading-relaxed">{{ t('platform.announcements.form.activeDescription') }}</p>
            </div>
          </label>
        </div>

        <div class="pt-4 flex justify-end gap-3">
          <Button type="button" variant="outline" @click="router.push('/dashboard/platform/announcements')">
            <X class="w-4 h-4" />
            {{ t('common.actions.cancel') }}
          </Button>
          <Button variant="navy" type="submit" :disabled="isPending">
            <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
            <Save v-else class="w-4 h-4" />
            {{ t('platform.announcements.edit.submit') }}
          </Button>
        </div>
      </form>
    </div>
  </div>
</template>
