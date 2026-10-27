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
import { Megaphone, Loader2, Upload, Save, X } from 'lucide-vue-next';

const { t } = useI18n();
const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();
const id = route.params.id as string;

const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'pdf', 'doc', 'docx'];
const MAX_FILE_SIZE = 10240 * 1024;

const emptyToNull = (v: string | null | undefined) => (v && v.trim() !== '' ? v : null);

const schema = computed(() => toTypedSchema(z.object({
  title: z.string({ required_error: t('schoolFeedback.announcements.validation.titleRequired') }).trim().min(1, t('schoolFeedback.announcements.validation.titleRequired')).max(200, t('schoolFeedback.announcements.validation.titleMax')),
  content: z.string({ required_error: t('schoolFeedback.announcements.validation.contentRequired') }).trim().min(1, t('schoolFeedback.announcements.validation.contentRequired')),
  type: z.enum(['announcement', 'vacancy'], { required_error: t('schoolFeedback.announcements.validation.typeRequired'), invalid_type_error: t('schoolFeedback.announcements.validation.typeInvalid') }),
  target_type: z.enum(['all_school', 'specific_majors'], { required_error: t('schoolFeedback.announcements.validation.targetRequired'), invalid_type_error: t('schoolFeedback.announcements.validation.targetInvalid') }),
  major_ids: z.array(z.number()).optional(),
  published_at: z.string().nullable().optional().transform(emptyToNull),
  expires_at: z.string().nullable().optional().transform(emptyToNull),
  attachment_file: z.instanceof(File).nullable().optional()
    .refine((f) => !f || f.size <= MAX_FILE_SIZE, t('schoolFeedback.announcements.validation.fileTooLarge'))
    .refine((f) => !f || ALLOWED_EXTENSIONS.includes((f.name.split('.').pop() || '').toLowerCase()), t('schoolFeedback.announcements.validation.fileFormat'))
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

const fileInput = ref<HTMLInputElement | null>(null);

const canReadClasses = computed(() => authStore.hasPermission('classes:read'));
const { data: majorsData, isLoading: isLoadingMajors } = useSchoolMajorsListQuery(canReadClasses);
const { data: detailData, isLoading: isLoadingDetail } = useSchoolAnnouncementDetailQuery(id);
const { mutate: updateAnnouncement, isPending } = useUpdateAnnouncementMutation();

const toLocalDatetime = (dateStr: string) => {
  const d = new Date(dateStr);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

watch(detailData, (newVal) => {
  if (newVal?.data) {
    const d = newVal.data;
    resetForm({
      values: {
        title: d.title,
        content: d.content,
        type: d.type,
        target_type: d.target_type,
        major_ids: d.majors?.map(m => m.id) || [],
        published_at: d.published_at ? toLocalDatetime(d.published_at) : null,
        expires_at: d.expires_at ? toLocalDatetime(d.expires_at) : null,
        attachment_file: null
      }
    });
  }
}, { immediate: true });

const handleFileChange = (e: Event) => {
  const target = e.target as HTMLInputElement;
  if (target.files && target.files.length > 0) {
    setFieldValue('attachment_file', target.files[0]);
  } else {
    setFieldValue('attachment_file', null);
  }
};

const triggerFileInput = () => {
  fileInput.value?.click();
};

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

        <FormField v-slot="{ componentField }" name="target_type">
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

      <div v-if="values.target_type === 'specific_majors'" class="space-y-3 p-4 border rounded-md bg-slate-50">
        <Label>{{ t('schoolFeedback.announcements.form.selectMajors') }}</Label>
        <div v-if="isLoadingMajors" class="text-sm text-slate-500 flex items-center">
          <Loader2 class="w-4 h-4 animate-spin" /> {{ t('schoolFeedback.announcements.form.loadingMajors') }}
        </div>
        <div v-else class="grid grid-cols-2 md:grid-cols-3 gap-3">
          <label
            v-for="major in majorsData?.data?.data"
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
        <div class="flex items-center gap-4">
          <input
            type="file"
            ref="fileInput"
            class="hidden"
            accept=".jpg,.jpeg,.png,.pdf,.doc,.docx"
            @change="handleFileChange"
          />
          <Button type="button" variant="outline" @click="triggerFileInput">
            <Upload class="w-4 h-4" />
            {{ t('schoolFeedback.announcements.form.pickFile') }}
          </Button>
          <span class="text-sm text-slate-500" v-if="values.attachment_file">
            {{ values.attachment_file.name }}
          </span>
          <span class="text-sm text-slate-500" v-else-if="detailData?.data?.attachment">
            {{ t('schoolFeedback.announcements.edit.currentFile', { name: detailData.data.attachment.file_name }) }}
          </span>
          <span class="text-sm text-slate-500" v-else>
            {{ t('schoolFeedback.announcements.form.noFile') }}
          </span>
        </div>
        <p class="text-xs text-slate-500">{{ t('schoolFeedback.announcements.form.fileHint') }}</p>
        <div v-if="errors.attachment_file" class="text-xs font-medium text-red-500">
          {{ errors.attachment_file }}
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
