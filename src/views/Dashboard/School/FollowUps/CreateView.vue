<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useCreateFollowUpMutation } from '@/hooks/School/FollowUps/followUp.mutations';
import { useFollowUpFilterOptionsQuery } from '@/hooks/School/FollowUps/followUp.queries';
import { usePlacementsQuery } from '@/hooks/School/Placements/placement.queries';
import { MessageSquareText, Loader2, Save, X } from 'lucide-vue-next';
import { computed, ref } from 'vue';
import { getPlacementLocation } from '@/lib/placement';
import type { PlacementFilters } from '@/types/School/Placements/placement';
import { FOLLOW_UP_CATEGORIES, FOLLOW_UP_STATUSES, type FollowUpCategory, type FollowUpStatus } from '@/types/School/FollowUps/followUp';

const { t, te } = useI18n();
const router = useRouter();

const categoryLabel = (value: string, fallback?: string) =>
  te(`schoolFeedback.followUps.category.${value}`) ? t(`schoolFeedback.followUps.category.${value}`) : (fallback ?? value);
const statusLabel = (value: string, fallback?: string) =>
  te(`schoolFeedback.followUps.status.${value}`) ? t(`schoolFeedback.followUps.status.${value}`) : (fallback ?? value);

const schema = computed(() => toTypedSchema(z.object({
  internship_placement_id: z.number({ required_error: t('schoolFeedback.common.placementRequired'), invalid_type_error: t('schoolFeedback.common.placementRequired') }).int().min(1, t('schoolFeedback.common.placementRequired')),
  category: z.enum(FOLLOW_UP_CATEGORIES, { required_error: t('schoolFeedback.followUps.validation.categoryRequired'), invalid_type_error: t('schoolFeedback.followUps.validation.categoryInvalid') }),
  content: z.string({ required_error: t('schoolFeedback.followUps.validation.contentRequired') }).trim().min(1, t('schoolFeedback.followUps.validation.contentRequired')),
  status: z.enum(FOLLOW_UP_STATUSES, { invalid_type_error: t('schoolFeedback.followUps.validation.statusInvalid') }).optional()
})));

const { handleSubmit, setFieldValue } = useForm({
  validationSchema: schema,
  initialValues: {
    content: '',
  }
});

const { mutate: createFollowUp, isPending } = useCreateFollowUpMutation();
const { data: formOptions, isLoading: isLoadingOptions } = useFollowUpFilterOptionsQuery();
const placementSearch = ref('');
const placementFilters = computed<PlacementFilters>(() => ({ per_page: 20, status: 'Active', search: placementSearch.value || undefined }));
const { data: placementsData, isFetching: isFetchingPlacements } = usePlacementsQuery(placementFilters);
const placementOptions = computed(() => (placementsData.value?.data?.data ?? []).map((pl) => ({
  value: pl.id,
  label: `${pl.student?.full_name || '-'} - ${getPlacementLocation(pl).title}`
})));

const onSubmit = handleSubmit((formValues) => {
  createFollowUp(formValues, {
    onSuccess: () => {
      router.push({ name: 'school.follow-ups' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolFeedback.followUps.create.title')"
      :subtitle="t('schoolFeedback.followUps.create.subtitle')"
      backUrl="/dashboard/school/follow-ups"
      :icon="MessageSquareText"
    />

    <form @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="internship_placement_id">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('schoolFeedback.common.placementLabel') }}</FormLabel>
            <FormControl>
              <AsyncSelect
                v-model:search="placementSearch"
                :model-value="componentField.modelValue ?? null"
                :options="placementOptions"
                :loading="isFetchingPlacements"
                :placeholder="t('schoolFeedback.common.placementPlaceholder')"
                @update:model-value="(val) => setFieldValue('internship_placement_id', val === null ? undefined : Number(val))"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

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
        <Button type="submit" variant="navy" :disabled="isPending || isLoadingOptions">
          <Loader2 v-if="isPending || isLoadingOptions"class="w-4 h-4 mr-2 animate-spin" />
          <Save v-else class="w-4 h-4 " />
          {{ t('schoolFeedback.followUps.create.submit') }}
        </Button>
      </div>
    </form>
  </div>
</template>
