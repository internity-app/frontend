<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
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
import { useLegalDocumentDetailQuery } from '@/hooks/Platform/LegalDocuments/legalDocument.queries';
import { useUpdateLegalDocumentMutation } from '@/hooks/Platform/LegalDocuments/legalDocument.mutations';
import { FileText, Loader2, Save, X } from 'lucide-vue-next';
import type { UpdateLegalDocumentPayload, LegalDocumentType } from '@/types/Platform/LegalDocuments/legalDocument';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';

const route = useRoute();
const router = useRouter();
const { t } = useI18n();

const documentId = computed(() => Number(route.params.id));

const { data: documentData, isLoading: isLoadingDocument } = useLegalDocumentDetailQuery(documentId);
const isPublished = computed(() => documentData.value?.data?.is_published === true);

const formSchema = computed(() => toTypedSchema(z.object({
  title: z.string({ required_error: t('platform.legalDocuments.edit.validation.titleRequired') }).trim().min(1, t('platform.legalDocuments.edit.validation.titleRequired')).max(255, t('platform.legalDocuments.edit.validation.titleMax')),
  version: z.string({ required_error: t('platform.legalDocuments.edit.validation.versionRequired') }).trim().min(1, t('platform.legalDocuments.edit.validation.versionRequired')).max(32, t('platform.legalDocuments.edit.validation.versionMax')),
  type: z.enum(['terms_and_conditions', 'privacy_policy'], { required_error: t('platform.legalDocuments.edit.validation.typeRequired'), invalid_type_error: t('platform.legalDocuments.edit.validation.typeInvalid') }),
  content: z.string({ required_error: t('platform.legalDocuments.edit.validation.contentRequired') }).trim().min(1, t('platform.legalDocuments.edit.validation.contentRequired')),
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

watch(() => documentData.value?.data, (doc) => {
  if (doc) {
    form.resetForm({
      values: {
        title: doc.title,
        version: doc.version,
        type: doc.type,
        content: doc.content,
      }
    });
  }
}, { immediate: true });

const { mutate: updateDocument, isPending } = useUpdateLegalDocumentMutation();

const onSubmit = form.handleSubmit((values) => {
  const payload: UpdateLegalDocumentPayload = values;
  updateDocument({ id: documentId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'platform.legal-documents.index' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('platform.legalDocuments.edit.title')"
      :subtitle="t('platform.legalDocuments.edit.subtitle')"
      backUrl="/dashboard/platform/legal-documents"
      :icon="FileText"
    />

    <div v-if="isLoadingDocument" class="bg-white rounded-md border shadow-sm p-12 flex justify-center">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <div v-else-if="isPublished" class="bg-white rounded-md border shadow-sm p-12 flex flex-col items-center gap-4 text-center">
      <p class="text-sm text-slate-600">{{ t('platform.legalDocuments.edit.publishedLocked') }}</p>
      <Button variant="outline" @click="router.push('/dashboard/platform/legal-documents')">{{ t('common.actions.back') }}</Button>
    </div>

    <div v-else class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <form @submit="onSubmit" class="space-y-6">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <FormField v-slot="{ field }" name="title">
            <FormItem class="space-y-2">
              <FormLabel>{{ t('platform.legalDocuments.edit.titleLabel') }}</FormLabel>
              <FormControl>
                <Input v-bind="field" :placeholder="t('platform.legalDocuments.edit.titlePlaceholder')" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>

          <FormField v-slot="{ field }" name="version">
            <FormItem class="space-y-2">
              <FormLabel>{{ t('platform.legalDocuments.edit.versionLabel') }}</FormLabel>
              <FormControl>
                <Input v-bind="field" :placeholder="t('platform.legalDocuments.edit.versionPlaceholder')" />
              </FormControl>
              <FormMessage />
            </FormItem>
          </FormField>
        </div>

        <div class="space-y-2 md:w-1/2">
          <FormField v-slot="{ componentField }" name="type">
            <FormItem class="space-y-2">
              <FormLabel>{{ t('platform.legalDocuments.edit.typeLabel') }}</FormLabel>
              <Select v-bind="componentField">
                <FormControl>
                  <SelectTrigger>
                    <SelectValue :placeholder="t('platform.legalDocuments.edit.typePlaceholder')" />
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
            <FormLabel>{{ t('platform.legalDocuments.edit.contentLabel') }}</FormLabel>
            <FormControl>
              <Textarea
                v-bind="componentField"
                rows="15"
                :placeholder="t('platform.legalDocuments.edit.contentPlaceholder')"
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
            {{ t('platform.legalDocuments.edit.submit') }}
          </Button>
        </div>
      </form>
    </div>
  </div>
</template>
