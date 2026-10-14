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
import { useCreateLegalDocumentMutation } from '@/hooks/Platform/LegalDocuments/legalDocument.mutations';
import { FileText, Loader2, Save, X } from 'lucide-vue-next';
import type { StoreLegalDocumentPayload, LegalDocumentType } from '@/types/Platform/LegalDocuments/legalDocument';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';

const router = useRouter();
const { t } = useI18n();

const formSchema = computed(() => toTypedSchema(z.object({
  title: z.string({ required_error: t('platform.legalDocuments.create.validation.titleRequired') }).trim().min(1, t('platform.legalDocuments.create.validation.titleRequired')).max(255, t('platform.legalDocuments.create.validation.titleMax')),
  version: z.string({ required_error: t('platform.legalDocuments.create.validation.versionRequired') }).trim().min(1, t('platform.legalDocuments.create.validation.versionRequired')).max(32, t('platform.legalDocuments.create.validation.versionMax')),
  type: z.enum(['terms_and_conditions', 'privacy_policy'], { required_error: t('platform.legalDocuments.create.validation.typeRequired'), invalid_type_error: t('platform.legalDocuments.create.validation.typeInvalid') }),
  content: z.string({ required_error: t('platform.legalDocuments.create.validation.contentRequired') }).trim().min(1, t('platform.legalDocuments.create.validation.contentRequired')),
})));

const form = useForm({
  validationSchema: formSchema,
  initialValues: {
    title: '',
    version: '',
    type: 'terms_and_conditions' as LegalDocumentType,
    content: ''
  },
});

const { mutate: createDocument, isPending } = useCreateLegalDocumentMutation();

const onSubmit = form.handleSubmit((values) => {
  const payload: StoreLegalDocumentPayload = values;
  createDocument(payload, {
    onSuccess: () => {
      router.push({ name: 'platform.legal-documents.index' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('platform.legalDocuments.create.title')"
      :subtitle="t('platform.legalDocuments.create.subtitle')"
      backUrl="/dashboard/platform/legal-documents"
      :icon="FileText"
    />

    <div class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <form @submit="onSubmit" class="space-y-6">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField v-slot="{ field }" name="title">
            <FormItem class="space-y-2">
              <FormLabel>{{ t('platform.legalDocuments.create.titleLabel') }}</FormLabel>
              <FormControl>
                <Input v-bind="field" :placeholder="t('platform.legalDocuments.create.titlePlaceholder')" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ field }" name="version">
            <FormItem class="space-y-2">
              <FormLabel>{{ t('platform.legalDocuments.create.versionLabel') }}</FormLabel>
              <FormControl>
                <Input v-bind="field" :placeholder="t('platform.legalDocuments.create.versionPlaceholder')" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>
        </div>

        <div class="space-y-2 md:w-1/2">
          <FormField v-slot="{ componentField }" name="type">
            <FormItem class="space-y-2">
              <FormLabel>{{ t('platform.legalDocuments.create.typeLabel') }}</FormLabel>
              <Select v-bind="componentField">
                <FormControl>
                  <SelectTrigger>
                    <SelectValue :placeholder="t('platform.legalDocuments.create.typePlaceholder')" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="terms_and_conditions">{{ t('platform.legalDocuments.type.terms_and_conditions') }}</SelectItem>
                  <SelectItem value="privacy_policy">{{ t('platform.legalDocuments.type.privacy_policy') }}</SelectItem>
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          </FormField>
        </div>

        <FormField v-slot="{ componentField }" name="content">
          <FormItem class="space-y-2">
            <FormLabel>{{ t('platform.legalDocuments.create.contentLabel') }}</FormLabel>
            <FormControl>
              <Textarea
                v-bind="componentField"
                rows="15"
                :placeholder="t('platform.legalDocuments.create.contentPlaceholder')"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <div class="pt-4 flex justify-end gap-3">
          <Button type="button" variant="outline" @click="router.push('/dashboard/platform/legal-documents')">
            <X class="w-4 h-4" />
            {{ t('common.actions.cancel') }}
          </Button>
          <Button variant="navy" type="submit" :disabled="isPending">
            <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
            <Save v-else class="w-4 h-4" />
            {{ t('platform.legalDocuments.create.submit') }}
          </Button>
        </div>
      </form>
    </div>
  </div>
</template>
