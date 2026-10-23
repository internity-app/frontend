<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DateInput } from '@/components/ui/date-input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import {
  FormControl, FormField, FormItem, FormLabel, FormMessage
} from '@/components/ui/form';
import { useCreatePlatformAnnouncementMutation } from '@/hooks/Platform/Announcements/platformAnnouncement.mutations';
import { Megaphone, Loader2, Save, X } from 'lucide-vue-next';
import type { StorePlatformAnnouncementPayload, PlatformAnnouncementType, PlatformAnnouncementSeverity } from '@/types/Platform/Announcements/platformAnnouncement';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';

const router = useRouter();
const { t } = useI18n();

const emptyToNull = (v: string | null | undefined) => (v && v.trim() !== '' ? v.trim() : null);

const formSchema = computed(() => toTypedSchema(z.object({
  title: z.string({ required_error: t('platform.announcements.form.validation.titleRequired') }).trim().min(1, t('platform.announcements.form.validation.titleRequired')).max(255, t('platform.announcements.form.validation.titleMax')),
  message: z.string({ required_error: t('platform.announcements.form.validation.messageRequired') }).trim().min(1, t('platform.announcements.form.validation.messageRequired')),
  type: z.enum(['maintenance', 'incident', 'announcement'], { required_error: t('platform.announcements.form.validation.typeRequired'), invalid_type_error: t('platform.announcements.form.validation.typeInvalid') }),
  severity: z.enum(['info', 'warning', 'critical'], { required_error: t('platform.announcements.form.validation.severityRequired'), invalid_type_error: t('platform.announcements.form.validation.severityInvalid') }),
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
)));

const form = useForm({
  validationSchema: formSchema,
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

const { mutate: createAnnouncement, isPending } = useCreatePlatformAnnouncementMutation();

const onSubmit = form.handleSubmit((values) => {
  const payload: StorePlatformAnnouncementPayload = values;
  createAnnouncement(payload, {
    onSuccess: () => {
      router.push({ name: 'platform.announcements.index' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('platform.announcements.create.title')"
      :subtitle="t('platform.announcements.create.subtitle')"
      backUrl="/dashboard/platform/announcements"
      :icon="Megaphone"
    />

    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <form @submit="onSubmit" class="space-y-6">
        <FormField v-slot="{ field }" name="title">
          <FormItem class="space-y-2">
            <FormLabel>{{ t('platform.announcements.form.titleLabel') }}</FormLabel>
            <FormControl>
              <Input v-bind="field" :placeholder="t('platform.announcements.form.titlePlaceholder')" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ field }" name="message">
          <FormItem class="space-y-2">
            <FormLabel>{{ t('platform.announcements.form.messageLabel') }}</FormLabel>
            <FormControl>
              <Textarea
                v-bind="field"
                rows="6"
                :placeholder="t('platform.announcements.form.messagePlaceholder')"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField name="type">
            <FormItem class="space-y-2">
              <FormLabel>{{ t('platform.announcements.form.typeLabel') }}</FormLabel>
              <Select :model-value="form.values.type" @update:model-value="form.setFieldValue('type', $event as PlatformAnnouncementType)">
                <FormControl>
                  <SelectTrigger>
                    <SelectValue :placeholder="t('platform.announcements.form.typePlaceholder')" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="announcement">{{ t('platform.announcements.type.announcement') }}</SelectItem>
                  <SelectItem value="maintenance">{{ t('platform.announcements.type.maintenance') }}</SelectItem>
                  <SelectItem value="incident">{{ t('platform.announcements.type.incident') }}</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField name="severity">
            <FormItem class="space-y-2">
              <FormLabel>{{ t('platform.announcements.form.severityLabel') }}</FormLabel>
              <Select :model-value="form.values.severity" @update:model-value="form.setFieldValue('severity', $event as PlatformAnnouncementSeverity)">
                <FormControl>
                  <SelectTrigger>
                    <SelectValue :placeholder="t('platform.announcements.form.severityPlaceholder')" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="info">{{ t('platform.announcements.severity.info') }}</SelectItem>
                  <SelectItem value="warning">{{ t('platform.announcements.severity.warning') }}</SelectItem>
                  <SelectItem value="critical">{{ t('platform.announcements.severity.critical') }}</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          </FormField>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField v-slot="{ componentField }" name="starts_at">
            <FormItem class="space-y-2">
              <FormLabel>{{ t('platform.announcements.form.startsAtLabel') }}</FormLabel>
              <FormControl>
                <DateInput with-time v-bind="componentField" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ componentField }" name="ends_at">
            <FormItem class="space-y-2">
              <FormLabel>{{ t('platform.announcements.form.endsAtLabel') }}</FormLabel>
              <FormControl>
                <DateInput with-time v-bind="componentField" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField v-slot="{ field }" name="action_label">
            <FormItem class="space-y-2">
              <FormLabel>{{ t('platform.announcements.form.actionLabelLabel') }}</FormLabel>
              <FormControl>
                <Input v-bind="field" :placeholder="t('platform.announcements.form.actionLabelPlaceholder')" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField name="action_url">
            <FormItem class="space-y-2">
              <FormLabel>{{ t('platform.announcements.form.actionUrlLabel') }}</FormLabel>
              <FormControl>
                <Input :model-value="form.values.action_url || ''" @update:model-value="form.setFieldValue('action_url', $event as string)" :placeholder="t('platform.announcements.form.actionUrlPlaceholder')" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField v-slot="{ value, handleChange }" name="is_blocking">
            <FormItem class="space-y-0">
              <label
                class="flex cursor-pointer items-start gap-3.5 rounded-lg border p-4 transition-all"
                :class="value ? 'border-amber-500 bg-amber-50/40 shadow-xs ring-1 ring-amber-500/20' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'"
              >
                <FormControl>
                  <input
                    type="checkbox"
                    :checked="value"
                    @change="handleChange(($event.target as HTMLInputElement).checked)"
                    class="mt-0.5 h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-600 accent-amber-600 cursor-pointer shrink-0"
                  />
                </FormControl>
                <div class="space-y-1">
                  <p class="text-sm font-semibold text-navy-internity leading-none">{{ t('platform.announcements.form.blockingLabel') }}</p>
                  <p class="text-xs text-slate-500 leading-relaxed">{{ t('platform.announcements.form.blockingDescription') }}</p>
                </div>
              </label>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ value, handleChange }" name="is_active">
            <FormItem class="space-y-0">
              <label
                class="flex cursor-pointer items-start gap-3.5 rounded-lg border p-4 transition-all"
                :class="value ? 'border-teal-internity bg-teal-50/30 shadow-xs ring-1 ring-teal-internity/20' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'"
              >
                <FormControl>
                  <input
                    type="checkbox"
                    :checked="value"
                    @change="handleChange(($event.target as HTMLInputElement).checked)"
                    class="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-internity focus:ring-teal-internity accent-teal-internity cursor-pointer shrink-0"
                  />
                </FormControl>
                <div class="space-y-1">
                  <p class="text-sm font-semibold text-navy-internity leading-none">{{ t('platform.announcements.form.activeImmediately') }}</p>
                  <p class="text-xs text-slate-500 leading-relaxed">{{ t('platform.announcements.form.activeImmediatelyDescription') }}</p>
                </div>
              </label>
              <FormMessage />
            </FormItem>
          </FormField>
        </div>

        <div class="pt-4 flex justify-end gap-3">
          <Button type="button" variant="outline" @click="router.push('/dashboard/platform/announcements')">
            <X class="w-4 h-4" />
            {{ t('common.actions.cancel') }}
          </Button>
          <Button variant="navy" type="submit" :disabled="isPending">
            <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
            <Save v-else class="w-4 h-4" />
            {{ t('common.actions.save') }}
          </Button>
        </div>
      </form>
    </div>
  </div>
</template>
