<script setup lang="ts">
import InfoNote from '@/components/shared/InfoNote.vue';
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { toLocalDatetime } from '@/lib/date';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DateInput } from '@/components/ui/date-input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import { useAuthStore } from '@/lib/stores/auth';
import { useAnnouncementTargetScope } from '@/composables/School/Announcements/useAnnouncementTargetScope';
import { Loader2, Save, X } from '@lucide/vue';
import FileAttachmentPicker from '@/components/shared/FileAttachmentPicker.vue';
import FileAttachmentLink from '@/components/shared/FileAttachmentLink.vue';
import {
  ANNOUNCEMENT_ATTACHMENT_EXTENSIONS,
  ANNOUNCEMENT_MAX_ATTACHMENTS,
  ANNOUNCEMENT_MAX_ATTACHMENT_SIZE,
  type AnnouncementPayload,
  type SchoolAnnouncement,
} from '@/types/School/Announcements/announcement';

const props = defineProps<{
  announcement?: SchoolAnnouncement | null;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: AnnouncementPayload): void;
}>();

const { t } = useI18n();
const router = useRouter();
const isEdit = computed(() => !!props.announcement);

const emptyToNull = (v: string | null | undefined) => (v && v.trim() !== '' ? v : null);

const schema = computed(() => z.object({
  title: z.string({ error: t('schoolFeedback.announcements.validation.titleRequired') }).trim().min(1, t('schoolFeedback.announcements.validation.titleRequired')).max(200, t('schoolFeedback.announcements.validation.titleMax')),
  content: z.string({ error: t('schoolFeedback.announcements.validation.contentRequired') }).trim().min(1, t('schoolFeedback.announcements.validation.contentRequired')),
  type: z.enum(['announcement', 'vacancy'], { error: (issue) => (issue.input === undefined ? t('schoolFeedback.announcements.validation.typeRequired') : t('schoolFeedback.announcements.validation.typeInvalid')) }),
  target_type: z.enum(['all_school', 'specific_majors'], { error: (issue) => (issue.input === undefined ? t('schoolFeedback.announcements.validation.targetRequired') : t('schoolFeedback.announcements.validation.targetInvalid')) }),
  major_ids: z.array(z.number()).optional(),
  published_at: z.string().nullable().optional().transform(emptyToNull),
  expires_at: z.string().nullable().optional().transform(emptyToNull),
  attachments: z.array(z.instanceof(File)).superRefine((files, ctx) => {
    if (files.length > ANNOUNCEMENT_MAX_ATTACHMENTS) {
      ctx.addIssue({ code: 'custom', message: t('schoolFeedback.announcements.validation.fileCount', { max: ANNOUNCEMENT_MAX_ATTACHMENTS }) });
    }
    for (const file of files) {
      if (file.size > ANNOUNCEMENT_MAX_ATTACHMENT_SIZE) {
        ctx.addIssue({ code: 'custom', message: t('schoolFeedback.announcements.validation.fileTooLarge', { name: file.name }) });
      } else if (!ANNOUNCEMENT_ATTACHMENT_EXTENSIONS.includes((file.name.split('.').pop() || '').toLowerCase())) {
        ctx.addIssue({ code: 'custom', message: t('schoolFeedback.announcements.validation.fileFormat', { name: file.name }) });
      }
    }
  }),
}).refine(data => data.target_type !== 'specific_majors' || (data.major_ids && data.major_ids.length > 0), {
  message: t('schoolFeedback.announcements.validation.majorsMin'),
  path: ['major_ids']
}).refine(data => !data.published_at || !data.expires_at || new Date(data.expires_at) >= new Date(data.published_at), {
  message: t('schoolFeedback.announcements.validation.expiresBeforePublished'),
  path: ['expires_at']
}));

const { isKaprog, headedMajorIds } = useAnnouncementTargetScope();

const a = props.announcement;
const existingMajorIds = a?.majors?.map((m) => m.id) ?? [];
const kaprogMajorIds = existingMajorIds.filter((mid) => headedMajorIds.value.includes(mid));

const { handleSubmit, values } = useZodForm({
  schema,
  initialValues: {
    title: a?.title ?? '',
    content: a?.content ?? '',
    type: a?.type ?? ('announcement' as const),
    target_type: (isKaprog.value ? 'specific_majors' : (a?.target_type ?? 'all_school')) as 'all_school' | 'specific_majors',
    major_ids: (isKaprog.value ? (kaprogMajorIds.length > 0 ? kaprogMajorIds : [...headedMajorIds.value]) : existingMajorIds) as number[],
    published_at: a?.published_at ? toLocalDatetime(a.published_at) : null,
    expires_at: a?.expires_at ? toLocalDatetime(a.expires_at) : null,
    attachments: [] as File[]
  }
});

const canReadClasses = computed(() => useAuthStore().hasPermission('classes:read'));
const { data: majorsData, isLoading: isLoadingMajors } = canReadClasses.value ? useSchoolMajorsListQuery() : { data: ref(undefined), isLoading: ref(false) };
const visibleMajors = computed(() => (majorsData.value?.data?.data ?? []).filter((major) => !isKaprog.value || headedMajorIds.value.includes(major.id)));

const toggleMajor = (majorId: number) => {
  const current = values.major_ids || [];
  values.major_ids = current.includes(majorId)
    ? current.filter(id => id !== majorId)
    : [...current, majorId];
};

const onSubmit = handleSubmit((formValues) => {
  emit('submit', formValues);
});
</script>

<template>
  <form @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
    <div class="space-y-2">
      <Label>{{ t('schoolFeedback.announcements.form.titleLabel') }}</Label>
      <Input
        :model-value="values.title"
        :placeholder="t('schoolFeedback.announcements.form.titlePlaceholder')"
        @update:model-value="(val) => (values.title = String(val ?? ''))"
      />
    </div>

    <div class="space-y-2">
      <Label>{{ t('schoolFeedback.announcements.form.contentLabel') }}</Label>
      <Textarea
        :model-value="values.content"
        rows="6"
        :placeholder="t('schoolFeedback.announcements.form.contentPlaceholder')"
        @update:model-value="(val) => (values.content = String(val ?? ''))"
      />
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div class="space-y-2">
        <Label>{{ t('schoolFeedback.announcements.form.typeLabel') }}</Label>
        <Select
          :model-value="values.type"
          @update:model-value="(val) => (values.type = String(val) as 'announcement' | 'vacancy')"
        >
          <SelectTrigger>
            <SelectValue :placeholder="t('schoolFeedback.announcements.form.typePlaceholder')" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="announcement">{{ t('schoolFeedback.announcements.type.announcement') }}</SelectItem>
            <SelectItem value="vacancy">{{ t('schoolFeedback.announcements.form.typeVacancy') }}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div v-if="!isKaprog" class="space-y-2">
        <Label>{{ t('schoolFeedback.announcements.form.targetLabel') }}</Label>
        <Select
          :model-value="values.target_type"
          @update:model-value="(val) => (values.target_type = String(val) as 'all_school' | 'specific_majors')"
        >
          <SelectTrigger>
            <SelectValue :placeholder="t('schoolFeedback.announcements.form.targetPlaceholder')" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all_school">{{ t('schoolFeedback.announcements.form.targetAllSchool') }}</SelectItem>
            <SelectItem value="specific_majors">{{ t('schoolFeedback.announcements.target.specificMajors') }}</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>

    <div v-if="values.target_type === 'specific_majors' && canReadClasses" class="space-y-3 p-4 border rounded-md bg-slate-50">
      <Label>{{ t('schoolFeedback.announcements.form.selectMajors') }}</Label>
      <InfoNote v-if="isKaprog">{{ t('schoolFeedback.announcements.form.kaprogMajorsHint') }}</InfoNote>
      <div v-if="isLoadingMajors" class="text-sm text-slate-500 flex items-center">
        <Loader2 class="w-4 h-4 animate-spin" /> {{ t('schoolFeedback.announcements.form.loadingMajors') }}
      </div>
      <div v-else class="grid grid-cols-2 md:grid-cols-3 gap-3">
        <label
          v-for="major in visibleMajors"
          :key="major.id"
          class="flex items-center space-x-2 bg-white p-2 rounded border cursor-pointer hover:bg-slate-50"
        >
          <input
            type="checkbox"
            class="rounded border-slate-300 text-teal-internity focus:ring-teal-internity"
            :checked="(values.major_ids || []).includes(major.id)"
            @change="toggleMajor(major.id)"
          />
          <span class="text-sm">{{ major.name }}</span>
        </label>
      </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div class="space-y-2">
        <Label>{{ t('schoolFeedback.announcements.form.publishedAt') }}</Label>
        <DateInput with-time v-model="values.published_at" class="w-full" />
      </div>

      <div class="space-y-2">
        <Label>{{ t('schoolFeedback.announcements.form.expiresAt') }}</Label>
        <DateInput with-time v-model="values.expires_at" class="w-full" />
      </div>
    </div>

    <div class="space-y-2">
      <Label>{{ isEdit ? t('schoolFeedback.announcements.edit.newAttachment') : t('schoolFeedback.announcements.form.attachment') }}</Label>

      <div v-if="announcement?.attachments?.length" class="rounded-md border border-slate-200 bg-slate-50 p-3 space-y-2">
        <p class="text-xs font-semibold text-slate-600">{{ t('schoolFeedback.announcements.edit.currentFiles') }}</p>
        <ul class="space-y-1">
          <li v-for="file in announcement.attachments" :key="file.id" class="flex items-center gap-2 text-sm">
            <FileAttachmentLink :file="file" :gallery="announcement.attachments" />
          </li>
        </ul>
        <InfoNote variant="warning">{{ t('schoolFeedback.announcements.edit.replaceNotice') }}</InfoNote>
      </div>

      <FileAttachmentPicker
        :model-value="values.attachments"
        accept=".jpg,.jpeg,.png,.pdf,.doc,.docx"
        :hint="t('schoolFeedback.announcements.form.fileHint')"
        :max-files="ANNOUNCEMENT_MAX_ATTACHMENTS"
        @update:model-value="(files) => (values.attachments = files)"
      />
    </div>

    <div class="pt-4 flex justify-end gap-3">
      <Button type="button" variant="outline" @click="router.push('/dashboard/school/announcements')">
        <X class="w-4 h-4" />
        {{ t('schoolFeedback.common.cancel') }}
      </Button>
      <Button type="submit" variant="navy" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
        <Save v-else class="w-4 h-4" />
        {{ isEdit ? t('schoolFeedback.announcements.edit.submit') : t('schoolFeedback.announcements.create.submit') }}
      </Button>
    </div>
  </form>
</template>
