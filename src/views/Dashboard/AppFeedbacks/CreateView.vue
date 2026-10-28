<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { 
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue 
} from '@/components/ui/select';
import { 
  FormControl, FormField, FormItem, FormLabel, FormMessage 
} from '@/components/ui/form';
import ImageAttachmentPicker from '@/components/ui/ImageAttachmentPicker.vue';
import { useCreateAppFeedbackMutation } from '@/hooks/AppFeedbacks/appFeedback.mutations';
import { MessageSquare, Loader2, Send, X } from 'lucide-vue-next';
import {
  APP_FEEDBACK_ATTACHMENT_MAX_SIZE,
  APP_FEEDBACK_ATTACHMENT_TYPES,
  APP_FEEDBACK_MAX_ATTACHMENTS,
  type StoreAppFeedbackPayload,
  type AppFeedbackCategory,
} from '@/types/AppFeedbacks/appFeedback';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';

const router = useRouter();
const { t } = useI18n();

const formSchema = computed(() => toTypedSchema(z.object({
  title: z.string().min(1, t('feedback.create.validation.titleRequired')).max(255, t('feedback.create.validation.titleMax')),
  category: z.enum(['bug', 'suggestion', 'other']),
  description: z.string().min(10, t('feedback.create.validation.descriptionMin')).max(5000, t('feedback.create.validation.descriptionMax')),
  attachments: z.array(z.instanceof(File))
    .max(APP_FEEDBACK_MAX_ATTACHMENTS, t('feedback.create.validation.attachmentMax', { max: APP_FEEDBACK_MAX_ATTACHMENTS }))
    .refine((files) => files.every((file) => APP_FEEDBACK_ATTACHMENT_TYPES.includes(file.type)), t('feedback.create.validation.attachmentType'))
    .refine((files) => files.every((file) => file.size <= APP_FEEDBACK_ATTACHMENT_MAX_SIZE), t('feedback.create.validation.attachmentSize')),
})));

const form = useForm({
  validationSchema: formSchema,
  initialValues: {
    title: '',
    category: 'suggestion',
    description: '',
    attachments: [] as File[],
  },
});

const { mutate: createFeedback, isPending } = useCreateAppFeedbackMutation();

const onSubmit = form.handleSubmit((values) => {
  const payload: StoreAppFeedbackPayload = {
    title: values.title,
    category: values.category,
    description: values.description,
    attachments: values.attachments,
  };
  createFeedback(payload, {
    onSuccess: () => {
      router.push({ name: 'app-feedbacks.index' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('feedback.create.title')"
      :subtitle="t('feedback.create.subtitle')"
      backUrl="/dashboard/app-feedbacks"
      :icon="MessageSquare"
    />

    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <form @submit="onSubmit" class="space-y-6">
        <FormField v-slot="{ field }" name="title">
          <FormItem class="space-y-2">
            <FormLabel>{{ t('feedback.create.titleLabel') }}</FormLabel>
            <FormControl>
              <Input v-bind="field" :placeholder="t('feedback.create.titlePlaceholder')" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="category">
          <FormItem class="space-y-2">
            <FormLabel>{{ t('feedback.create.categoryLabel') }}</FormLabel>
            <Select :model-value="form.values.category" @update:model-value="form.setFieldValue('category', $event as AppFeedbackCategory)">
              <FormControl>
                <SelectTrigger>
                  <SelectValue :placeholder="t('feedback.create.categoryPlaceholder')" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="bug">{{ t('feedback.category.bug') }}</SelectItem>
                <SelectItem value="suggestion">{{ t('feedback.category.suggestion') }}</SelectItem>
                <SelectItem value="other">{{ t('feedback.category.other') }}</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ field }" name="description">
          <FormItem class="space-y-2">
            <FormLabel>{{ t('feedback.create.descriptionLabel') }}</FormLabel>
            <FormControl>
              <Textarea 
                v-bind="field"
                rows="6"
                :placeholder="t('feedback.create.descriptionPlaceholder')"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="attachments">
          <FormItem class="space-y-2">
            <FormLabel>{{ t('feedback.create.attachmentLabel') }}</FormLabel>
            <ImageAttachmentPicker
              :model-value="form.values.attachments"
              accept="image/jpeg,image/png,image/webp"
              :hint="t('feedback.create.attachmentHint')"
              @update:model-value="(files) => form.setFieldValue('attachments', files)"
            />
            <FormMessage />
          </FormItem>
        </FormField>

        <div class="pt-4 flex justify-end gap-3">
          <Button type="button" variant="outline" @click="router.push('/dashboard/app-feedbacks')">
            <X class="w-4 h-4" />
            {{ t('feedback.create.cancel') }}
          </Button>
          <Button variant="navy" type="submit" :disabled="isPending">
            <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
            <Send v-else class="w-4 h-4" />
            {{ t('feedback.create.submit') }}
          </Button>
        </div>
      </form>
    </div>
  </div>
</template>
