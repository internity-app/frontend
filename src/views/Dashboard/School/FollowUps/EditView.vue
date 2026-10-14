<script setup lang="ts">
import { watch, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useFollowUpDetailQuery, useFollowUpFilterOptionsQuery } from '@/hooks/School/FollowUps/followUp.queries';
import { useUpdateFollowUpMutation } from '@/hooks/School/FollowUps/followUp.mutations';
import { MessageSquareText, Loader2, Save, X, AlertCircle } from 'lucide-vue-next';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { FOLLOW_UP_CATEGORIES, FOLLOW_UP_STATUSES, type FollowUpCategory, type FollowUpStatus } from '@/types/School/FollowUps/followUp';

const { t, te } = useI18n();
const router = useRouter();
const route = useRoute();
const followUpId = computed(() => Number(route.params.id));

const categoryLabel = (value: string, fallback?: string) =>
  te(`schoolFeedback.followUps.category.${value}`) ? t(`schoolFeedback.followUps.category.${value}`) : (fallback ?? value);
const statusLabel = (value: string, fallback?: string) =>
  te(`schoolFeedback.followUps.status.${value}`) ? t(`schoolFeedback.followUps.status.${value}`) : (fallback ?? value);

const schema = computed(() => toTypedSchema(z.object({
  category: z.enum(FOLLOW_UP_CATEGORIES, { required_error: t('schoolFeedback.followUps.validation.categoryRequired'), invalid_type_error: t('schoolFeedback.followUps.validation.categoryInvalid') }),
  content: z.string({ required_error: t('schoolFeedback.followUps.validation.contentRequired') }).trim().min(1, t('schoolFeedback.followUps.validation.contentRequired')),
  status: z.enum(FOLLOW_UP_STATUSES, { invalid_type_error: t('schoolFeedback.followUps.validation.statusInvalid') }).optional()
})));

const { handleSubmit, setFieldValue, resetForm } = useForm({
  validationSchema: schema,
});

const placementLabel = computed(() => {
  const d = detailData.value?.data;
  if (!d) return '-';
  return `${d.student_name || '-'} - ${d.company_name || '-'}`;
});

const { data: detailData, isLoading: isLoadingDetail, isError } = useFollowUpDetailQuery(followUpId);
const { data: formOptions, isLoading: isLoadingOptions } = useFollowUpFilterOptionsQuery();
const { mutate: updateFollowUp, isPending } = useUpdateFollowUpMutation();

watch(detailData, (newVal) => {
  if (newVal?.data) {
    const d = newVal.data;
    resetForm({
      values: {
        category: d.category,
        content: d.content,
        status: d.status
      }
    });
  }
}, { immediate: true });

const onSubmit = handleSubmit((formValues) => {
  updateFollowUp({ id: followUpId.value, payload: formValues }, {
    onSuccess: () => {
      router.push({ name: 'school.follow-ups' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolFeedback.followUps.edit.title')"
      :subtitle="t('schoolFeedback.followUps.edit.subtitle')"
      backUrl="/dashboard/school/follow-ups"
      :icon="MessageSquareText"
    />

    <div v-if="isLoadingDetail || isLoadingOptions" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <div v-else-if="isError || !detailData?.data" class="flex flex-col items-center gap-3 p-12 bg-white rounded-md border shadow-sm text-center">
      <AlertCircle class="w-8 h-8 text-red-500" />
      <p class="text-sm text-slate-600">{{ t('schoolFeedback.followUps.edit.loadError') }}</p>
      <Button variant="outline" @click="router.push('/dashboard/school/follow-ups')">{{ t('schoolFeedback.common.backToList') }}</Button>
    </div>

    <form v-else @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="md:col-span-2 space-y-2">
          <Label>{{ t('schoolFeedback.common.placementLabel') }}</Label>
          <Input :model-value="placementLabel" disabled />
        </div>

        <FormField v-slot="{ componentField }" name="category">
          <FormItem>
            <FormLabel>{{ t('schoolFeedback.followUps.form.category') }}</FormLabel>
            <Select 
              :model-value="componentField.modelValue ? String(componentField.modelValue) : undefined"
              @update:model-value="(val) => setFieldValue('category', String(val) as FollowUpCategory)"
            >
              <FormControl>
                <SelectTrigger><SelectValue :placeholder="t('schoolFeedback.followUps.form.categoryPlaceholder')" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="cat in formOptions?.data?.categories || []" :key="cat.value" :value="cat.value">
                  {{ categoryLabel(cat.value, cat.label) }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="status">
          <FormItem>
            <FormLabel>{{ t('schoolFeedback.followUps.form.status') }}</FormLabel>
            <Select
              :model-value="componentField.modelValue ? String(componentField.modelValue) : undefined"
              @update:model-value="(val) => setFieldValue('status', String(val) as FollowUpStatus)"
            >
              <FormControl>
                <SelectTrigger><SelectValue :placeholder="t('schoolFeedback.followUps.form.statusPlaceholder')" /></SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem v-for="st in formOptions?.data?.statuses || []" :key="st.value" :value="st.value">
                  {{ statusLabel(st.value, st.label) }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="content">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('schoolFeedback.followUps.form.content') }}</FormLabel>
            <FormControl>
              <Textarea
                v-bind="componentField"
                rows="5"
                :placeholder="t('schoolFeedback.followUps.form.contentPlaceholder')"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <div class="pt-4 flex justify-end gap-3">
        <Button type="button" variant="outline" @click="router.push('/dashboard/school/follow-ups')">
          <X class="w-4 h-4 " />
          {{ t('schoolFeedback.common.cancel') }}
        </Button>
        <Button type="submit" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
          <Save v-else class="w-4 h-4 " />
          {{ t('schoolFeedback.followUps.edit.submit') }}
        </Button>
      </div>
    </form>
  </div>
</template>
