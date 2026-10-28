<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DateInput } from '@/components/ui/date-input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useUpdateAnnouncementMutation } from '@/hooks/School/Announcements/announcement.mutations';
import { useSchoolAnnouncementDetailQuery } from '@/hooks/School/Announcements/announcement.queries';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import { useAuthStore } from '@/stores/auth';
import { useAnnouncementTargetScope } from '@/composables/School/Announcements/useAnnouncementTargetScope';
import { Megaphone, Loader2, Save, X, Paperclip } from 'lucide-vue-next';
import FileAttachmentPicker from '@/components/ui/FileAttachmentPicker.vue';
import {
  ANNOUNCEMENT_ATTACHMENT_EXTENSIONS,
  ANNOUNCEMENT_MAX_ATTACHMENTS,
  ANNOUNCEMENT_MAX_ATTACHMENT_SIZE,
} from '@/types/School/Announcements/announcement';

const { t } = useI18n();
const router = useRouter();
const route = useRoute();
const id = route.params.id as string;

const emptyToNull = (v: string | null | undefined) => (v && v.trim() !== '' ? v : null);

const schema = computed(() => toTypedSchema(z.object({
  title: z.string({ required_error: t('schoolFeedback.announcements.validation.titleRequired') }).trim().min(1, t('schoolFeedback.announcements.validation.titleRequired')).max(200, t('schoolFeedback.announcements.validation.titleMax')),
  content: z.string({ required_error: t('schoolFeedback.announcements.validation.contentRequired') }).trim().min(1, t('schoolFeedback.announcements.validation.contentRequired')),
  type: z.enum(['announcement', 'vacancy'], { required_error: t('schoolFeedback.announcements.validation.typeRequired'), invalid_type_error: t('schoolFeedback.announcements.validation.typeInvalid') }),
  target_type: z.enum(['all_school', 'specific_majors'], { required_error: t('schoolFeedback.announcements.validation.targetRequired'), invalid_type_error: t('schoolFeedback.announcements.validation.targetInvalid') }),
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
})));

const { handleSubmit, setFieldValue, resetForm, values, errors } = useForm({
  validationSchema: schema,
});

const canReadClasses = computed(() => useAuthStore().hasPermission('classes:read'));
const { data: majorsData, isLoading: isLoadingMajors } = canReadClasses.value ? useSchoolMajorsListQuery() : { data: ref(undefined), isLoading: ref(false) };
const { data: detailData, isLoading: isLoadingDetail } = useSchoolAnnouncementDetailQuery(id);
const { mutate: updateAnnouncement, isPending } = useUpdateAnnouncementMutation();
const { isKaprog, headedMajorIds } = useAnnouncementTargetScope();
const visibleMajors = computed(() => (majorsData.value?.data?.data ?? []).filter((major) => !isKaprog.value || headedMajorIds.value.includes(major.id)));

const toLocalDatetime = (dateStr: string) => {
  const d = new Date(dateStr);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

watch(detailData, (newVal) => {
  if (newVal?.data) {
    const d = newVal.data;
    const majorIds = d.majors?.map(m => m.id) || [];
    const kaprogMajorIds = majorIds.filter(mid => headedMajorIds.value.includes(mid));
    resetForm({
      values: {
        title: d.title,
        content: d.content,
        type: d.type,
        target_type: isKaprog.value ? 'specific_majors' : d.target_type,
        major_ids: isKaprog.value ? (kaprogMajorIds.length > 0 ? kaprogMajorIds : [...headedMajorIds.value]) : majorIds,
        published_at: d.published_at ? toLocalDatetime(d.published_at) : null,
        expires_at: d.expires_at ? toLocalDatetime(d.expires_at) : null,
        attachments: []
      }
    });
  }
}, { immediate: true });

const toggleMajor = (majorId: number) => {
  const current = values.major_ids || [];
  if (current.includes(majorId)) {
    setFieldValue('major_ids', current.filter(mid => mid !== majorId));
  } else {
    setFieldValue('major_ids', [...current, majorId]);
  }
};

const onSubmit = handleSubmit((formValues) => {
  updateAnnouncement({ id, payload: formValues }, {
    onSuccess: () => {
      router.push({ name: 'school.announcements' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolFeedback.announcements.edit.title')"
      :subtitle="t('schoolFeedback.announcements.edit.subtitle')"
      backUrl="/dashboard/school/announcements"
      :icon="Megaphone"
    />

    <div v-if="isLoadingDetail" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <form v-else @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <FormField v-slot="{ componentField }" name="title">
        <FormItem>
          <FormLabel>{{ t('schoolFeedback.announcements.form.titleLabel') }}</FormLabel>
          <FormControl>
            <Input :placeholder="t('schoolFeedback.announcements.form.titlePlaceholder')" v-bind="componentField" />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField v-slot="{ componentField }" name="content">
        <FormItem>
          <FormLabel>{{ t('schoolFeedback.announcements.form.contentLabel') }}</FormLabel>
          <FormControl>
            <Textarea
              v-bind="componentField"
              rows="6"
              :placeholder="t('schoolFeedback.announcements.form.contentPlaceholder')"
            />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="type">
          <FormItem>
            <FormLabel>{{ t('schoolFeedback.announcements.form.typeLabel') }}</FormLabel>
            <Select v-bind="componentField">
              <FormControl>
                <SelectTrigger>
                  <SelectValue :placeholder="t('schoolFeedback.announcements.form.typePlaceholder')" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="announcement">{{ t('schoolFeedback.announcements.type.announcement') }}</SelectItem>
                <SelectItem value="vacancy">{{ t('schoolFeedback.announcements.form.typeVacancy') }}</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-if="!isKaprog" v-slot="{ componentField }" name="target_type">
          <FormItem>
            <FormLabel>{{ t('schoolFeedback.announcements.form.targetLabel') }}</FormLabel>
            <Select v-bind="componentField">
              <FormControl>
                <SelectTrigger>
                  <SelectValue :placeholder="t('schoolFeedback.announcements.form.targetPlaceholder')" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="all_school">{{ t('schoolFeedback.announcements.form.targetAllSchool') }}</SelectItem>
                <SelectItem value="specific_majors">{{ t('schoolFeedback.announcements.target.specificMajors') }}</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <div v-if="values.target_type === 'specific_majors' && canReadClasses" class="space-y-3 p-4 border rounded-md bg-slate-50">
        <Label>{{ t('schoolFeedback.announcements.form.selectMajors') }}</Label>
        <p v-if="isKaprog" class="text-xs text-slate-500">{{ t('schoolFeedback.announcements.form.kaprogMajorsHint') }}</p>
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
              class="rounded border-slate-300 text-teal-600 focus:ring-teal-600"
              :checked="(values.major_ids || []).includes(major.id)"
              @change="toggleMajor(major.id)"
            />
            <span class="text-sm">{{ major.name }}</span>
          </label>
        </div>
        <div v-if="errors.major_ids" class="text-xs font-medium text-red-500 mt-2">
          {{ errors.major_ids }}
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="published_at">
          <FormItem>
            <FormLabel>{{ t('schoolFeedback.announcements.form.publishedAt') }}</FormLabel>
            <FormControl>
              <DateInput with-time v-bind="componentField" class="w-full" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="expires_at">
          <FormItem>
            <FormLabel>{{ t('schoolFeedback.announcements.form.expiresAt') }}</FormLabel>
            <FormControl>
              <DateInput with-time v-bind="componentField" class="w-full" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <div class="space-y-2">
        <Label>{{ t('schoolFeedback.announcements.edit.newAttachment') }}</Label>

        <div v-if="detailData?.data?.attachments?.length" class="rounded-md border border-slate-200 bg-slate-50 p-3 space-y-2">
          <p class="text-xs font-semibold text-slate-600">{{ t('schoolFeedback.announcements.edit.currentFiles') }}</p>
          <ul class="space-y-1">
            <li v-for="file in detailData.data.attachments" :key="file.id" class="flex items-center gap-2 text-sm">
              <Paperclip class="w-4 h-4 text-slate-400" />
              <a :href="file.file_path" target="_blank" rel="noopener noreferrer" class="text-teal-internity hover:underline">{{ file.file_name }}</a>
            </li>
          </ul>
          <p class="text-xs text-amber-700">{{ t('schoolFeedback.announcements.edit.replaceNotice') }}</p>
        </div>

        <FileAttachmentPicker
          :model-value="values.attachments"
          accept=".jpg,.jpeg,.png,.pdf,.doc,.docx"
          :hint="t('schoolFeedback.announcements.form.fileHint')"
          :max-files="ANNOUNCEMENT_MAX_ATTACHMENTS"
          @update:model-value="(files) => setFieldValue('attachments', files)"
        />
        <div v-if="errors.attachments" class="text-xs font-medium text-red-500">
          {{ errors.attachments }}
        </div>
      </div>

      <div class="pt-4 flex justify-end gap-3">
        <Button type="button" variant="outline" @click="router.push('/dashboard/school/announcements')">
          <X class="w-4 h-4" />
          {{ t('schoolFeedback.common.cancel') }}
        </Button>
        <Button type="submit" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <Save v-else class="w-4 h-4" />
          {{ t('schoolFeedback.announcements.edit.submit') }}
        </Button>
      </div>
    </form>
  </div>
</template>
